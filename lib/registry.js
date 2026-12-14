import { createHmac, randomBytes, randomUUID } from 'node:crypto';
import { displayUrl } from './chrome.js';
import { isRef, cleanTitle } from './protocol.js';
/**
 * 分别维护标签引用和各会话的解析授权。引用以 Chrome 实例、窗口和标签 ID 为身份。
 * Chrome 重启或标签移到另一窗口后，旧引用随原身份失效。
 */
export class Registry {
    backend;
    #byRef = new Map();
    #byKey = new Map();
    #grants = new Map();
    #instanceKey = randomBytes(32);
    constructor(backend) {
        this.backend = backend;
    }
    #key(instance, t) { return `${instance}/${t.windowId}/${t.nativeTabId}`; }
    #forget(ref) {
        const item = this.#byRef.get(ref);
        if (item)
            this.#byKey.delete(`${item.instance}/${item.windowId}/${item.nativeTabId}`);
        this.#byRef.delete(ref);
        for (const grants of this.#grants.values())
            grants.delete(ref);
    }
    #reconcile(snap) {
        const live = new Set(snap.instance ? snap.tabs.filter(t => displayUrl(t.url) !== null).map(t => this.#key(snap.instance, t)) : []);
        for (const [key, ref] of this.#byKey)
            if (!live.has(key))
                this.#forget(ref);
    }
    #project(ref, t) {
        const url = displayUrl(t.url);
        if (!url)
            throw new Error('Not a supported HTTP(S) tab');
        return { ref, title: cleanTitle(t.title), displayUrl: url, active: t.active, windowId: t.windowId, nativeTabId: t.nativeTabId };
    }
    async list(query = '', signal) {
        const snap = await this.backend.list(signal);
        signal?.throwIfAborted();
        // 在搜索和截断候选列表前，先用完整快照清理失效引用。
        this.#reconcile(snap);
        if (!snap.instance)
            return [];
        const q = query.trim().toLowerCase();
        const matches = snap.tabs.filter(t => displayUrl(t.url) !== null).filter(t => !q || `${t.title} ${displayUrl(t.url)}`.toLowerCase().includes(q));
        matches.sort((a, b) => Number(b.active) - Number(a.active));
        return matches.slice(0, 100).map(t => {
            const key = this.#key(snap.instance, t);
            let ref = this.#byKey.get(key);
            if (!ref) {
                ref = `dsh-webref://${randomUUID()}`;
                this.#byKey.set(key, ref);
                this.#byRef.set(ref, { ref, instance: snap.instance, windowId: t.windowId, nativeTabId: t.nativeTabId });
            }
            return this.#project(ref, t);
        });
    }
    grant(session, refs) {
        if (!session)
            return;
        const set = this.#grants.get(session) ?? new Set();
        // Set 和 Map 按插入顺序遍历。重新插入后，超限时会先淘汰最久未刷新的记录。
        for (const ref of refs)
            if (isRef(ref) && this.#byRef.has(ref)) {
                set.delete(ref);
                set.add(ref);
            }
        while (set.size > 64)
            set.delete(set.values().next().value);
        if (set.size) {
            this.#grants.delete(session);
            this.#grants.set(session, set);
        }
        while (this.#grants.size > 200)
            this.#grants.delete(this.#grants.keys().next().value);
    }
    #authorized(session, ref) {
        if (!isRef(ref) || !this.#grants.get(session)?.has(ref))
            throw new Error('WEBREF_REFERENCE_UNAVAILABLE: This conversation has no active grant for the reference.');
        const item = this.#byRef.get(ref);
        if (!item)
            throw new Error('WEBREF_REFERENCE_STALE: The selected reference has expired.');
        return item;
    }
    #find(snap, item) {
        if (snap.instance === null)
            throw new Error('WEBREF_REFERENCE_STALE: No running Chrome instance was located.');
        if (snap.instance !== item.instance)
            throw new Error('WEBREF_REFERENCE_STALE: Chrome restarted after the reference was created.');
        const found = snap.tabs.filter(t => t.windowId === item.windowId && t.nativeTabId === item.nativeTabId);
        if (found.length === 0)
            throw new Error('WEBREF_REFERENCE_STALE: The selected tab is absent from its recorded window.');
        if (found.length > 1)
            throw new Error('WEBREF_METADATA_AMBIGUOUS: Multiple tabs matched the recorded scripting identity.');
        if (!displayUrl(found[0].url))
            throw new Error('WEBREF_UNSUPPORTED_TAB: The tab is outside the supported HTTP(S) scope.');
        return found[0];
    }
    async resolve(session, ref, signal) {
        const item = this.#authorized(session, ref);
        const snap = await this.backend.list(signal);
        signal?.throwIfAborted();
        const tab = this.#find(snap, item);
        this.#reconcile(snap);
        return {
            ref,
            windowId: tab.windowId,
            nativeTabId: tab.nativeTabId,
            browser: 'chrome',
            identitySource: 'macos-apple-events',
            // 用插件实例专属密钥生成可比较的启动标识，隐藏进程号和启动时间。
            browserInstanceId: createHmac('sha256', this.#instanceKey).update(item.instance).digest('hex').slice(0, 32),
            tabIndex: tab.tabIndex,
            activeInFrontChromeWindow: tab.active,
        };
    }
    clear() { this.#byRef.clear(); this.#byKey.clear(); this.#grants.clear(); }
}
