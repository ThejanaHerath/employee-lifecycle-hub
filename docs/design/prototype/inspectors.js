function detailList(items) {
  return `<dl class="inspector-list">${items.map(([label, html, full]) =>
    `<div class="${full ? "full" : ""}"><dt>${esc(label)}</dt><dd>${html}</dd></div>`,
  ).join("")}</dl>`;
}

function codeBlock(value, id = "") {
  const raw = JSON.stringify(value, null, 2);
  const pattern = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null|-?\d+)\b/g;
  let cursor = 0;
  let output = "";
  for (const match of raw.matchAll(pattern)) {
    const [token, string, colon] = match;
    const className = colon ? "json-key" : string ? "json-string" : "json-literal";
    output += esc(raw.slice(cursor, match.index)) + `<span class="${className}">${esc(token)}</span>`;
    cursor = match.index + token.length;
  }
  output += esc(raw.slice(cursor));
  return `<pre class="code-block"${UI.attrs({ id: id || undefined })}><code>${output}</code></pre>`;
}

function eventInspector(state, event, tab) {
  const person = DATA.employee(event.employee_id);
  const deliveries = scopedDeliveries(state, [event]);
  const details = detailList([
    ["Employee", esc(person.full_name)], ["Employee code", esc(person.employee_code)],
    ["Occurred (UTC)", `${formatDate(event.occurred_at)} · ${formatTime(event.occurred_at)}`],
    ["Schema and sequence", `v${esc(event.schema_version)} · Seq ${event.sequence_version}`],
    ["Event ID", `<code>${esc(event.event_id)}</code>`, true],
  ]);
  const deliveryCards = deliveries.map((row) => {
    const platform = DATA.connector(row.connector_id);
    const observed = row.observed_access.map(({ grant_name, observed_state }) =>
      `<div class="row wrap"><code>${esc(grant_name)}</code>${UI.status(observed_state)}</div>`).join("");
    return UI.card(platform.label, `<div class="split wrap"><h3>${platform.label}</h3>
      ${UI.badge(row.operation_action, "neutral", false)}</div>
      ${detailList([
        ["Request dispatch", UI.status(row.delivery_status)],
        ["Attempts", `${row.attempt_count} / ${row.max_attempts}`],
        ["Observed platform access", observed || "No grant observed", true],
      ])}
      ${row.sanitized_error ? UI.notice(row.sanitized_error, "warning") : ""}`, "delivery-detail stack");
  }).join("");
  const tabs = `<nav class="tabs drawer-tabs" aria-label="Event details tabs">${[["summary", "Summary"], ["json", "Payload JSON"]]
    .map(([key, label]) => `<button class="tab" type="button" data-action="event-tab" data-value="${key}" aria-pressed="${key === tab}">${label}</button>`).join("")}</nav>`;
  const body = tab === "json"
    ? `<div class="split wrap"><div class="stack"><h3>Event envelope</h3><p class="muted tiny">Schema ${event.schema_version} · Synthetic review data</p></div>
        ${UI.button("Copy JSON", { icon: "copy", action: "copy-json" })}</div>${codeBlock(event, "event-json")}`
    : `${details}<section class="stack gap-16"><h3>Connector deliveries</h3>
        ${deliveryCards || '<p class="muted">No connector deliveries were queued for this event.</p>'}</section>`;
  return {
    name: "Event details",
    subtitle: event.event_type,
    tabs,
    body: body + UI.link("View employee timeline", route("timeline", { employee: event.employee_id })),
  };
}

function integrationInspector(state, connector) {
  const last = connectorActivity(state, connector.id);
  return {
    name: connector.label,
    subtitle: connector.display_name,
    body: `<p>${esc(connector.description)}</p>
      ${detailList([
        ["Connector ID", `<code>${connector.id}</code>`], ["Registry status", UI.status(connector.status)],
        ["Kind", connector.kind], ["Last activity (UTC)", last ? `${formatDate(last)} · ${formatTime(last)}` : "No recorded activity"],
      ])}
      <section class="stack gap-16"><h3>Subscribed events</h3><ul class="stack subscribed-events">
        ${connector.subscribed_events.map((event) => `<li><code>${esc(event)}</code></li>`).join("")}</ul></section>
      ${state.role === "IT_ADMIN" && connector.status === "ENABLED"
        ? UI.link("View connector events", route("events", { connector: connector.id })) : ""}`,
  };
}

function auditInspector(row) {
  const employee = DATA.employee(row.employee_id);
  const connector = DATA.connector(row.connector_id);
  const facts = detailList([
    ["Outcome", UI.status(row.outcome)], ["Actor", esc(row.actor_label)],
    ["Occurred (UTC)", `${formatDate(row.occurred_at)} · ${formatTime(row.occurred_at)}`],
    ["Connector", esc(connector?.label ?? "HR record")],
    ["Employee", employee ? esc(`${employee.full_name} · ${employee.employee_code}`) : "Workspace", true],
    ["Audit entry ID", `<code>${esc(row.id)}</code>`, true],
    ["Source event ID", `<code>${esc(row.event_id ?? "—")}</code>`, true],
  ]);
  return {
    name: "Audit entry", subtitle: row.action,
    body: UI.notice("This audit entry is read-only.") + facts
      + (Object.keys(row.details).length ? `<section class="stack"><h3>Details</h3>${codeBlock(row.details)}</section>` : ""),
  };
}

function failureInspector(state, row) {
  const employee = DATA.employee(row.employee_id);
  const event = state.events.find(({ event_id }) => event_id === row.event_id);
  return {
    name: "Delivery details", subtitle: event.event_type,
    body: `${UI.notice(row.sanitized_error, "error")}
      ${detailList([
        ["Connector", esc(DATA.connector(row.connector_id).label)],
        ["Employee", esc(employee.full_name)], ["Operation", esc(row.operation_action)],
        ["Attempts", `${row.attempt_count} / ${row.max_attempts}`],
        ["Outcome", UI.status(row.delivery_status)], ["HTTP status", esc(row.http_status ?? "—")],
        ["Last attempt (UTC)", `${formatDate(row.last_attempted_at)} · ${formatTime(row.last_attempted_at)}`],
        ["Delivery ID", `<code>${esc(row.id)}</code>`, true],
      ])}
      ${state.role === "IT_ADMIN" ? `<div class="row wrap">${UI.button("Retry delivery", { kind: "primary", icon: "refresh-cw", action: "retry", value: row.id })}
        ${UI.link("View source event", route("events", { event: row.event_id }))}</div>` : ""}`,
  };
}

function retryConfirmation(state, row) {
  const employee = DATA.employee(row.employee_id);
  const connector = DATA.connector(row.connector_id);
  const event = state.events.find(({ event_id }) => event_id === row.event_id);
  return {
    name: "Retry this delivery?",
    body: `<p>Queue one sample delivery of ${eventCode(event)} for <strong>${esc(employee.full_name)}</strong> to
      <strong>${esc(connector.label)}</strong>.</p>${UI.notice("The original failure stays in audit history. The prototype does not contact the connector.")}`,
    actions: UI.button("Cancel", { action: "cancel-retry" })
      + UI.button("Queue retry", { kind: "primary", action: "confirm-retry", value: row.id }),
  };
}

function notificationInspector(state) {
  const failures = state.alerts.failure ? state.deliveries.filter(({ delivery_status }) => delivery_status === "FAILED") : [];
  return {
    name: "Notifications",
    body: `${failures.length ? `<section class="stack">${failures.map((row) =>
      `<div class="notification-item stack"><div class="split wrap"><h3>${esc(DATA.connector(row.connector_id).label)}</h3>${UI.status("FAILED")}</div>
        <p class="muted">${esc(DATA.employee(row.employee_id).full_name)} · ${esc(row.sanitized_error)}</p>
        ${UI.link("Inspect failure", route("audit", { tab: "failed", delivery: row.id }))}</div>`,
    ).join("")}</section>` : UI.state("empty", "No notifications", "Alerts that match your preferences will appear here.")}
    ${UI.link("Alert settings", route("audit", { tab: "settings" }))}`,
  };
}

function ruleTestResult(state, rule) {
  const connector = DATA.connector(rule.connector_id);
  const event = state.events.filter((candidate) => candidate.event_type === state.ruleEvent).toSorted(newestFirst)[0];
  const details = event?.payload.current;
  const actual = rule.subject_type === "ROLE" ? details?.job_role : details?.department_team;
  const matches = rule.is_active && connector.status === "ENABLED" && connector.subscribed_events.includes(state.ruleEvent)
    && actual?.toLowerCase() === rule.subject_value.toLowerCase();
  const reason = !rule.is_active ? "The access mapping is disabled."
    : connector.status !== "ENABLED" ? "The connector is disabled."
      : !event ? "There is no sample event of this type."
        : `The sample uses ${actual}, while the mapping expects ${rule.subject_value}.`;
  return {
    name: "Rule test result",
    body: `${UI.notice(matches ? "Match found. This event would apply the mapped grant." : reason, matches ? "success" : "warning")}
      ${detailList([
        ["Sample event", `<code>${esc(state.ruleEvent)}</code>`], ["Employee", esc(DATA.employee(event?.employee_id)?.full_name ?? "—")],
        ["Matched value at event time", esc(actual ?? "—")], ["Target grant", `<code>${esc(rule.target_grant)}</code>`, true],
      ])}<p class="muted">Dry run only. No access was changed.</p>`,
    actions: UI.button("Done", { kind: "primary", action: "close-overlay" }),
  };
}
