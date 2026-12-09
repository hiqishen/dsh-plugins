interface RuntimeTabIdentity {
  readonly id: string
  readonly providerTabId?: string
}

interface BrowserRuntime<Tab extends { readonly id: string }> {
  listTabs(): Promise<readonly RuntimeTabIdentity[]>
  /** 绑定当前连接内的标签 ID。实现只返回句柄，不能自动读取页面。 */
  getTab(id: string): Promise<Tab>
}

/** 每个浏览器运行时连接创建一份。连接重置时重新创建，旧引用随之失效。 */
export function createWebRefHandoff<Tab extends { readonly id: string }>(
  runtime: BrowserRuntime<Tab>,
) {
  const references = new Map<string, { id: string; providerTabId: string }>()

  async function isCurrent(id: string, providerTabId: string): Promise<boolean> {
    const rows = await runtime.listTabs()
    const matching = rows.filter(row => row.providerTabId === providerTabId)
    return matching.length === 1 && matching[0]?.id === id
  }

  return {
    async select(candidate: RuntimeTabIdentity): Promise<string> {
      // ID 来自原运行时的列表。没有精确引用时拒绝匹配，避免同 URL 标签串页。
      const { id, providerTabId } = candidate
      if (!id || !providerTabId || !await isCurrent(id, providerTabId)) {
        throw new Error("Cannot select this tab by its runtime identity")
      }

      const reference = `dsh-webref://${crypto.randomUUID()}`
      references.set(reference, { id, providerTabId })
      return reference
    },

    async resolve(reference: string): Promise<Tab> {
      const selected = references.get(reference)
      if (!selected) throw new Error("Unknown tab reference for this runtime")

      if (!await isCurrent(selected.id, selected.providerTabId)) {
        references.delete(reference)
        throw new Error("The selected tab reference is stale")
      }

      // 原连接使用同一条列表记录中的 ID 绑定。绑定期间关闭时，由运行时拒绝请求。
      const tab = await runtime.getTab(selected.id)
      if (tab.id !== selected.id) throw new Error("The runtime returned a different tab")
      return tab
    },
  }
}
