const app = document.querySelector("#app");

function render() {
  const id = location.hash.slice(1).split("?")[0] || "cover";
  const page = PAGES.find(entry => entry.id === id) ?? PAGES[6];
  const body = page.id === "cover" ? renderCover()
    : page.id === "design-system" ? renderDesignSystem() : UI.heading(page.title, page.summary);
  app.innerHTML = `<div class="app-shell"><aside class="sidebar" data-layer="Sidebar">
    <a class="brand" href="#cover"><span class="brand-mark">${UI.icon("workflow")}</span><span class="brand-label">Lifecycle Hub</span></a>
    <nav class="nav-list" aria-label="Workspace navigation">${PAGES.map(({ id, label, icon }) => `<a class="nav-item" href="#${id}"${id === page.id ? ' aria-current="page"' : ""}>
      ${UI.icon(icon, 18)}<span class="nav-label">${UI.escape(label)}</span></a>`).join("")}</nav></aside>
    <div><header class="topbar row" data-layer="Top Bar"><span class="strong">${UI.escape(page.title)}</span></header>
    <main id="content" class="main" tabindex="-1">${body}</main></div></div>`;
}
window.addEventListener("hashchange", render);
render();
