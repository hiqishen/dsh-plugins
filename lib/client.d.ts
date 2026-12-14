export declare const inject: string[];
type Client = {
    remote: {
        $mount: (v: unknown) => unknown;
    };
    get: (name: string) => unknown;
    effect: (f: () => unknown) => unknown;
    inputTriggers: {
        registerSource: (v: unknown) => unknown;
    };
};
/**
 * 挂载 WebRef 远程服务描述并注册 DSH 的 `@` 候选来源。
 * 输入时向宿主查询 Chrome 标签页，选中后交给 DSH 插入引用卡片。
 */
export declare function apply(ctx: Client, rememberLabel: (ref: string, label: string) => void): void;
export {};
