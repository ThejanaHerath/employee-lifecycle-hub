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
  return `<aside class="sidebar${state.navOpen ? " is-open" : ""}" id="workspace-sidebar" data-layer="Sidebar">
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
    <summary class="ui-button ghost profile-button" aria-label="Switch review role">${UI.avatar(profile.initials)}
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
    ${state.navOpen ? '<button class="nav-backdrop" aria-label="Close navigation" data-action="close-nav" tabindex="-1"></button>' : ""}
    <div class="workspace">${renderTopbar()}
      <main id="content" class="main" tabindex="-1" data-layer="${esc(page.title)} / Content">${renderers[page.id](state)}</main>
    </div>
  </div>`;
}

function onRoute() {
  const [id, query] = location.hash.slice(1).split("?");
  state.route = canVisit(id) ? id : "dashboard";
  state.navOpen = false;
  const params = new URLSearchParams(query);
  if (state.route === "timeline" && params.has("employee")) state.employee = params.get("employee");
  if (state.route === "rules" && params.has("rule")) state.ruleId = params.get("rule");
  if (state.route === "audit") state.auditView.tab = params.get("tab") || "history";
  render();
}
window.addEventListener("hashchange", onRoute);
onRoute();
