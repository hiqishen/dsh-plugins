import { createElement } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import type { UserTextNodeProps, UserTextRule } from '@deepseek-ai/dsh-client-ui-conversation/client'
import { ReferenceChip } from '@deepseek-ai/dsh-client-ui-primitives/client'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import { apply as mountInput, inject as inputServices } from './client.js'
import { findMention } from './protocol.js'
import { createReferenceLabels } from './reference-labels.js'

declare module '@deepseek-ai/dsh-client-ui-conversation/client' {
  interface UserTextDataMap {
    webref: { readonly ref: string; readonly caption: string }
  }
}

const webRefRule: UserTextRule<'webref'> = {
  id: 'webref',
  // The exact WebRef form wins over generic file or session rules at the same offset.
  order: 0,
  match(text, from) {
    const mention = findMention(text, from)
    if (mention === undefined) return undefined
    const { start, end, ref, caption } = mention
    return { id: 'webref', start, end, data: { ref, caption } }
  },
}

export const inject = [...inputServices, 'uiConversation', 'slots']

export function apply(ctx: Context & Parameters<typeof mountInput>[0]): void {
  const labels = createReferenceLabels()
  mountInput(ctx, labels.remember)
  ctx.uiConversation.userText.register(webRefRule)
  ctx.slots.inject('conversation.user.text.node', function* () {
    yield ctx.slots.register({
      name: 'conversation.user.text.node', key: 'webref', priority: 100,
    }, function WebRefMessageChip({ node }: UserTextNodeProps<'webref'>) {
      const label = labels.read(node.data.ref) ?? node.data.caption
      return createElement(ReferenceChip, { appearance: 'file', label, title: label })
    })
  })
}
