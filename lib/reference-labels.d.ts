/**
 * 按引用在当前客户端保留真实标题，供已发送的引用卡片查找。
 * 优先写入本地存储以便重新打开后读取，写入失败时保存在当前实例的内存中。
 */
export declare function createReferenceLabels(getStorage?: () => Pick<Storage, 'getItem' | 'setItem'>): {
    remember(ref: string, label: string): void;
    read(ref: string): string | undefined;
};
