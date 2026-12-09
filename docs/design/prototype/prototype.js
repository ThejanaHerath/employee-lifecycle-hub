const app = document.querySelector("#app");
const overlay = document.querySelector("#overlay");
const toastRegion = document.querySelector("#toast-region");
const initialStream = () => ({ query: "", type: "", status: "", connector: "", page: 1 });
const state = {
  role: "IT_ADMIN",
  route: "dashboard",
  preview: "success",
  period: "week",
  employee: DATA.pilot,
  events: [...DATA.events],
  deliveries: [...DATA.deliveries],
  audit: [...DATA.audit],
  asOf: DATA.asOf,
  stream: initialStream(),
  paused: false,
  rules: [...DATA.rules],
  ruleId: DATA.rules[0].id,
  ruleEvent: DATA.TYPES.HIRED,
  draft: null,
  auditView: { tab: "history", query: "", failedQuery: "", outcome: "", page: 1 },
  alerts: { failure: true, pause: false, drift: true },
  navOpen: false,
};
const renderers = {
  dashboard: renderDashboard, events: renderEvents, timeline: renderTimeline, rules: renderRules,
  integrations: renderIntegrations, audit: renderAudit, cover: renderCover, "design-system": renderDesignSystem,
};
const previews = [["success", "Success"], ["loading", "Loading"], ["empty", "Empty"], ["error", "Error"]];
const canVisit = (id) => DATA.roles[state.role].pages.includes(id) || id === "cover" || id === "design-system";
const currentPage = () => PAGES.find(({ id }) => id === state.route);

function navItem(entry) {
  const current = entry.id === state.route;
  return `<a class="nav-item" href="#${entry.id}" title="${esc(entry.title)}"
    data-layer="Sidebar / Nav item / ${current ? "Active" : "Default"}"${current ? ' aria-current="page"' : ""}>
    ${UI.icon(entry.icon, 18)}<span class="nav-label">${esc(entry.label)}</span></a>`;
}

function renderSidebar() {
  const links = PAGES.slice(0, 6).filter(({ id }) => canVisit(id));
  return `<aside class="sidebar${state.navOpen ? " is-open" : ""}" id="workspace-sidebar" data-layer="Sidebar"${state.navOpen ? ' role="dialog" aria-modal="true" aria-label="Workspace navigation"' : ""}>
    <div class="split">
      <a class="brand" href="#dashboard"><span class="brand-mark">${UI.icon("workflow", 24)}</span>
        <span class="brand-label">Lifecycle Hub</span></a>
      ${UI.button("Close navigation", { kind: "ghost", icon: "x", iconOnly: true, action: "close-nav", className: "nav-close" })}
    </div>
    <nav aria-label="Workspace navigation">
      <p class="nav-heading muted tiny strong">Workspace</p>
      <div class="nav-list">${links.map(navItem).join("")}</div>
    </nav>
    <div class="sidebar-foot">
      <nav aria-label="Design review navigation">${navItem(PAGES[6])}</nav>
      <div class="workspace-mark row muted tiny strong">${UI.icon("building-2", 16)}Surge Global</div>
    </div>
  </aside>`;
}

function renderTopbar() {
  const profile = DATA.roles[state.role];
  const page = currentPage();
  const stateMenu = DATA.roles[state.role].pages.includes(page.id) ? `<details class="menu" data-menu="states">
    <summary class="ui-button ghost square" aria-label="Preview page states" title="Preview page states">${UI.icon("scan-line", 18)}</summary>
    <div class="card menu-popup stack">
      <span class="tiny muted strong menu-title">Preview state</span>
      ${previews.map(([key, label]) => UI.button(label, { kind: "ghost", action: "change-preview", value: key,
        icon: state.preview === key ? "check" : undefined, attributes: { "aria-pressed": String(state.preview === key) } })).join("")}
    </div>
  </details>` : "";
  const profileMenu = `<details class="menu" data-menu="roles">
    <summary class="ui-button ghost profile-button" id="role-control" aria-label="${profile.initials} ${profile.label} · Switch review role">${UI.avatar(profile.initials)}
      <span class="profile-label">${profile.label}</span><span class="profile-caret">${UI.icon("chevron-down", 16)}</span></summary>
    <div class="card menu-popup stack">
      <span class="tiny muted strong menu-title">Preview as</span>
      ${Object.entries(DATA.roles).map(([key, role]) => UI.button(role.label, { kind: "ghost", action: "switch-role", value: key,
        icon: state.role === key ? "check" : undefined, attributes: { "aria-pressed": String(state.role === key) } })).join("")}
    </div>
  </details>`;
  const alerts = state.role === "IT_ADMIN" ? UI.button("Notifications", { kind: "ghost", icon: "bell", iconOnly: true, action: "notifications" }) : "";
  return `<header class="topbar split" data-layer="Top Bar">
    <div class="row min-0">
      ${UI.button("Open navigation", { kind: "ghost", icon: "menu", iconOnly: true, action: "open-nav", className: "nav-toggle",
        attributes: { id: "nav-toggle", "aria-controls": "workspace-sidebar", "aria-expanded": String(state.navOpen) } })}
      <div class="row breadcrumb"><span class="breadcrumb-root">Workspace</span>
        ${UI.icon("chevron-right", 14)}<span class="strong">${esc(page.label)}</span></div>
    </div>
    <div class="row topbar-tools">${stateMenu}${alerts}<span class="topbar-divider"></span>${profileMenu}</div>
  </header>`;
}

function render() {
  const page = currentPage();
  document.title = `${page.title} · Employee Lifecycle Hub`;
  app.innerHTML = `<div class="app-shell">${renderSidebar()}
    ${state.navOpen ? '<div class="nav-backdrop" aria-hidden="true" data-action="close-nav"></div>' : ""}
    <div class="workspace"${state.navOpen ? " inert" : ""}>${renderTopbar()}
      <main id="content" class="main" tabindex="-1" data-layer="${esc(page.title)} / Content">${renderers[page.id](state)}</main>
    </div>
  </div>`;
}

let overlayState = null;
let toastTimer;
let feedTimer;

function focus(selector) {
  document.querySelector(selector)?.focus({ preventScroll: true });
}

function drawOverlay(descriptor) {
  overlay.className = overlayState.drawer ? "drawer" : "modal";
  overlay.innerHTML = `<header class="dialog-head split">
    <div class="stack min-0"><h2 id="overlay-title">${esc(descriptor.name)}</h2>
    ${descriptor.subtitle ? `<span class="drawer-context mono breakable">${esc(descriptor.subtitle)}</span>` : ""}</div>
    ${UI.button("Close dialog", { kind: "ghost", icon: "x", iconOnly: true, action: "close-overlay", attributes: { autofocus: true } })}
  </header>${descriptor.tabs ?? ""}
  <div class="dialog-body drawer-content">${descriptor.body}</div>
  ${descriptor.actions ? `<footer class="dialog-foot row wrap">${descriptor.actions}</footer>` : ""}
  <div class="toast-region" role="status" aria-live="polite"></div>`;
  if (!overlay.open) overlay.showModal();
}

function openDrawer(kind, data, previousFocus, cleanHash = false) {
  overlayState = { kind, data, previousFocus, cleanHash, drawer: true, tab: "summary" };
  const descriptor = {
    event: () => eventInspector(state, data, "summary"),
    connector: () => integrationInspector(state, data),
    entry: () => auditInspector(data),
    failure: () => failureInspector(state, data),
    notifications: () => notificationInspector(state),
  };
  drawOverlay(descriptor[kind]());
  focus('#overlay [data-action="close-overlay"]');
}

function openModal(descriptor, options = {}) {
  overlayState = { drawer: false, ...options };
  drawOverlay(descriptor);
  focus(overlayState.kind === "retry" ? '#overlay [data-action="cancel-retry"]' : '#overlay [data-action="close-overlay"]');
}

function clearRouteParameters(keys) {
  const [, query] = location.hash.slice(1).split("?");
  const params = new URLSearchParams(query);
  keys.forEach((key) => params.delete(key));
  history.replaceState(null, "", route(state.route, Object.fromEntries(params)));
}

function returnFocus(element) {
  if (element?.isConnected) {
    element.focus({ preventScroll: true });
    return;
  }
  const href = element?.getAttribute("href");
  const link = href && [...document.querySelectorAll("#content a[href]")].find((entry) => entry.getAttribute("href") === href);
  (link || document.querySelector("#content"))?.focus({ preventScroll: true });
}

function closeOverlay(restore = true) {
  if (!overlay.open) return;
  const previous = overlayState;
  overlayState = null;
  overlay.close();
  overlay.innerHTML = "";
  if (!restore) return;
  if (previous?.cleanHash) clearRouteParameters(["event", "entry", "delivery", "detail"]);
  returnFocus(previous?.previousFocus);
}

function redraw(selector) {
  render();
  if (selector) focus(selector);
}

function showToast(message, tone = "success") {
  clearTimeout(toastTimer);
  const region = overlay.open ? overlay.querySelector(".toast-region") : toastRegion;
  region.innerHTML = `<div class="toast ${tone}" data-layer="Toast / ${tone}">${UI.icon(tone === "success" ? "circle-check" : "circle-alert", 18)}
    <span>${esc(message)}</span></div>`;
  toastTimer = setTimeout(() => { region.innerHTML = ""; }, 5200);
}

function publishSampleEvent() {
  const next = DATA.stagedEvent;
  if (state.events.some(({ event_id }) => event_id === next.event_id)) return;
  state.events.push(next);
  state.deliveries.push(...DATA.makeDeliveries(next).map((row) => ({
    ...row, delivery_status: "PENDING", attempt_count: 0, http_status: null, sanitized_error: null,
    last_attempted_at: null, observed_access: [],
  })));
  state.audit.push(DATA.eventAudit(next));
  state.asOf = next.occurred_at;
  const results = document.querySelector("#stream-results");
  if (results && !results.contains(document.activeElement) && !overlay.open) {
    results.innerHTML = streamResults(state);
  }
}

function scheduleStream() {
  clearTimeout(feedTimer);
  const canStream = state.route === "events" && state.preview === "success" && !state.paused;
  if (canStream) feedTimer = setTimeout(publishSampleEvent, 18000);
}

function openFromRoute(params, priorFocus) {
  if (state.preview !== "success") return;
  if (state.route === "events" && params.has("event")) {
    const event = visibleEvents(state).find(({ event_id }) => event_id === params.get("event"));
    if (event) openDrawer("event", event, priorFocus, true);
  }
  if (state.route === "integrations" && params.has("detail")) {
    const id = params.get("detail");
    const connector = DATA.connector(id);
    if (connector && (state.role === "IT_ADMIN" || id === "mock_payroll")) {
      openDrawer("connector", connector, priorFocus, true);
    }
  }
  if (state.route === "audit" && params.has("entry")) {
    const row = state.audit.find(({ id }) => id === params.get("entry"));
    if (row) openDrawer("entry", row, priorFocus, true);
  }
  if (state.route === "audit" && params.has("delivery")) {
    const row = state.deliveries.find(({ id, delivery_status }) => id === params.get("delivery") && delivery_status === "FAILED");
    if (row) openDrawer("failure", row, priorFocus, true);
  }
}

function onRoute(initial = false) {
  const previousId = state.route;
  const priorFocus = document.activeElement;
  closeOverlay(false);
  const [id, query] = location.hash.slice(1).split("?");
  state.route = canVisit(id) ? id : "dashboard";
  state.navOpen = false;
  const params = new URLSearchParams(query);
  const requestedPreview = params.get("state");
  state.preview = previews.some(([key]) => key === requestedPreview) ? requestedPreview : "success";

  if (state.route === "timeline" && params.has("employee")) state.employee = params.get("employee");
  if (state.route === "events" && params.has("connector")) {
    state.stream = { ...initialStream(), connector: DATA.connector(params.get("connector"))?.id ?? "" };
  }
  if (state.route === "rules") {
    const rule = params.get("rule");
    const valid = rule === "new" || state.rules.some(({ id }) => id === rule);
    if (valid && state.ruleId !== rule) {
      state.ruleId = rule;
      state.draft = null;
    }
  }
  if (state.route === "audit") {
    const tab = params.get("tab");
    state.auditView.tab = tab === "failed" || (tab === "settings" && state.role === "IT_ADMIN") ? tab : "history";
  }
  render();
  if (!initial && previousId !== state.route) {
    window.scrollTo(0, 0);
    focus("#content");
  } else if (!initial) {
    if (priorFocus?.dataset.change === "pick-rule") focus('[data-change="pick-rule"]');
    else returnFocus(priorFocus);
  }
  openFromRoute(params, priorFocus);
  if (id && id !== state.route) {
    history.replaceState(null, "", route(state.route));
    if (!initial) showToast("Switch review roles to view that screen.", "info");
  }
  scheduleStream();
}

function choosePreview(value) {
  const [id, query] = location.hash.slice(1).split("?");
  const params = new URLSearchParams(id === state.route ? query : "");
  ["event", "entry", "delivery", "detail", "state"].forEach((key) => params.delete(key));
  if (value !== "success") params.set("state", value);
  history.replaceState(null, "", route(state.route, Object.fromEntries(params)));
  onRoute(true);
  focus('[aria-label="Preview page states"]');
}

function switchRole(role) {
  if (!DATA.roles[role]) return;
  state.role = role;
  state.stream = initialStream();
  state.employee = DATA.pilot;
  if (!canVisit(state.route)) history.replaceState(null, "", "#dashboard");
  onRoute(true);
  focus("#role-control");
}

function toggleNavigation(open) {
  state.navOpen = open;
  redraw(open ? "#workspace-sidebar .nav-close" : "#nav-toggle");
}

function redrawResults(kind) {
  const result = document.querySelector(kind === "stream" ? "#stream-results" : "#audit-results");
  if (result) result.innerHTML = kind === "stream" ? streamResults(state) : auditResults(state);
}

function updateSearch(input) {
  if (input.dataset.search === "stream") {
    state.stream.query = input.value;
    state.stream.page = 1;
    redrawResults("stream");
  } else if (input.dataset.search === "audit") {
    const key = state.auditView.tab === "failed" ? "failedQuery" : "query";
    state.auditView[key] = input.value;
    state.auditView.page = 1;
    redrawResults("audit");
  }
}

function handleSelect(select) {
  const { change } = select.dataset;
  if (change?.startsWith("stream-")) {
    state.stream[change.slice(7)] = select.value;
    state.stream.page = 1;
    redrawResults("stream");
  } else if (change === "audit-outcome") {
    state.auditView.outcome = select.value;
    state.auditView.page = 1;
    redrawResults("audit");
  } else if (change === "period") {
    state.period = select.value;
    redraw("#date-range");
  } else if (change === "pick-rule") {
    location.hash = route("rules", { rule: select.value });
  } else if (change === "employee") {
    state.employee = select.value;
    history.replaceState(null, "", route("timeline", { employee: state.employee }));
    redraw("#employee-picker");
  }
}

function readRuleForm(form) {
  const data = new FormData(form);
  const keys = ["subject_type", "subject_value", "connector_id", "target_grant"];
  state.ruleEvent = data.get("rule_event");
  state.draft = {
    id: state.ruleId,
    ...Object.fromEntries(keys.map((key) => [key, String(data.get(key) ?? "").trim()])),
    is_active: data.has("is_active"),
  };
  return state.draft;
}

function validRule(form) {
  const draft = readRuleForm(form);
  if (!form.reportValidity()) return null;
  if (draft.subject_value && draft.target_grant) return draft;
  document.querySelector("#rule-error").textContent = "Enter a match value and target grant.";
  form.elements[!draft.subject_value ? "subject_value" : "target_grant"].focus();
  return null;
}

function saveRule(form) {
  const draft = validRule(form);
  if (!draft) return;
  const identity = (rule) => [rule.subject_type, rule.subject_value, rule.connector_id, rule.target_grant].join("|").toLowerCase();
  const duplicate = state.rules.some((rule) => rule.id !== draft.id && identity(rule) === identity(draft));
  if (duplicate) {
    document.querySelector("#rule-error").textContent = "A mapping with this subject, connector and target grant already exists.";
    form.elements.target_grant.focus();
    return;
  }
  if (draft.id === "new") {
    const saved = { ...draft, id: `review-rule-${state.rules.length + 1}` };
    state.rules.push(saved);
    state.ruleId = saved.id;
  } else {
    state.rules = state.rules.map((rule) => rule.id === draft.id ? { ...draft } : rule);
  }
  state.draft = null;
  history.replaceState(null, "", route("rules", { rule: state.ruleId }));
  redraw('#rule-form button[type="submit"]');
  showToast("Access mapping saved in this preview.");
}

function saveAlerts(form) {
  const choices = new FormData(form);
  state.alerts = Object.fromEntries(ALERT_TYPES.map(([key]) => [key, choices.has(key)]));
  showToast("In-app alert preferences saved.");
}

function askRetry(id, trigger) {
  const row = state.deliveries.find((entry) => entry.id === id && entry.delivery_status === "FAILED");
  if (!row || state.role !== "IT_ADMIN") return;
  openModal(retryConfirmation(state, row), {
    kind: "retry", previousFocus: overlayState?.previousFocus ?? trigger,
    restoreFailure: overlayState?.kind === "failure", cleanHash: overlayState?.cleanHash,
  });
}

function cancelRetry() {
  const id = overlay.querySelector('[data-action="confirm-retry"]')?.dataset.value;
  const row = state.deliveries.find((entry) => entry.id === id);
  if (overlayState?.restoreFailure && row) {
    openDrawer("failure", row, overlayState.previousFocus, true);
  } else closeOverlay();
}

function queueRetry(id) {
  const row = state.deliveries.find((entry) => entry.id === id && entry.delivery_status === "FAILED");
  if (!row || state.role !== "IT_ADMIN") return;
  state.deliveries = state.deliveries.map((delivery) => delivery.id === id
    ? { ...delivery, delivery_status: "PENDING", next_attempt_at: state.asOf } : delivery);
  state.audit.push({
    id: `preview-retry-${id}`, occurred_at: state.asOf, actor_label: DATA.roles.IT_ADMIN.name,
    employee_id: row.employee_id, event_id: row.event_id, connector_id: row.connector_id,
    action: "outbox.retry_requested", outcome: "RETRY_REQUESTED", details: { delivery_id: id },
  });
  closeOverlay();
  clearRouteParameters(["delivery"]);
  redraw("#content");
  showToast("Retry queued for one delivery in this preview.");
}

async function copyEvent() {
  const event = overlayState?.data;
  if (!event) return;
  const payload = JSON.stringify(event, null, 2);
  try {
    await navigator.clipboard.writeText(payload);
    showToast("Event JSON copied.");
  } catch {
    const range = document.createRange();
    range.selectNodeContents(document.querySelector("#event-json"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    showToast(document.execCommand("copy") ? "Event JSON copied." : "Event JSON selected.", "info");
  }
}

app.addEventListener("input", (event) => {
  updateSearch(event.target);
  if (event.target.closest("#rule-form")) {
    readRuleForm(event.target.form);
    document.querySelector("#rule-error").textContent = "";
  }
});
app.addEventListener("change", (event) => handleSelect(event.target));
app.addEventListener("submit", (event) => {
  event.preventDefault();
  if (event.target.id === "rule-form" && state.role === "IT_ADMIN") saveRule(event.target);
  if (event.target.id === "alert-form" && state.role === "IT_ADMIN") saveAlerts(event.target);
});

function shiftPage(view, kind, direction) {
  view.page = Math.max(1, view.page + (direction === "next" ? 1 : -1));
  redrawResults(kind);
  const result = document.querySelector(kind === "stream" ? "#stream-results" : "#audit-results");
  const button = result.querySelector(`[data-value="${direction}"]:not(:disabled)`) ?? result.querySelector("button:not(:disabled)");
  button?.focus({ preventScroll: true });
}

const actions = {
  "open-nav": () => toggleNavigation(true), "close-nav": () => toggleNavigation(false),
  "change-preview": (key) => choosePreview(key), recover: () => choosePreview("success"),
  "switch-role": (key) => switchRole(key),
  "toggle-stream": () => {
    state.paused = !state.paused;
    if (!state.paused) publishSampleEvent();
    redraw("#stream-toggle");
    scheduleStream();
  },
  "events-page": (direction) => shiftPage(state.stream, "stream", direction),
  "audit-page": (direction) => shiftPage(state.auditView, "audit", direction),
  "clear-stream": () => {
    state.stream = initialStream();
    clearRouteParameters(["connector"]);
    redraw('[data-search="stream"]');
  },
  "clear-audit": () => {
    Object.assign(state.auditView, { query: "", failedQuery: "", outcome: "", page: 1 });
    redraw('[data-search="audit"]');
  },
  "empty-new-rule": () => { location.hash = route("rules", { rule: "new" }); },
  "test-rule": (_value, trigger) => {
    const draft = validRule(trigger.form);
    if (draft && state.role === "IT_ADMIN") openModal(ruleTestResult(state, draft), { previousFocus: trigger });
  },
  notifications: (_value, trigger) => {
    if (state.role === "IT_ADMIN") openDrawer("notifications", null, trigger);
  },
  retry: (id, trigger) => askRetry(id, trigger), "cancel-retry": cancelRetry, "confirm-retry": queueRetry,
  "close-overlay": () => overlayState?.kind === "retry" ? cancelRetry() : closeOverlay(),
  "event-tab": (key) => {
    overlayState.tab = key;
    drawOverlay(eventInspector(state, overlayState.data, key));
    focus(`#overlay [data-value="${key}"]`);
  },
  "copy-json": copyEvent,
  "sample-toast": () => showToast("Sample confirmation rendered."),
  "sample-modal": (_value, trigger) => openModal({
    name: "Confirm action",
    body: "<p>A confirmation dialog gives a short summary of the action.</p>",
    actions: UI.button("Close", { kind: "primary", action: "close-overlay" }),
  }, { previousFocus: trigger }),
};

document.addEventListener("click", (event) => {
  if (event.target.closest(".skip-link")) {
    event.preventDefault();
    focus("#content");
    return;
  }
  const currentMenu = event.target.closest(".menu");
  for (const menu of document.querySelectorAll(".menu[open]")) if (menu !== currentMenu) menu.open = false;
  const trigger = event.target.closest("[data-action]");
  if (trigger && !trigger.disabled) actions[trigger.dataset.action]?.(trigger.dataset.value, trigger);
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape" || overlay.open) return;
  if (state.navOpen) toggleNavigation(false);
  const menu = document.querySelector(".menu[open]");
  if (menu) {
    menu.open = false;
    menu.querySelector("summary").focus();
  }
});
overlay.addEventListener("cancel", (event) => {
  event.preventDefault();
  actions["close-overlay"]();
});
window.matchMedia("(max-width: 767px)").addEventListener("change", () => {
  if (state.navOpen) {
    state.navOpen = false;
    render();
  }
});
window.addEventListener("hashchange", () => onRoute());
onRoute(true);
