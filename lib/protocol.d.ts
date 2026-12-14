export declare const PACKAGE = "@hiqishen/dsh-webref";
export declare const NAMESPACE = "webref";
export declare const SOURCE = "webref";
export declare const isRef: (v: unknown) => v is string;
export declare const cleanTitle: (v: string) => string;
export declare function mention(ref: string, title: string): string;
/** 从用户消息中提取完整序列化引用并去重，供宿主记录会话授权。 */
export declare function refsInUserText(text: string): string[];
/** 从给定偏移向后查找下一处引用，返回原文范围及显示标签，供消息解析保留相邻文本。 */
export declare function findMention(text: string, from: number): {
    start: number;
    end: number;
    ref: string;
    caption: string;
} | undefined;
export type TabCandidate = {
    ref: string;
    title: string;
    displayUrl: string;
    active: boolean;
    windowId: string;
    nativeTabId: string;
};
export type TabList = {
    tabs: TabCandidate[];
    error?: string;
};
export declare function listRequest(v: unknown): {
    query?: string;
};
/** 先校验返回列表的结构和数量，再逐条校验标签字段。 */
export declare function parseList(v: unknown): TabList;
export declare const descriptors: {
    id: string;
    service: string;
    namespace: string;
    method: string;
    invocation: {
        kind: string;
    };
    parameters: {
        name: string;
        wire: string;
        source: string;
        acceptsUndefined: boolean;
        codec: {
            mode: string;
            typeSymbol: string;
            create: () => {
                parse: (v: unknown) => unknown;
            };
        };
    }[];
    cancellation: {
        parameter: string;
    };
    result: {
        mode: string;
        typeSymbol: string;
        create: () => {
            parse: (v: unknown) => unknown;
        };
    };
}[];
export declare const remoteContribution: {
    package: string;
    descriptors: {
        id: string;
        service: string;
        namespace: string;
        method: string;
        invocation: {
            kind: string;
        };
        parameters: {
            name: string;
            wire: string;
            source: string;
            acceptsUndefined: boolean;
            codec: {
                mode: string;
                typeSymbol: string;
                create: () => {
                    parse: (v: unknown) => unknown;
                };
            };
        }[];
        cancellation: {
            parameter: string;
        };
        result: {
            mode: string;
            typeSymbol: string;
            create: () => {
                parse: (v: unknown) => unknown;
            };
        };
    }[];
};
export declare const hostContribution: {
    package: string;
    face: string;
    schemas: never[];
    invocations: {
        id: string;
        service: string;
        namespace: string;
        method: string;
        invocation: {
            kind: string;
        };
        parameters: {
            name: string;
            wire: string;
            source: string;
            acceptsUndefined: boolean;
            codec: {
                mode: string;
                typeSymbol: string;
                create: () => {
                    parse: (v: unknown) => unknown;
                };
            };
        }[];
        cancellation: {
            parameter: string;
        };
        result: {
            mode: string;
            typeSymbol: string;
            create: () => {
                parse: (v: unknown) => unknown;
            };
        };
    }[];
    model: {
        services: never[];
        events: never[];
        objects: never[];
    };
};
