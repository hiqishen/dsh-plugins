const keyPrefix = 'dsh-webref.label.v1.'

/** Store display labels per reference in the current client, independently of message text. */
export function createReferenceLabels(
  getStorage: () => Pick<Storage, 'getItem' | 'setItem'> = () => globalThis.localStorage,
) {
  const transient = new Map<string, string>()

  return {
    remember(ref: string, label: string) {
      try {
        // Individual keys allow concurrent windows to save different references without overwriting each other.
        getStorage().setItem(keyPrefix + ref, label)
      } catch {
        // Disabled or full storage can still display new references in this client instance.
        transient.set(ref, label)
      }
    },
    read(ref: string): string | undefined {
      const local = transient.get(ref)
      if (local !== undefined) return local
      try {
        return getStorage().getItem(keyPrefix + ref) ?? undefined
      } catch {
        return undefined
      }
    },
  }
}
