export function viewerUrl(sessionId: string, opts: { autoconnect?: boolean } = {}) {
  const qs = new URLSearchParams({ session_id: sessionId });
  if (opts.autoconnect) qs.set("autoconnect", "1");
  const demo = (window as any).__DEMO_VNC__;
  if (typeof demo === "string") return demo;
  return `/novnc/viewer.html?${qs.toString()}`;
}
