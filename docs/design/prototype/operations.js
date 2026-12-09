const RULE_EVENTS = [DATA.TYPES.HIRED, DATA.TYPES.ROLE, DATA.TYPES.TEAM];
const blankRule = {
  id: "new", subject_type: "ROLE", subject_value: "", connector_id: "github_org", target_grant: "", is_active: true,
};

function selectedRule(state) {
  return state.draft ?? state.rules.find(({ id }) => id === state.ruleId) ?? blankRule;
}

function builderStep(label, icon, title, content, tone = "") {
  return `<section class="builder-step" data-layer="Workflow / ${label}">${UI.tile(icon, tone)}
    <div class="stack gap-16"><div><span class="builder-label tiny strong">${label}</span><h3>${title}</h3></div>${content}</div>
  </section>`;
}

function renderRules(state) {
  const draft = selectedRule(state);
  const creating = draft.id === "new";
  const rules = state.rules.map((rule) => {
    const connector = DATA.connector(rule.connector_id);
    const current = rule.id === state.ruleId;
    return `<a class="rule-item stack" href="${route("rules", { rule: rule.id })}"${current ? ' aria-current="page"' : ""}>
      <div class="split"><strong>${esc(rule.subject_value)}</strong>${UI.status(rule.is_active ? "ENABLED" : "DISABLED")}</div>
      <span class="muted tiny">${esc(connector.label)} · ${esc(rule.target_grant)}</span>
    </a>`;
  }).join("");
  const fields = `<div class="form-grid">
    ${UI.select("Match by", [["ROLE", "Job role"], ["TEAM", "Department team"]], draft.subject_type, { name: "subject_type" })}
    ${UI.input("Match value", { name: "subject_value", required: true, maxlength: 70, value: draft.subject_value, placeholder: "Software Engineer" })}
  </div>`;
  const outputs = `<div class="form-grid">
    ${UI.select("Connector", DATA.connectors.map((connector) => [connector.id, connector.label]), draft.connector_id, { name: "connector_id" })}
    ${UI.input("Target grant", { name: "target_grant", required: true, maxlength: 90, value: draft.target_grant, placeholder: "engineering" })}
  </div>`;
  return pageScreen(state, "rules", "Map employee roles and teams to the access a connector should grant.",
    UI.link("New rule", route("rules", { rule: "new" }), "plus", "ui-button primary"),
    () => `<div class="grid rules-grid" data-layer="Workflow & Rules / Layout">
      ${UI.card("Access mappings", `${UI.cardHead("Access mappings", `${state.rules.length} configured rules`)}
        <nav class="rule-list" aria-label="Access mappings">${rules}</nav>
        <div class="mobile-rule-picker">${UI.select("Saved rule", [
          ...state.rules.map((rule) => [rule.id, `${rule.subject_value} · ${DATA.connector(rule.connector_id).label}`]),
          ["new", "New access mapping"],
        ], state.ruleId, { "data-change": "pick-rule" }, true)}</div>`, "rule-list-card span-4")}
      ${UI.card("Rule builder", `${UI.cardHead(creating ? "New access mapping" : "Edit access mapping", "Events use the selected connector’s subscriptions.")}
        <form id="rule-form">
          <div class="builder">
            ${builderStep("WHEN", "activity", "A subscribed event arrives",
              UI.select("Event for dry run", RULE_EVENTS.map((event) => [event, event]), state.ruleEvent, { name: "rule_event" }))}
            ${builderStep("IF", "list-filter", "Employee details match", fields, "blue")}
            ${builderStep("THEN", "workflow", "Apply the mapped grant", outputs)}
          </div>
          <div class="card-pad rule-config"><p class="muted tiny">Exits revoke managed access through the connector’s offboarding flow.</p>
            ${UI.checkbox("Rule enabled", "is_active", draft.is_active)}
            <p class="muted tiny" id="rule-error" role="alert"></p>
          </div>
          <div class="dialog-foot row wrap">
            ${UI.button("Test rule", { icon: "play", action: "test-rule" })}
            ${UI.button("Save rule", { kind: "primary", type: "submit", icon: "check" })}
          </div>
        </form>`, "span-8")}
    </div>`, ["No access mappings", "Create a rule to define which connector grant a role or team receives.", "New rule", "empty-new-rule"]);
}

function renderIntegrations(state) {
  const payroll = state.role === "PAYROLL_ADMIN";
  const connectors = payroll ? DATA.connectors.filter(({ id }) => id === "mock_payroll") : DATA.connectors;
  const flow = [
    ["users", "HR records", "Event producer"],
    ["database", "Lifecycle outbox", "Queues delivery"],
    ["plug", payroll ? "Mock Payroll" : "Platform connectors", "Event consumers"],
  ];
  return pageScreen(state, "integrations", "See where lifecycle events come from and which systems consume them.", "", () => `
    <div class="grid integration-grid" data-layer="Services & Integrations / Layout">
      ${UI.card("Event flow", `${UI.cardHead("Event flow", "From an HR change to connector delivery.")}
        <ol class="service-flow">${flow.map(([icon, title, label], index) => `<li>
          <div class="flow-node row gap-16">${UI.tile(icon)}<span class="stack"><strong>${title}</strong><span class="muted tiny">${label}</span></span></div>
          ${index < flow.length - 1 ? `<span class="flow-arrow">${UI.icon("arrow-right")}</span>` : ""}
        </li>`).join("")}</ol>`, "span-12")}
      <header class="split wrap integration-heading span-12"><h2>Configured connectors</h2>
        ${UI.badge(`${connectors.filter(({ status }) => status === "ENABLED").length} enabled · ${connectors.length} configured`, "neutral", false)}</header>
      ${connectors.map((connector) => {
        const activity = connectorActivity(state, connector.id);
        return UI.card("Connector", `
          <div class="split wrap"><div class="row gap-16">${UI.tile(connector.icon, connector.kind === "MOCK" ? "blue" : "")}
            <div class="stack connector-title"><h3>${connector.label}</h3><span class="muted tiny">${connector.kind === "MOCK" ? "Sandbox" : "Real integration"}</span></div>
          </div>${UI.status(connector.status)}</div>
          <p class="muted">${connector.description}</p>
          <dl class="connector-facts"><div><dt class="muted tiny">Last activity (UTC)</dt>
            <dd>${activity ? `${SHORT_DATE.format(new Date(activity))} · ${formatTime(activity)}` : "No recorded activity"}</dd></div>
            <div><dt class="muted tiny">Subscribed event types</dt><dd>${connector.subscribed_events.length}</dd></div>
          </dl>
          ${UI.link("Connector details", route("integrations", { detail: connector.id }))}`, "card-pad stack gap-16 span-6");
      }).join("")}
    </div>`, ["No connectors available", "Configured integrations will appear here when they are available to your role."]);
}

function connectorActivity(state, connectorId) {
  return state.deliveries.filter(({ connector_id, last_attempted_at }) => connector_id === connectorId
    && last_attempted_at && Date.parse(last_attempted_at) <= Date.parse(state.asOf))
    .map(({ last_attempted_at }) => last_attempted_at).sort().at(-1);
}

const ALERT_TYPES = [
  ["failure", "Failed deliveries", "An attempt reaches the delivery limit and needs manual review."],
  ["pause", "Connector paused", "A connector stops processing new deliveries."],
  ["drift", "Access drift detected", "Observed platform access differs from the managed grant."],
];

function auditTarget(row) {
  const employee = DATA.employee(row.employee_id);
  const connector = DATA.connector(row.connector_id);
  return `<div class="stack"><span class="strong">${esc(employee?.full_name ?? "Workspace")}</span>
    <span class="muted tiny">${esc(connector?.label ?? "HR record")}</span></div>`;
}

function auditResults(state) {
  const { tab, query, outcome, page } = state.auditView;
  if (tab === "failed") return failedResults(state);
  const items = state.audit.filter((row) => (!outcome || row.outcome === outcome) && includesSearch(query,
    [row.actor_label, row.action, row.event_id, DATA.employee(row.employee_id)?.employee_code,
      DATA.employee(row.employee_id)?.full_name, DATA.connector(row.connector_id)?.label])).toSorted(newestFirst);
  const view = pageData(items, page, 9);
  const rows = items.slice(view.start, view.end).map((row) => [
    `<a class="record-link mono" href="${route("audit", { entry: row.id })}">${esc(row.action)}</a>`,
    `<time datetime="${row.occurred_at}">${SHORT_DATE.format(new Date(row.occurred_at))} · ${formatTime(row.occurred_at)}</time>`,
    esc(row.actor_label), auditTarget(row), UI.status(row.outcome),
  ]);
  return rows.length
    ? UI.table("Audit history", ["Action", "Time (UTC)", "Actor", "Target", "Outcome"].map((name) => ({ name })), rows)
      + pagination("entries", "audit-page", items.length, view)
    : UI.state("empty", "No matching history", "Try another search or clear the outcome filter.", "Clear filters", "clear-audit");
}

function failedResults(state) {
  const items = state.deliveries.filter((row) => row.delivery_status === "FAILED");
  if (!items.length) return UI.state("empty", "No failed deliveries", "Deliveries that reach terminal failure will appear here.");
  const { failedQuery } = state.auditView;
  const rows = items.filter((row) => includesSearch(failedQuery, [DATA.employee(row.employee_id)?.full_name,
    DATA.employee(row.employee_id)?.employee_code, DATA.connector(row.connector_id)?.label, row.sanitized_error]))
    .map((row) => {
      const event = state.events.find((entry) => entry.event_id === row.event_id);
      return [
        `<a class="record-link mono" href="${route("audit", { tab: "failed", delivery: row.id })}">${esc(event.event_type)}</a>
        <div class="muted tiny">${esc(row.sanitized_error)}</div>`,
        auditTarget(row),
        `${row.attempt_count} / ${row.max_attempts}`,
        UI.status(row.delivery_status),
        state.role === "IT_ADMIN" ? UI.button("Retry delivery", { action: "retry", value: row.id, icon: "refresh-cw" })
          : UI.link("View details", route("audit", { tab: "failed", delivery: row.id })),
      ];
    });
  return rows.length
    ? UI.table("Failed deliveries", [{ name: "Event" }, { name: "Target" }, { name: "Attempts" }, { name: "Status" },
      { name: "Action", className: "full-cell" }], rows)
    : UI.state("empty", "No matching failures", "Try a different employee or connector.", "Clear search", "clear-audit");
}

function renderAlertSettings(state) {
  return UI.card("Alert settings", `${UI.cardHead("In-app alerts", "Choose which activity appears in your notification view.")}
    <form id="alert-form" class="stack">
      <div class="dividers preferences">${ALERT_TYPES.map(([key, label, detail]) => `<div class="split gap-16 preference">
        <p class="muted">${detail}</p>
        ${UI.checkbox(label, key, state.alerts[key])}</div>`).join("")}</div>
      <div class="dialog-foot row">${UI.button("Save settings", { kind: "primary", type: "submit" })}</div>
    </form>`, "preferences-card");
}

function renderAudit(state) {
  const { tab, query, outcome, failedQuery } = state.auditView;
  const choices = [["history", "Audit history", "#audit"], ["failed", "Failed deliveries", route("audit", { tab: "failed" })]];
  if (state.role === "IT_ADMIN") choices.push(["settings", "Alert settings", route("audit", { tab: "settings" })]);
  return pageScreen(state, "audit", "Trace changes and investigate connector delivery failures.", "", () => `
    <div class="stack gap-24">
      ${UI.tabs("Audit sections", choices, tab)}
      ${tab === "settings" ? renderAlertSettings(state) : UI.card("Audit results", `
        <form class="toolbar audit-toolbar" aria-label="Audit filters">
          ${UI.input(tab === "failed" ? "Search failures" : "Search audit history", { hiddenLabel: true, type: "search",
            placeholder: tab === "failed" ? "Search employee or connector" : "Search audit history",
            icon: "search", value: tab === "failed" ? failedQuery : query, "data-search": "audit" })}
          ${tab === "history" ? UI.select("Outcome", [["", "All outcomes"], ...["SUCCEEDED", "FAILED", "SUPERSEDED", "RETRY_REQUESTED"].map(
            (value) => [value, UI.statusLabel(value)],
          )], outcome, { "data-change": "audit-outcome" }, true) : ""}
        </form>
        <div id="audit-results">${auditResults(state)}</div>`)}
    </div>`, ["No audit activity yet", "Lifecycle changes and connector outcomes will appear here after they occur."]);
}
