/* 由 macOS 的 osascript 执行。用 AppKit 识别 Chrome 进程，再用 Apple Events 读取标签元数据。 */
ObjC.import('AppKit');
const BUNDLE = 'com.google.Chrome';
/** 用进程号和启动时间标记同一次 Chrome 启动。只在 AppKit 找到唯一进程时继续枚举。 */
function identity() {
  const matches = $.NSRunningApplication.runningApplicationsWithBundleIdentifier(BUNDLE);
  if (Number(matches.count) !== 1) return null;
  const p = matches.objectAtIndex(0);
  const pid = Number(p.processIdentifier);
  const launch = Number(p.launchDate.timeIntervalSince1970);
  if (!Number.isFinite(pid) || !Number.isFinite(launch)) throw new Error('Cannot identify Chrome process');
  return `${pid}:${launch}`;
}
/** 按窗口收集标签，只在 Chrome 最前面的窗口中标记选中的标签。 */
function snapshot(app, instance) {
  const tabs = [];
  const wins = app.windows();
  for (const w of wins) {
    const windowId = String(w.id());
    const activeIndex = Number(w.activeTabIndex());
    const front = Number(w.index()) === 1;
    const ts = w.tabs();
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i];
      // 将数组下标转换为 Chrome activeTabIndex 使用的从 1 开始的位置。
      const tabIndex = i + 1;
      tabs.push({windowId, nativeTabId:String(t.id()), tabIndex, title:String(t.title() || ''), url:String(t.url() || ''), active:front && activeIndex === tabIndex});
    }
  }
  // Chrome 可能在枚举过程中重启，交付快照前再次确认进程身份。
  if (identity() !== instance) throw new Error('Chrome restarted while listing tabs');
  return {instance,tabs};
}
function run(argv) {
  if (argv.length !== 1 || argv[0] !== 'list') throw new Error('Unsupported WebRef metadata command');
  const instance = identity();
  if (!instance) return JSON.stringify({instance:null,tabs:[]});
  const app = Application(BUNDLE);
  if (!app.running()) throw new Error('Chrome is no longer running');
  return JSON.stringify(snapshot(app,instance));
}
