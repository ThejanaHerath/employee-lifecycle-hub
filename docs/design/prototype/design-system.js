const PAGES = [
  { id: "dashboard", title: "Dashboard", label: "Dashboard", icon: "layout-dashboard", summary: "Track employee changes and delivery health." },
  { id: "events", title: "Live Event Stream", label: "Live Event Stream", icon: "activity", summary: "Inspect lifecycle events, delivery status and JSON." },
  { id: "timeline", title: "Employee Lifecycle Timeline", label: "Employee Timeline", icon: "users", summary: "Follow one employee from hire through exit." },
  { id: "rules", title: "Workflow & Rules Builder", label: "Workflow & Rules", icon: "workflow", summary: "Review access mappings and test rule matches." },
  { id: "integrations", title: "Services & Integrations", label: "Services & Integrations", icon: "plug", summary: "See the outbox and its configured connectors." },
  { id: "audit", title: "Audit Log & Notifications", label: "Audit & Notifications", icon: "shield-check", summary: "Review history, failures and alert settings." },
  { id: "cover", title: "Employee Lifecycle Hub", label: "Design review", icon: "book-open" },
  { id: "design-system", title: "Design System", label: "Design System", icon: "layers-3" },
];

const UI = (() => {
  const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
  const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => entities[character]);

  function attrs(values) {
    return Object.entries(values)
      .filter(([, value]) => value !== undefined && value !== null && value !== false)
      .map(([key, value]) => value === true ? ` ` + key : ` ${key}="${escape(value)}"`)
      .join("");
  }

  function icon(name, size = 20) {
    if (!ICONS[name]) throw new Error(`Unknown Lucide icon ${name}`);
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  }

  function button(label, options = {}) {
    const { kind = "secondary", icon: name, iconOnly, action, value, type = "button",
      className = "", attributes = {} } = options;
    return `<button${attrs({
      class: `ui-button ${kind} ${iconOnly ? "square" : ""} ${className}`.trim(),
      type, "data-layer": `Button / ${kind}`, "data-action": action, "data-value": value,
      "aria-label": iconOnly ? label : undefined, title: iconOnly ? label : undefined, ...attributes,
    })}>${name ? icon(name, 17) : ""}${iconOnly ? "" : escape(label)}</button>`;
  }

  function link(label, href, name = "arrow-right", kind = "inline-link") {
    return `<a class="${kind}" href="${escape(href)}">${escape(label)}${name ? icon(name, 16) : ""}</a>`;
  }

  function field(label, control, hiddenLabel) {
    return `<label class="field" data-layer="Field / ${escape(label)}">
      <span class="field-label${hiddenLabel ? " sr-only" : ""}">${escape(label)}</span>${control}
    </label>`;
  }

  function input(label, options = {}) {
    const { icon: name, hiddenLabel, ...parameters } = options;
    return field(label,
      `<span class="field-control"><input${attrs({ "aria-label": label, ...parameters })}>${name ? icon(name, 17) : ""}</span>`,
      hiddenLabel);
  }

  function select(label, choices, current, attributes = {}, hiddenLabel = false) {
    const options = choices.map(([value, text]) =>
      `<option${attrs({ value, selected: value === current })}>${escape(text)}</option>`).join("");
    return field(label, `<span class="field-control select"><select${attrs({ "aria-label": label, ...attributes })}>${options}</select>${icon("chevron-down", 16)}</span>`, hiddenLabel);
  }

  function checkbox(label, name, checked) {
    return `<label class="check"><input type="checkbox"${attrs({ name, checked })}>${escape(label)}</label>`;
  }

  function badge(label, tone = "neutral", dot = true) {
    return `<span class="badge ${tone}" data-layer="Badge / ${tone}">${dot ? '<span class="badge-dot" aria-hidden="true"></span>' : ""}${escape(label)}</span>`;
  }

  const statusVariants = {
    DELIVERED: ["Delivered", "success"], SUCCEEDED: ["Succeeded", "success"],
    ENABLED: ["Enabled", "success"], ACTIVE: ["Active", "success"],
    COMPLETE: ["Complete", "success"], HEALTHY: ["Operational", "success"],
    FAILED: ["Failed", "error"], NEEDS_ATTENTION: ["Needs attention", "warning"],
    PENDING: ["Pending", "warning"], PENDING_INVITE: ["Pending invite", "warning"],
    RETRY_SCHEDULED: ["Retry scheduled", "warning"], PAUSED: ["Paused", "warning"],
    PROCESSING: ["Processing", "info"], IN_PROGRESS: ["In progress", "info"],
    ON_LEAVE: ["On leave", "info"], RETRY_REQUESTED: ["Retry queued", "info"],
    NO_DELIVERIES: ["No deliveries", "neutral"], SUPERSEDED: ["Superseded", "neutral"],
    DISABLED: ["Disabled", "neutral"], EXITED: ["Exited", "neutral"], REVOKED: ["Revoked", "neutral"],
    DUPLICATE_IGNORED: ["Duplicate ignored", "neutral"], NOT_OBSERVED: ["No grant observed", "neutral"],
  };
  const statusLabel = (value) => statusVariants[value]?.[0] ?? value;
  const status = (value) => badge(statusLabel(value), statusVariants[value]?.[1] ?? "neutral");

  function tile(name, tone = "") {
    return `<span class="icon-tile ${tone}">${icon(name)}</span>`;
  }

  function avatar(initials, large = false) {
    return `<span class="avatar${large ? " large" : ""}" aria-hidden="true">${escape(initials)}</span>`;
  }

  function card(label, content, className = "") {
    return `<section class="card ${className}" data-layer="Card / ${escape(label)}">${content}</section>`;
  }

  function heading(title, subtitle, actions = "") {
    return `<header class="page-heading" data-layer="Page / Heading"><div><h1>${escape(title)}</h1><p>${escape(subtitle)}</p></div>
      ${actions ? `<div class="row wrap">${actions}</div>` : ""}</header>`;
  }

  function cardHead(title, subtitle, actions = "") {
    return `<header class="card-head split wrap"><div class="stack"><h2>${escape(title)}</h2>
      ${subtitle ? `<p class="muted">${escape(subtitle)}</p>` : ""}</div>${actions}</header>`;
  }

  function table(label, columns, rows) {
    const header = columns.map(({ name }) => `<th role="columnheader" scope="col">${escape(name)}</th>`).join("");
    const body = rows.map((row) => `<tr role="row">${row.map((cell, index) => {
      const column = columns[index];
      return `<td role="cell" class="${column.className ?? ""}">${index && column.name
        ? `<span class="cell-label" aria-hidden="true">${escape(column.name)}</span>` : ""}${cell}</td>`;
    }).join("")}</tr>`).join("");
    return `<div class="table-wrap" data-layer="Table / ${escape(label)}"><table class="data-table" role="table" aria-label="${escape(label)}">
      <thead role="rowgroup"><tr role="row">${header}</tr></thead><tbody role="rowgroup">${body}</tbody>
    </table></div>`;
  }

  function tabs(label, choices, current) {
    return `<nav class="tabs" aria-label="${escape(label)}" data-layer="Tabs / ${escape(label)}">${choices.map(
      ([key, text, href]) => `<a class="tab" href="${escape(href)}"${attrs({ "aria-current": key === current ? "page" : undefined })}>${escape(text)}</a>`,
    ).join("")}</nav>`;
  }

  function notice(message, tone = "info") {
    return `<div class="notice ${tone}">${icon(tone === "success" ? "circle-check" : "circle-alert", 18)}<p>${escape(message)}</p></div>`;
  }

  function state(kind, title, description, actionLabel = "", action = "recover") {
    if (kind === "loading") {
      return `<section class="card skeleton-card" aria-busy="true" data-layer="State / Loading">
        <span class="sr-only" role="status">${escape(title)}</span>
        ${'<div class="skeleton" aria-hidden="true"></div>'.repeat(5)}</section>`;
    }
    return `<section class="card state-card"${kind === "error" ? ' role="alert"' : ""} data-layer="State / ${kind}">
      ${tile(kind === "error" ? "circle-alert" : "inbox", kind === "error" ? "red" : "neutral")}
      <h2>${escape(title)}</h2><p class="muted">${escape(description)}</p>
      ${actionLabel ? button(actionLabel, { action, kind: "primary" }) : ""}</section>`;
  }

  return {
    attrs, escape, icon, button, link, input, select, checkbox, badge, statusLabel, status, tile,
    avatar, card, heading, cardHead, table, tabs, notice, state,
  };
})();

function renderCover() {
  return `<section class="cover-hero card" data-layer="Cover / Introduction">
    <div class="stack gap-24">
      ${UI.tile("workflow")}
      <div class="stack gap-16">
        <h1>Employee Lifecycle Hub</h1>
        <p>Review how an HR record becomes an event, how connected tools react, and what the team can do when a delivery fails.</p>
      </div>
      <div class="row wrap gap-16">${UI.link("Open dashboard", "#dashboard", "arrow-right", "ui-button primary")}
        ${UI.link("Design system", "#design-system", "layers-3", "ui-button secondary")}</div>
    </div>
    <div class="cover-flow stack gap-16" aria-label="Employee change through connector delivery">
      ${[["users", "HR employee record"], ["database", "Lifecycle outbox"], ["plug", "Connector deliveries"]].map(
        ([name, text]) => `<div class="row gap-16">${UI.tile(name)}<span class="strong">${text}</span></div>`,
      ).join("")}
    </div>
  </section>
  <section class="stack gap-16 cover-pages" aria-labelledby="review-pages">
    <div class="stack"><h2 id="review-pages">Workspace screens</h2><p class="muted">Use the state switcher and role menu in the top bar to explore the sample data.</p></div>
    <div class="grid">${PAGES.slice(0, 6).map(({ id, title, summary, icon }) => `
      <a href="#${id}" class="card card-pad cover-page span-4"><span class="split">${UI.tile(icon)}${UI.icon("arrow-up-right", 17)}</span>
        <span class="stack"><strong>${UI.escape(title)}</strong><span class="muted">${UI.escape(summary)}</span></span></a>`).join("")}</div>
  </section>`;
}

function renderDesignSystem() {
  const colors = [
    ["Primary", "--primary-700", "#0B6255"], ["Primary light", "--primary-50", "#E4F2EC"],
    ["Neutral 25", "--neutral-25", "#F5F8F7"], ["Neutral 100", "--neutral-100", "#E0E9E5"],
    ["Neutral 500", "--neutral-500", "#566A63"], ["Neutral 700", "--neutral-700", "#344B44"],
    ["Neutral 900", "--neutral-900", "#162822"], ["Focus", "--focus", "#086CCA"],
  ];
  const scales = [12, 14, 16, 18, 20, 24, 32, 40, 48];
  return `${UI.heading("Design System", "Tokens and reusable controls for the lifecycle workspace.")}
    <div class="grid">
      ${UI.card("Colors", `<h2>Color</h2><div class="swatches">${colors.map(([label, token, value]) =>
        `<div class="stack"><div class="swatch" style="--sample:var(${token})"></div><span class="strong">${label}</span><code>${value}</code></div>`,
      ).join("")}</div><div class="row wrap gap-16">${["SUCCEEDED", "RETRY_SCHEDULED", "FAILED", "PROCESSING"].map(UI.status).join("")}</div>`, "card-pad stack gap-16 span-8")}
      ${UI.card("Spacing", `<h2>Spacing &amp; grid</h2><p class="muted">8 px base grid with a 4 px control inset.</p>
        <div class="stack">${[8, 16, 24, 32, 40, 48, 56, 64].map((size) => `<div class="row gap-16">
          <code class="measure">${size} px</code><span class="measure-bar" style="--sample:${size}px"></span></div>`).join("")}</div>
        <p class="muted">12 columns desktop · 8 tablet · 4 mobile</p>`, "card-pad stack gap-16 span-4")}
      ${UI.card("Typography", `<h2>Typography</h2><p class="muted">Inter variable · 400 body · 650 labels · 700 headings</p>
        <div class="type-grid">${scales.map((size) => `<div class="row gap-16"><code class="measure">${size} px</code>
          <span style="font-size:var(--text-${size})">Lifecycle Hub</span></div>`).join("")}</div>`, "card-pad stack gap-16 span-6")}
      ${UI.card("Controls", `<h2>Controls &amp; feedback</h2><div class="row wrap">
        ${UI.button("Primary", { kind: "primary" })}${UI.button("Secondary", { className: "focus-sample" })}
        ${UI.button("Ghost", { kind: "ghost" })}${UI.button("Danger", { kind: "danger" })}${UI.button("Disabled", { attributes: { disabled: true } })}</div>
        ${UI.input("Search input", { type: "search", placeholder: "Search events", icon: "search" })}
        ${UI.select("Dropdown", [["all", "All statuses"], ["failed", "Failed"]], "all")}
        ${UI.tabs("Example tabs", [["system", "Active tab", "#design-system"], ["cover", "Default tab", "#cover"]], "system")}
        <div class="row wrap">${UI.button("Open modal", { action: "sample-modal" })}${UI.button("Show toast", { action: "sample-toast" })}</div>
        <p class="muted">Cards use 16 px corners. Controls use 8 px corners. Badges use pill corners.</p>`, "card-pad stack gap-16 span-6")}
      ${UI.card("Example table", `${UI.cardHead("Table / Delivery rows", "Status is always written out.")}${UI.table(
        "Example table", [{ name: "Event" }, { name: "Connector" }, { name: "Delivery" }],
        [[`<code>employee.hired</code>`, "Mock Workspace", UI.status("SUCCEEDED")],
          [`<code>employee.exited</code>`, "GitHub Organization", UI.status("FAILED")]],
      )}`, "span-12")}
      <div class="span-12">${UI.state("empty", "No matching deliveries", "Try a different event type or clear the connector filter.")}</div>
    </div>`;
}
