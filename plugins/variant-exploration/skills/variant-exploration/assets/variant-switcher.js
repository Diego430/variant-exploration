// variant-exploration: temporary exploration code, do not ship.
// Framework-agnostic switcher panel. Copy it unchanged; write only the glue at the render site.
//
//   import { mountSwitcher } from "./variant-switcher.js";
//   const unmount = mountSwitcher(options, (id) => { /* render the option with this id */ });
//
// options: [{ id: "current", tag: "Reference", name: "Current", idea: "Existing design" },
//           { id: "b", tag: "Different", source: "impeccable", name: "Cards instead of table", idea: "..." }]
// Extra fields, such as render functions, are ignored. Call mountSwitcher after mount, in development only.

const PARAM = "variant";
const STORE = "variant-exploration:active";
const COLLAPSED = "variant-exploration:collapsed";

const CSS = `
:host { all: initial; position: fixed; right: 12px; bottom: 12px; z-index: 2147483647;
  font: 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif; color: #111; }
.panel { background: #fff; border: 1px solid #c8c8c8; border-radius: 8px; box-shadow: 0 4px 16px rgb(0 0 0 / .18);
  width: min(360px, calc(100vw - 24px)); max-height: calc(100vh - 24px); overflow: auto; padding: 8px; box-sizing: border-box; }
.head { display: flex; align-items: center; gap: 8px; }
.title { font-weight: 600; flex: 1; display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; }
.title .name { flex-basis: auto; }
button { font: inherit; color: inherit; cursor: pointer; }
button:focus-visible { outline: 2px solid #1a5fd0; outline-offset: 2px; }
.toggle { border: 1px solid #c8c8c8; background: #f4f4f4; border-radius: 6px; padding: 2px 8px; }
.list { display: grid; gap: 4px; margin: 8px 0; }
.opt { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px; text-align: left; border: 1px solid #d6d6d6;
  background: #fff; border-radius: 6px; padding: 6px 8px; }
.opt[aria-pressed="true"] { border-color: #1a5fd0; background: #e8f0fd; }
.letter { font-weight: 700; min-width: 1.2em; }
.chip { font-size: 11px; border-radius: 4px; padding: 0 5px; background: #ececec; }
.src { background: #f3e8fd; }
.name { flex: 1 1 100%; overflow-wrap: anywhere; }
.idea { border-top: 1px solid #e2e2e2; padding-top: 6px; }
.idea b { display: block; }
`;

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter(Boolean));
  return node;
}

function label(option) {
  return [
    option.id !== "current" && el("span", { className: "letter", textContent: option.id.toUpperCase() }),
    el("span", { className: "chip", textContent: option.tag }),
    option.source && el("span", { className: "chip src", textContent: `via ${option.source}` }),
    el("span", { className: "name", textContent: option.name }),
  ];
}

function readSession(key) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function writeSession(key, value) {
  try { sessionStorage.setItem(key, value); } catch { /* storage blocked: URL still works */ }
}

function syncUrl(id) {
  const url = new URL(location.href);
  if (url.searchParams.get(PARAM) === id) return;
  url.searchParams.set(PARAM, id);
  history.replaceState(history.state, "", url);
}

export function mountSwitcher(options, onChange) {
  const ids = options.map((o) => o.id);
  const pick = (id) => (ids.includes(id) ? id : null);
  // URL first so links work; session storage restores the choice after in-app navigation drops the parameter.
  const store = `${STORE}:${ids.join()}`; // per exploration, so another exploration starts on Current
  let active = pick(new URL(location.href).searchParams.get(PARAM)) ?? pick(readSession(store)) ?? ids[0];
  let collapsed = readSession(COLLAPSED) === "1";

  const host = el("div", { className: "variant-exploration-switcher" });
  const root = host.attachShadow({ mode: "open" });
  root.append(el("style", { textContent: CSS }));
  const panel = el("div", { className: "panel" });
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", "Variant switcher");
  root.append(panel);

  function render() {
    const current = options.find((o) => o.id === active);
    const toggle = el("button", { className: "toggle", type: "button", textContent: collapsed ? "Show" : "Hide" });
    toggle.setAttribute("aria-expanded", String(!collapsed));
    toggle.onclick = () => { collapsed = !collapsed; writeSession(COLLAPSED, collapsed ? "1" : "0"); render(); };
    const head = el("div", { className: "head" }, el("span", { className: "title" }, ...label(current)), toggle);
    panel.replaceChildren(head);
    if (collapsed) return;

    const list = el("div", { className: "list" });
    for (const option of options) {
      const button = el("button", { className: "opt", type: "button" }, ...label(option));
      button.setAttribute("aria-pressed", String(option.id === active));
      button.onclick = () => select(option.id);
      list.append(button);
    }
    panel.append(list, el("div", { className: "idea" }, el("b", { textContent: current.name }), current.idea || ""));
  }

  function select(id) {
    active = id;
    writeSession(store, id);
    syncUrl(id);
    render();
    onChange(id);
  }

  document.body.append(host);
  select(active);
  return () => host.remove();
}
