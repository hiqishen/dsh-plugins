import { createElement } from 'react';
import { ReferenceChip } from '@deepseek-ai/dsh-client-ui-primitives/client';
import { apply as mountInput, inject as inputServices } from './client.js';
import { findMention } from './protocol.js';
import { createReferenceLabels } from './reference-labels.js';
const webRefRule = {
    id: 'webref',
    // 同一位置也能匹配通用文件或会话规则时，优先采用 WebRef 的专用语法。
    order: 0,
    match(text, from) {
        const mention = findMention(text, from);
        if (mention === undefined)
            return undefined;
        const { start, end, ref, caption } = mention;
        return { id: 'webref', start, end, data: { ref, caption } };
    },
};
export const inject = [...inputServices, 'uiConversation', 'slots'];
/**
 * 挂载输入候选及已发送消息的展示逻辑。
 * 用户文本规则识别 WebRef 引用，消息插槽将对应节点渲染成文件样式的卡片。
 */
export function apply(ctx) {
    const labels = createReferenceLabels();
    mountInput(ctx, labels.remember);
    ctx.uiConversation.userText.register(webRefRule);
    ctx.slots.inject('conversation.user.text.node', function* () {
        yield ctx.slots.register({
            name: 'conversation.user.text.node', key: 'webref', priority: 100,
        }, function WebRefMessageChip({ node }) {
            // 当前客户端找不到真实标题时，沿用引用中已有的通用标签或旧消息中的标题。
            const label = labels.read(node.data.ref) ?? node.data.caption;
            return createElement(ReferenceChip, { appearance: 'file', label, title: label });
        });
    });
}
