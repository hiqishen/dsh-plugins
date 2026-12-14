interface RuntimeTabIdentity {
    readonly id: string;
    readonly providerTabId?: string;
}
interface BrowserRuntime<Tab extends {
    readonly id: string;
}> {
    listTabs(): Promise<readonly RuntimeTabIdentity[]>;
    /** 按连接内的标签 ID 返回句柄，后续页面操作由调用方决定。 */
    getTab(id: string): Promise<Tab>;
}
/**
 * 为一条浏览器运行时连接保存引用，选中标签时记录两个 ID，解析前再核对当前列表。
 * 连接重置时由调用方重新创建实例，旧引用随原连接失效。
 */
export declare function createWebRefHandoff<Tab extends {
    readonly id: string;
}>(runtime: BrowserRuntime<Tab>): {
    select(candidate: RuntimeTabIdentity): Promise<string>;
    resolve(reference: string): Promise<Tab>;
};
export {};
