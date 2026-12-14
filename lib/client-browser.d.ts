import type { Context } from '@deepseek-ai/cordis';
import { apply as mountInput } from './client.js';
declare module '@deepseek-ai/dsh-client-ui-conversation/client' {
    interface UserTextDataMap {
        webref: {
            readonly ref: string;
            readonly caption: string;
        };
    }
}
export declare const inject: string[];
/**
 * 挂载输入候选及已发送消息的展示逻辑。
 * 用户文本规则识别 WebRef 引用，消息插槽将对应节点渲染成文件样式的卡片。
 */
export declare function apply(ctx: Context & Parameters<typeof mountInput>[0]): void;
