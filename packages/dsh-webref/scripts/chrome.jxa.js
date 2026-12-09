/* JavaScript for Automation (macOS osascript), not a Node script. No page JS. */
ObjC.import('AppKit');
const BUNDLE = 'com.google.Chrome';
function identity() {
  const matches = $.NSRunningApplication.runningApplicationsWithBundleIdentifier(BUNDLE);
  if (Number(matches.count) !== 1) return null;
  const p = matches.objectAtIndex(0);
  const pid = Number(p.processIdentifier);
  const launch = Number(p.launchDate.timeIntervalSince1970);
  if (!Number.isFinite(pid) || !Number.isFinite(launch)) throw new Error('Cannot identify Chrome process');
  return `${pid}:${launch}`;
}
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
      const tabIndex = i + 1;
      tabs.push({windowId, nativeTabId:String(t.id()), tabIndex, title:String(t.title() || ''), url:String(t.url() || ''), active:front && activeIndex === tabIndex});
    }
  }
  // Recheck the launch after enumeration in case Chrome restarted while the tabs were read.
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
