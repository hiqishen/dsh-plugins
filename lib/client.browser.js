window.__ModuleLoader__.load({
  id: '@hiqishen/dsh-webref',
  factory: (require) => {
    const module = { exports: {} };
    const exports = module.exports;
var __defProp = Object.defineProperty;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __moduleCache = /* @__PURE__ */ new WeakMap;
var __toCommonJS = (from) => {
  var entry = __moduleCache.get(from), desc;
  if (entry)
    return entry;
  entry = __defProp({}, "__esModule", { value: true });
  if (from && typeof from === "object" || typeof from === "function")
    __getOwnPropNames(from).map((key) => !__hasOwnProp.call(entry, key) && __defProp(entry, key, {
      get: () => from[key],
      enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
    }));
  __moduleCache.set(from, entry);
  return entry;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, {
      get: all[name],
      enumerable: true,
      configurable: true,
      set: (newValue) => all[name] = () => newValue
    });
};

// src/client-browser.ts
var exports_client_browser = {};
__export(exports_client_browser, {
  inject: () => inject2,
  apply: () => apply2
});
module.exports = __toCommonJS(exports_client_browser);
var import_react = require("react");
var import_client = require("@deepseek-ai/dsh-client-ui-primitives/client");

// src/protocol.ts
var PACKAGE = "@hiqishen/dsh-webref";
var NAMESPACE = "webref";
var SOURCE = "webref";
var uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
var refPattern = new RegExp(`^dsh-webref://${uuid}$`);
var mentionPattern = `@\\[([^\\]\\r\\n]{1,128})\\]\\((dsh-webref://${uuid})\\)`;
var isRef = (v) => typeof v === "string" && refPattern.test(v);
var cleanTitle = (v) => v.replace(/[\[\]\\\r\n\x00-\x1f\x7f]/g, " ").slice(0, 128) || "Chrome tab";
function mention(ref, title) {
  if (!isRef(ref))
    throw new Error("Invalid web reference");
  return `@[${cleanTitle(title)}](${ref})`;
}
function findMention(text, from) {
  const matcher = new RegExp(mentionPattern, "g");
  matcher.lastIndex = from;
  const match = matcher.exec(text);
  if (match === null)
    return;
  return { start: match.index, end: matcher.lastIndex, ref: match[2], caption: match[1] };
}
function record(v) {
  if (!v || typeof v !== "object" || Array.isArray(v))
    throw new TypeError("Expected object");
  return v;
}
function listRequest(v) {
  if (v === undefined)
    return {};
  const o = record(v);
  if (Object.keys(o).some((k) => k !== "query") || o.query !== undefined && (typeof o.query !== "string" || o.query.length > 256))
    throw new TypeError("Invalid query");
  return o.query === undefined ? {} : { query: o.query };
}
function parseList(v) {
  const o = record(v);
  if (Object.keys(o).some((k) => !["tabs", "error"].includes(k)) || !Array.isArray(o.tabs) || o.tabs.length > 100 || o.error !== undefined && typeof o.error !== "string")
    throw new TypeError("Invalid tab list");
  for (const t of o.tabs) {
    const x = record(t);
    if (Object.keys(x).some((k) => !["ref", "title", "displayUrl", "active", "windowId", "nativeTabId"].includes(k)) || !isRef(x.ref) || typeof x.title !== "string" || typeof x.displayUrl !== "string" || typeof x.active !== "boolean" || typeof x.windowId !== "string" || typeof x.nativeTabId !== "string")
      throw new TypeError("Invalid tab candidate");
  }
  return o;
}
function codec(name, parse) {
  return { mode: "strict", typeSymbol: `${PACKAGE}#${name}`, create: () => ({ parse }) };
}
var descriptors = [{
  id: `${PACKAGE}#${NAMESPACE}/list`,
  service: NAMESPACE,
  namespace: NAMESPACE,
  method: "list",
  invocation: { kind: "direct" },
  parameters: [{ name: "request", wire: "request", source: "json", acceptsUndefined: true, codec: codec("list:request", listRequest) }],
  cancellation: { parameter: "signal" },
  result: codec("list:result", parseList)
}];
var remoteContribution = { package: PACKAGE, descriptors };

// src/client.ts
var inject = ["inputTriggers", "remote"];
function apply(ctx, rememberLabel) {
  ctx.effect(() => ctx.remote.$mount(remoteContribution));
  ctx.effect(() => ctx.inputTriggers.registerSource({
    trigger: "@",
    name: SOURCE,
    showGroupTitle: false,
    lexicon: () => [],
    async candidates(_session, request) {
      if (request.quoted || request.drilled || request.signal?.aborted)
        return [];
      const service = ctx.get("remote.webref");
      if (!service)
        return [];
      const raw = (request.query ?? "").trim().slice(0, 256);
      const query = /^(webref|chrome|网页|浏览器)$/i.test(raw) ? "" : raw.replace(/^webref\s+/i, "");
      try {
        const result = await service.list({ query }, request.signal);
        if (request.signal?.aborted || !result.ok)
          return [];
        return result.value.tabs.map((t) => ({ name: t.title, description: `${t.active ? "当前标签 · " : ""}${t.displayUrl} · 窗口 ${t.windowId} / 标签 ${t.nativeTabId}`, section: "Chrome 网页 (WebRef)", value: JSON.stringify({ ref: t.ref, label: t.title }) }));
      } catch {
        return [];
      }
    },
    onPick({ candidate }) {
      const v = JSON.parse(candidate.value);
      if (!isRef(v.ref) || typeof v.label !== "string")
        return { text: "" };
      rememberLabel(v.ref, v.label);
      const ref = mention(v.ref, "Chrome tab");
      return { insert: { source: SOURCE, ref, label: v.label, appearance: "file", clipboardText: ref } };
    },
    codec: { clipboardText: (ref) => ref, serialize: async (ref) => ref }
  }));
}

// src/reference-labels.ts
var keyPrefix = "dsh-webref.label.v1.";
function createReferenceLabels(getStorage = () => globalThis.localStorage) {
  const transient = new Map;
  return {
    remember(ref, label) {
      try {
        getStorage().setItem(keyPrefix + ref, label);
      } catch {
        transient.set(ref, label);
      }
    },
    read(ref) {
      const local = transient.get(ref);
      if (local !== undefined)
        return local;
      try {
        return getStorage().getItem(keyPrefix + ref) ?? undefined;
      } catch {
        return;
      }
    }
  };
}

// src/client-browser.ts
var webRefRule = {
  id: "webref",
  order: 0,
  match(text, from) {
    const mention2 = findMention(text, from);
    if (mention2 === undefined)
      return;
    const { start, end, ref, caption } = mention2;
    return { id: "webref", start, end, data: { ref, caption } };
  }
};
var inject2 = [...inject, "uiConversation", "slots"];
function apply2(ctx) {
  const labels = createReferenceLabels();
  apply(ctx, labels.remember);
  ctx.uiConversation.userText.register(webRefRule);
  ctx.slots.inject("conversation.user.text.node", function* () {
    yield ctx.slots.register({
      name: "conversation.user.text.node",
      key: "webref",
      priority: 100
    }, function WebRefMessageChip({ node }) {
      const label = labels.read(node.data.ref) ?? node.data.caption;
      return import_react.createElement(import_client.ReferenceChip, { appearance: "file", label, title: label });
    });
  });
}

    return module.exports;
  },
});
