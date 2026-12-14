import { type TabBackend } from './chrome.js';
import { type TabCandidate } from './protocol.js';
export interface ResolvedWebRef {
    ref: string;
    windowId: string;
    nativeTabId: string;
    browser: 'chrome';
    identitySource: 'macos-apple-events';
    browserInstanceId: string;
    tabIndex: number;
    activeInFrontChromeWindow: boolean;
}
/**
 * 分别维护标签引用和各会话的解析授权。引用以 Chrome 实例、窗口和标签 ID 为身份。
 * Chrome 重启或标签移到另一窗口后，旧引用随原身份失效。
 */
export declare class Registry {
    #private;
    readonly backend: TabBackend;
    constructor(backend: TabBackend);
    list(query?: string, signal?: AbortSignal): Promise<TabCandidate[]>;
    grant(session: string, refs: readonly string[]): void;
    resolve(session: string, ref: string, signal?: AbortSignal): Promise<ResolvedWebRef>;
    clear(): void;
}
