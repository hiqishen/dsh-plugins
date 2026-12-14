export declare const name = "@hiqishen/dsh-webref";
export declare const inject: string[];
type Message = {
    id: string;
    source?: {
        kind: string;
    };
    content: {
        type: string;
        text?: string;
    }[];
};
type Decision = {
    kind: string;
    messages: Message[];
};
type Agent = {
    session: {
        id: string;
    };
};
type HostContext = {
    provide: (name: string, value: unknown) => unknown;
    typert: {
        register: (v: unknown) => unknown;
    };
    tools: {
        register: (v: unknown) => unknown;
    };
    effect: (f: () => () => void) => unknown;
    on: (event: string, handler: (input: {
        agent: Agent;
        messages?: Message[];
        signal?: AbortSignal;
    }, next: () => Promise<Decision>) => Promise<Decision>, options: {
        prepend: boolean;
    }) => unknown;
};
/**
 * 按消息 ID 将下游接受的用户消息与原始消息配对，再从原始文本提取授权所需的引用。
 * 授权以用户原文为准，避免把下游补入的上下文当成用户的选择。
 */
export declare function userRefs(messages: Message[], accepted: Message[]): string[];
/**
 * 标签列表服务、模型解析工具和消息钩子共用同一份注册表。
 * 列表用于界面选取标签，消息通过钩子后，当前会话才获得解析对应引用的权限。
 */
export declare function apply(ctx: HostContext): void;
export {};
