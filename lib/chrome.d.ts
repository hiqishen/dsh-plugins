export type NativeTab = {
    windowId: string;
    nativeTabId: string;
    tabIndex: number;
    title: string;
    url: string;
    active: boolean;
};
export type NativeSnapshot = {
    instance: string | null;
    tabs: NativeTab[];
};
export interface TabBackend {
    list(signal?: AbortSignal): Promise<NativeSnapshot>;
}
/**
 * 校验 JXA 进程返回的 Chrome 实例和标签记录，再交给引用注册表。
 * 实例标记由进程号和启动时间组成，无实例时只接受空标签列表。
 */
export declare function parseSnapshot(raw: string): NativeSnapshot;
export declare const chromeBackend: TabBackend;
/** 搜索和候选列表共用 HTTP(S) 地址的来源和路径，省去凭据、查询参数和片段。 */
export declare function displayUrl(raw: string): string | null;
