/**
 * 为一条浏览器运行时连接保存引用，选中标签时记录两个 ID，解析前再核对当前列表。
 * 连接重置时由调用方重新创建实例，旧引用随原连接失效。
 */
export function createWebRefHandoff(runtime) {
    const references = new Map();
    /**
     * 底层标签 ID providerTabId 必须在列表中唯一，且仍对应原连接内的 id。
     * 出现重复记录或对应关系变化时，拒绝解析旧引用，避免绑定到其他标签。
     */
    async function isCurrent(id, providerTabId) {
        const rows = await runtime.listTabs();
        const matching = rows.filter(row => row.providerTabId === providerTabId);
        return matching.length === 1 && matching[0]?.id === id;
    }
    return {
        async select(candidate) {
            const { id, providerTabId } = candidate;
            if (!id || !providerTabId || !await isCurrent(id, providerTabId)) {
                throw new Error("Cannot select this tab by its runtime identity");
            }
            const reference = `dsh-webref://${crypto.randomUUID()}`;
            references.set(reference, { id, providerTabId });
            return reference;
        },
        async resolve(reference) {
            const selected = references.get(reference);
            if (!selected)
                throw new Error("Unknown tab reference for this runtime");
            if (!await isCurrent(selected.id, selected.providerTabId)) {
                references.delete(reference);
                throw new Error("The selected tab reference is stale");
            }
            // 标签仍可能在身份检查后、绑定前关闭，此时由运行时拒绝请求。
            const tab = await runtime.getTab(selected.id);
            if (tab.id !== selected.id)
                throw new Error("The runtime returned a different tab");
            return tab;
        },
    };
}
