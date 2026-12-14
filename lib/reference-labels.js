const keyPrefix = 'dsh-webref.label.v1.';
/**
 * 按引用在当前客户端保留真实标题，供已发送的引用卡片查找。
 * 优先写入本地存储以便重新打开后读取，写入失败时保存在当前实例的内存中。
 */
export function createReferenceLabels(getStorage = () => globalThis.localStorage) {
    const transient = new Map();
    return {
        remember(ref, label) {
            try {
                // 每个引用使用独立的键，多个窗口保存不同引用时不会覆盖彼此的标题。
                getStorage().setItem(keyPrefix + ref, label);
            }
            catch {
                transient.set(ref, label);
            }
        },
        read(ref) {
            // 写入失败时本地存储可能仍留着旧标题，优先读取内存中的回退值。
            const local = transient.get(ref);
            if (local !== undefined)
                return local;
            try {
                return getStorage().getItem(keyPrefix + ref) ?? undefined;
            }
            catch {
                return undefined;
            }
        },
    };
}
