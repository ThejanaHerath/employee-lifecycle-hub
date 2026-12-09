const { escape: esc } = UI;
const EVENT_NAMES = {
  [DATA.TYPES.HIRED]: "Hired",
  [DATA.TYPES.ROLE]: "Role changed",
  [DATA.TYPES.MANAGER]: "Manager changed",
  [DATA.TYPES.TEAM]: "Team moved",
  [DATA.TYPES.LEAVE]: "Leave started",
  [DATA.TYPES.EXITED]: "Offboarded",
  [DATA.TYPES.OBSERVATION]: "Platform observation",
};
const EVENT_ICONS = {
  [DATA.TYPES.HIRED]: "user-plus", [DATA.TYPES.ROLE]: "workflow", [DATA.TYPES.MANAGER]: "users",
  [DATA.TYPES.TEAM]: "layers-3", [DATA.TYPES.LEAVE]: "calendar-days", [DATA.TYPES.EXITED]: "user-minus",
};
const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });
const SHORT_DATE = new Intl.DateTimeFormat("en-GB", { month: "short", day: "numeric", timeZone: "UTC" });
const CLOCK = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "UTC" });
const formatDate = (value) => DATE.format(new Date(value));
const formatTime = (value) => CLOCK.format(new Date(value));
const newestFirst = (a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at);
const eventCode = (event) => `<code class="breakable">${esc(event.event_type)}</code>`;
const employeeInitials = (name) => name.split(" ").slice(0, 2).map((part) => part[0]).join("");
const route = (id, parameters = {}) => {
  const query = new URLSearchParams(parameters).toString();
  return `#${id}${query ? `?${query}` : ""}`;
};
const sourceLabel = (event) => event.event_type === DATA.TYPES.OBSERVATION ? "Platform" : "HR";
const statusOf = (deliveries) => {
  if (deliveries.some(({ delivery_status }) => delivery_status === "FAILED")) return "FAILED";
  if (deliveries.some(({ delivery_status }) => DATA.isPending(delivery_status))) return "IN_PROGRESS";
  if (deliveries.some(({ delivery_status }) => delivery_status === "SUCCEEDED")) return "DELIVERED";
  return deliveries.length ? "SUPERSEDED" : "NO_DELIVERIES";
};

function employeeEvents(state, id) {
  return state.events.filter((event) => event.employee_id === id).toSorted(newestFirst);
}

function visibleEmployees(state) {
  if (state.role === "PAYROLL_ADMIN") return [];
  return DATA.employees.filter((person) => {
    const latest = employeeEvents(state, person.id)[0];
    const manager = latest?.payload.current.manager_id ?? person.manager_id;
    return Boolean(latest) && (state.role !== "MANAGER" || manager === DATA.manager.id);
  });
}

function visibleEvents(state) {
  if (state.role === "PAYROLL_ADMIN") {
    const payrollIds = new Set(state.deliveries.filter((row) => row.connector_id === "mock_payroll").map((row) => row.event_id));
    return state.events.filter((event) => payrollIds.has(event.event_id));
  }
  const employeeIds = new Set(visibleEmployees(state).map(({ id }) => id));
  return state.events.filter((event) => employeeIds.has(event.employee_id));
}

function scopedDeliveries(state, events) {
  const ids = new Set(events.map((event) => event.event_id));
  if (state.role === "PAYROLL_ADMIN") return state.deliveries.filter((row) => ids.has(row.event_id) && row.connector_id === "mock_payroll");
  return state.deliveries.filter((row) => ids.has(row.event_id));
}

function pageScreen(state, id, subtitle, controls, content, empty) {
  const title = PAGES.find((page) => page.id === id).title;
  const heading = UI.heading(title, subtitle, state.preview === "success" ? controls : "");
  const states = {
    loading: () => UI.state("loading", `Loading ${title.toLowerCase()}`),
    empty: () => UI.state("empty", empty[0], empty[1], empty[2] ?? "Show sample data", empty[3]),
    error: () => UI.state("error", `Couldn’t load ${title.toLowerCase()}`, "Your current view is saved. Try loading it again.", "Retry"),
    success: content,
  };
  return heading + states[state.preview]();
}

function calendarPeriod(state) {
  return UI.select("Date range", [["week", "Last 7 days"], ["today", "Today"]], state.period,
    { "data-change": "period", id: "date-range" }, true);
}

function metric(label, value, detail, icon, tone = "") {
  return UI.card(label, `<div class="split"><h2>${esc(label)}</h2>${UI.tile(icon, tone)}</div>
    <p class="metric-number">${value}</p><p class="muted">${esc(detail)}</p>`, "card-pad metric");
}

function volumeChart(events, period) {
  const buckets = period === "today"
    ? [0, 6, 12, 18].map((hour) => ({
      label: `${String(hour).padStart(2, "0")}:00`,
      events: events.filter((event) => Math.floor(new Date(event.occurred_at).getUTCHours() / 6) * 6 === hour),
    }))
    : [3, 4, 5, 6, 7, 8, 9].map((day) => {
      const time = DATA.at(day, "00:00");
      return { label: SHORT_DATE.format(new Date(time)), events: events.filter((event) => event.occurred_at.slice(0, 10) === time.slice(0, 10)) };
    });
  const counts = buckets.map((bucket) => {
    const hired = bucket.events.filter((event) => event.event_type === DATA.TYPES.HIRED).length;
    return { label: bucket.label, hired, other: bucket.events.length - hired };
  });
  const step = Math.max(1, Math.ceil(Math.max(...counts.map(({ hired, other }) => hired + other)) / 4));
  const axis = [4, 3, 2, 1, 0].map((value) => value * step);
  const percent = (count) => (count / axis[0]) * 100;
  const dateLabel = period === "today" ? "9 Dec 2026 · 6-hour intervals · UTC" : "3–9 Dec 2026 · UTC";
  return UI.card("Event volume", `
    ${UI.cardHead("Event volume", dateLabel, `<div class="row wrap gap-16 chart-legend">
      <span class="row"><i aria-hidden="true"></i>Hires</span><span class="row"><i class="other" aria-hidden="true"></i>Other events</span></div>`)}
    <figure>
      <figcaption class="sr-only">${events.length} lifecycle events. ${counts.map(({ label, hired, other }) =>
        `${label}: ${hired} hires and ${other} other events.`).join(" ")}</figcaption>
      <div class="chart" aria-hidden="true">
        <div class="chart-axis">${axis.map((value) => `<span>${value}</span>`).join("")}</div>
        <div class="chart-plot" style="--buckets:${counts.length}">
          <div class="chart-lines">${axis.map(() => "<span></span>").join("")}</div>
          ${counts.map(({ label, hired, other }) => `<div class="chart-column" title="${label} · ${hired} hires · ${other} other events">
            <div class="chart-bar"><span class="bar-other" style="height:${percent(other)}%"></span><span class="bar-hire" style="height:${percent(hired)}%"></span></div>
            <span class="chart-label">${label}</span>
          </div>`).join("")}
        </div>
      </div>
    </figure>`, "volume-card span-8");
}

function systemHealth(state) {
  const issues = scopedDeliveries(state, visibleEvents(state)).filter(({ delivery_status }) => delivery_status === "FAILED");
  const gitIssue = issues.some(({ connector_id }) => connector_id === "github_org");
  const services = state.role === "PAYROLL_ADMIN"
    ? [["wallet", "Mock Payroll", "Sprint 2 connector", "DISABLED"]]
    : [
      ["server", "Hub API", "Liveness check", "HEALTHY"],
      ["database", "Outbox worker", "Delivery queue", "HEALTHY"],
      ["git-branch", "GitHub Organization", gitIssue ? "Revocation failed" : "Organization access", gitIssue ? "NEEDS_ATTENTION" : "ENABLED"],
      ["messages-square", "Mock Workspace", "Email & channels", "ENABLED"],
    ];
  return UI.card("System health", `${UI.cardHead("System health", "Demo service snapshot")}
    <div class="health-list dividers">${services.map(([icon, title, detail, status]) => `<div class="split health-line">
      <span class="row gap-16">${UI.tile(icon, "neutral")}<span class="stack"><strong>${title}</strong><span class="muted tiny">${detail}</span></span></span>
      ${UI.status(status)}</div>`).join("")}</div>
    ${DATA.roles[state.role].pages.includes("integrations") ? `<div class="card-foot">${UI.link("View integrations", "#integrations")}</div>` : ""}`, "health-card span-4");
}

function eventRows(state, events, connector = "") {
  const columns = [{ name: "Event" }, { name: "Employee" }, { name: "Source" }, { name: "Occurred (UTC)" }, { name: "Delivery" }];
  const rows = events.map((event) => {
    const employee = DATA.employee(event.employee_id);
    const href = state.role === "IT_ADMIN" ? route("events", { event: event.event_id })
      : route("timeline", { employee: event.employee_id });
    const deliveries = scopedDeliveries(state, [event]).filter((row) => !connector || row.connector_id === connector);
    return [
      `<div class="row event-title">${UI.tile(EVENT_ICONS[event.event_type] ?? "activity", event.event_type === DATA.TYPES.EXITED ? "amber" : "")}
        <div class="stack min-0"><a class="record-link" href="${href}">${eventCode(event)}</a><span class="muted tiny">Schema ${event.schema_version}</span></div></div>`,
      `<div class="stack"><span class="strong">${esc(employee.full_name)}</span><span class="muted tiny">${employee.employee_code}</span></div>`,
      esc(sourceLabel(event)),
      `<time class="stack nowrap" datetime="${event.occurred_at}"><span>${SHORT_DATE.format(new Date(event.occurred_at))}</span>
        <span class="muted tiny">${formatTime(event.occurred_at)}</span></time>`,
      UI.status(statusOf(deliveries)),
    ];
  });
  return { columns, rows };
}

function renderDashboard(state) {
  return pageScreen(state, "dashboard", "Track employee changes and how they reach connected systems.", calendarPeriod(state), () => {
    const events = visibleEvents(state).filter((event) => state.period !== "today" || event.occurred_at.startsWith(DATA.today)).toSorted(newestFirst);
    const hires = events.filter(({ event_type }) => event_type === DATA.TYPES.HIRED);
    const exits = events.filter(({ event_type }) => event_type === DATA.TYPES.EXITED);
    const pending = scopedDeliveries(state, events).filter(({ delivery_status }) => DATA.isPending(delivery_status));
    const todayCount = (items) => items.filter(({ occurred_at }) => occurred_at.startsWith(DATA.today)).length;
    const { columns, rows } = eventRows(state, events.slice(0, 5));
    const review = state.role === "IT_ADMIN" ? UI.link("View event stream", "#events") : "";
    return `<div class="grid dashboard-grid" data-layer="Dashboard / Overview">
      <div class="metric-grid span-12">${metric("Hires", hires.length, `${todayCount(hires)} recorded today`, "user-plus")}
      ${metric("Exits", exits.length, `${todayCount(exits)} recorded today`, "user-minus", "neutral")}
      ${metric("Pending tasks", pending.length, `${pending.filter(({ delivery_status }) => delivery_status === "RETRY_SCHEDULED").length} retries scheduled`, "timer", "amber")}</div>
      ${volumeChart(events, state.period)}${systemHealth(state)}
      ${UI.card("Recent events", UI.cardHead("Recent events", "Latest lifecycle changes in this view.", review)
        + (rows.length ? UI.table("Recent lifecycle events", columns, rows)
          : `<p class="card-pad muted">${state.role === "PAYROLL_ADMIN" ? "Mock Payroll is disabled. No profile sync events are available." : "No events in this date range."}</p>`), "span-12")}
    </div>`;
  }, ["No lifecycle activity yet", "New hires and exits will appear here after HR records them."]);
}

function includesSearch(query, values) {
  return values.some((value) => String(value ?? "").toLowerCase().includes(query.trim().toLowerCase()));
}

function pageData(rows, page, size) {
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  return { current, pages, start: (current - 1) * size, end: Math.min(current * size, rows.length) };
}

function pagination(label, key, total, view) {
  return `<div class="card-foot split wrap table-footer">
    <span class="muted tiny" role="status">${total ? `${view.start + 1}–${view.end} of ${total} ${label}` : `0 ${label}`}</span>
    <div class="row">${UI.button("Previous page", { icon: "chevron-left", iconOnly: true, action: key, value: "prev", attributes: { disabled: view.current === 1 } })}
      ${UI.button("Next page", { icon: "chevron-right", iconOnly: true, action: key, value: "next", attributes: { disabled: view.current >= view.pages } })}</div>
  </div>`;
}

function streamResults(state) {
  const { query, type, status, connector, page } = state.stream;
  const events = visibleEvents(state).filter((event) => {
    const person = DATA.employee(event.employee_id);
    const deliveries = scopedDeliveries(state, [event]).filter((row) => !connector || row.connector_id === connector);
    return (!type || event.event_type === type) && (!connector || deliveries.length > 0)
      && (!status || statusOf(deliveries) === status)
      && includesSearch(query, [event.event_type, event.event_id, person.full_name, person.employee_code]);
  }).toSorted(newestFirst);
  const view = pageData(events, page, 9);
  const { columns, rows } = eventRows(state, events.slice(view.start, view.end), connector);
  return rows.length ? UI.table("Live lifecycle events", columns, rows) + pagination("events", "events-page", events.length, view)
    : UI.state("empty", "No matching events", "Change the search or clear the filters to see more lifecycle events.", "Clear filters", "clear-stream");
}

function renderEvents(state) {
  const { query, type, status, connector } = state.stream;
  const controls = UI.badge(state.paused ? "Paused" : "Streaming sample events", state.paused ? "warning" : "success")
    + UI.button(state.paused ? "Resume" : "Pause", { icon: state.paused ? "play" : "pause", action: "toggle-stream", attributes: { id: "stream-toggle" } });
  return pageScreen(state, "events", "Follow lifecycle events and inspect how each connector handled them.", controls, () => UI.card(
    "Event stream",
    `<form class="toolbar stream-toolbar" aria-label="Event filters">
      ${UI.input("Search events", { hiddenLabel: true, type: "search", placeholder: "Search event, employee or ID", icon: "search", value: query, "data-search": "stream" })}
      ${UI.select("Event type", [["", "All event types"], ...Object.values(DATA.TYPES).map((event) => [event, event])], type,
        { "data-change": "stream-type" }, true)}
      ${UI.select("Delivery status", [["", "All statuses"], ...["DELIVERED", "IN_PROGRESS", "FAILED", "NO_DELIVERIES", "SUPERSEDED"].map((value) => [value, UI.statusLabel(value)])], status,
        { "data-change": "stream-status" }, true)}
      ${UI.select("Connector", [["", "All connectors"], ...DATA.connectors.map(({ id, label }) => [id, label])], connector,
        { "data-change": "stream-connector" }, true)}
    </form><div id="stream-results">${streamResults(state)}</div>`,
  ), ["No events yet", "After a lifecycle event is recorded, it will be visible to authorized users here."]);
}

function employmentNote(event) {
  const { previous, current } = event.payload;
  switch (event.event_type) {
    case DATA.TYPES.HIRED: return `Registered as ${current.job_role} in ${current.department_team}.`;
    case DATA.TYPES.ROLE: return `Role changed from ${previous.job_role} to ${current.job_role}.`;
    case DATA.TYPES.TEAM: return `Moved from ${previous.department_team} to ${current.department_team}.`;
    case DATA.TYPES.MANAGER: return "Reporting manager updated on the employee record.";
    case DATA.TYPES.LEAVE: return "HR recorded the start of employee leave.";
    case DATA.TYPES.EXITED: return "HR recorded the exit and queued removal of managed access.";
    default: return "A connected platform reported a change in observed access.";
  }
}

function timelineMilestones(state, person) {
  const events = employeeEvents(state, person.id).toReversed();
  return events.flatMap((event) => {
    const deliveries = scopedDeliveries(state, [event]);
    const status = statusOf(deliveries);
    const heading = EVENT_NAMES[event.event_type];
    const failedExit = event.event_type === DATA.TYPES.EXITED && status === "FAILED";
    const record = {
      title: heading, note: employmentNote(event), timestamp: event.occurred_at, event_id: event.event_id,
      type: event.event_type, status: failedExit ? "NEEDS_ATTENTION" : status,
      icon: EVENT_ICONS[event.event_type], failure: failedExit,
    };
    const completed = event.event_type === DATA.TYPES.HIRED && deliveries.length > 0
      && deliveries.every(({ observed_access, delivery_status }) => delivery_status === "SUCCEEDED"
        && observed_access.length > 0 && observed_access.every(({ observed_state }) => observed_state === "ACTIVE"));
    if (!completed) return [record];
    const completion = deliveries.map((delivery) => delivery.last_attempted_at).sort().at(-1);
    return [record, {
      title: "Onboarding complete", note: "GitHub Organization and Mock Workspace access were observed as active.",
      timestamp: completion, event_id: event.event_id, type: event.event_type, status: "COMPLETE", icon: "check",
    }];
  }).sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
}

function accessSummary(state, person) {
  const deliveries = scopedDeliveries(state, employeeEvents(state, person.id))
    .toSorted((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const access = DATA.connectors.flatMap((connector) => {
    const current = deliveries.find(({ connector_id }) => connector_id === connector.id);
    if (!current) return [];
    const observed = deliveries.find(({ connector_id, observed_access }) => connector_id === connector.id && observed_access.length > 0)
      ?.observed_access[0];
    return [`<div class="access-row stack">
      <div class="split wrap"><div class="row">${UI.icon(connector.icon, 17)}<strong>${connector.label}</strong></div>
        ${UI.status(observed?.observed_state ?? "NOT_OBSERVED")}</div>
      ${observed ? `<code class="muted tiny">${esc(observed.grant_name)}</code>` : ""}
      <span class="muted tiny">Dispatch · ${UI.statusLabel(current.delivery_status)}</span></div>`];
  });
  return UI.card("Platform access", `${UI.cardHead("Platform access", "Latest observed grant and dispatch.")}
    <div class="dividers">${access.length ? access.join("") : '<p class="card-pad muted">No connector activity for this employee.</p>'}</div>`, "access-card span-4");
}

function renderTimeline(state) {
  const people = visibleEmployees(state);
  const person = people.find(({ id }) => id === state.employee) ?? people[0];
  const picker = person ? `<div class="employee-picker">${UI.select("Employee", people.map(({ id, full_name, employee_code }) =>
    [id, `${full_name} · ${employee_code}`]), person.id, { "data-change": "employee", id: "employee-picker" }, true)}</div>` : "";
  return pageScreen(state, "timeline", "Trace changes to one employee record and the access they triggered.", picker, () => {
    if (!person) return UI.state("empty", "No employee records", "An employee with lifecycle history will appear here.");
    const events = employeeEvents(state, person.id);
    const profile = events[0].payload.current;
    const manager = profile.manager_id ?? person.manager_id;
    const history = timelineMilestones(state, person);
    const values = [["Employee ID", person.employee_code], ["Department", profile.department_team], ["Start date", formatDate(person.start_date)],
      ["Manager", manager === DATA.manager.id ? DATA.manager.label : "Unassigned"]];
    return `<div class="grid" data-layer="Employee Timeline / Layout">
      ${UI.card("Employee profile", `<div class="split wrap gap-16">
        <div class="row gap-16">${UI.avatar(employeeInitials(person.full_name), true)}<div class="stack person-heading">
          <h2>${esc(person.full_name)}</h2><p class="muted">${esc(profile.job_role)}</p></div></div>
        ${UI.status(profile.employment_status)}</div>
        <dl class="profile-facts">${values.map(([label, value]) => `<div><dt class="muted tiny">${label}</dt><dd class="strong">${esc(value)}</dd></div>`).join("")}</dl>`,
      "card-pad profile-card span-12")}
      ${UI.card("Lifecycle activity", `${UI.cardHead("Lifecycle activity", "Earliest to latest · UTC")}
        <ol class="timeline">${history.map((item) => {
          const isIT = state.role === "IT_ADMIN";
          const failed = state.deliveries.find((row) => row.event_id === item.event_id && row.delivery_status === "FAILED");
          return `<li><span class="timeline-icon ${item.failure ? "attention" : ""}">${UI.icon(item.icon ?? "activity", 17)}</span>
            <div class="timeline-body stack">
              <div class="split wrap"><h3>${esc(item.title)}</h3>${UI.status(item.status)}</div>
              <time class="muted tiny" datetime="${item.timestamp}">${formatDate(item.timestamp)} · ${formatTime(item.timestamp)}</time>
              <p>${esc(item.note)}</p>
              ${isIT ? UI.link(item.type, route("events", { event: item.event_id }), "arrow-up-right", "record-link mono") : `<code>${esc(item.type)}</code>`}
              ${item.failure ? UI.notice("GitHub access revocation needs attention.", "warning") : ""}
              ${isIT && failed ? UI.link("Inspect failure", route("audit", { tab: "failed", delivery: failed.id })) : ""}
            </div></li>`;
        }).join("")}</ol>`, "span-8")}
      ${accessSummary(state, person)}
    </div>`;
  }, ["No recorded lifecycle history", "When HR records a change, it will appear in the employee timeline."]);
}
