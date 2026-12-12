import { useEffect, useMemo, useState } from "react";
import { Monitor, Power, X } from "lucide-react";
import { get, post } from "@/lib/api";
import { viewerUrl } from "@/lib/novnc";
import { useUi } from "@/stores/ui";
import { toast } from "@/stores/toast";
import { cn } from "@/components/ui/cn";

interface BrowserInfo {
  running?: boolean;
  display?: string;
  capture_id?: string;
  current_url?: string;
  [k: string]: unknown;
}

interface StatusResp {
  docker?: {
    online?: boolean;
    sandbox_reachable?: boolean;
    sandbox?: { browser_sessions?: Record<string, BrowserInfo>; browser?: BrowserInfo };
  };
}

function collectSessions(st: StatusResp | null): Record<string, BrowserInfo> {
  const sb = st?.docker?.sandbox;
  if (!sb) return {};
  if (sb.browser_sessions && typeof sb.browser_sessions === "object") return sb.browser_sessions;
  if (sb.browser) return { default: sb.browser };
  return {};
}

export function StageDrawer() {
  const open = useUi((s) => s.stageOpen);
  const setOpen = useUi((s) => s.setStageOpen);
  const runId = useUi((s) => s.activeRunId);
  const filterRunAway = Boolean(runId);

  const [status, setStatus] = useState<StatusResp | null>(null);
  const [selected, setSelected] = useState("");
  const [starting, setStarting] = useState(false);
  const [sid, setSid] = useState("");

  const base = runId || "default";

  useEffect(() => {
    if (!open) return;
    let alive = true;
    const tick = () => {
      get<StatusResp>("/api/system/status")
        .then((d) => {
          if (alive) setStatus(d);
        })
        .catch(() => {
          if (alive) setStatus(null);
        });
    };
    tick();
    const t = window.setInterval(tick, 8000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, [open]);

  const sessions = useMemo(() => collectSessions(status), [status]);

  const runningList = useMemo(() => {
    const list: Array<{ key: string; label: string; info: BrowserInfo }> = [];
    Object.entries(sessions).forEach(([key, info]) => {
      if (!info?.running) return;
      const matchesBase = key === base || key.startsWith(`${base}__`);
      if (filterRunAway && !matchesBase) return;
      list.push({ key, label: key === base ? "default" : key.slice(base.length + 2), info });
    });
    list.sort((a, b) => (a.key === base ? -1 : b.key === base ? 1 : a.label.localeCompare(b.label)));
    return list;
  }, [sessions, base, filterRunAway]);

  const activeKey = selected && runningList.some((r) => r.key === selected) ? selected : runningList[0]?.key ?? "";
  const ready = Boolean(status?.docker?.online && status?.docker?.sandbox_reachable && activeKey);

  useEffect(() => {
    if (!open) {
      setSid("");
      return;
    }
    if (ready && activeKey && activeKey !== sid) setSid(activeKey);
    if (!ready && sid) setSid("");
  }, [open, ready, activeKey, sid]);

  if (!open) return null;

  const boot = async () => {
    setStarting(true);
    try {
      if (!status?.docker?.online) {
        const up = await post<{ exit_code?: number; stderr?: string }>("/api/system/docker/up");
        if (up?.exit_code && up.exit_code !== 0) throw new Error(up.stderr || "沙盒容器启动失败");
      }
      const target = base;
      const r = await post<BrowserInfo>("/api/browser/start", {
        session_id: target,
        use_slot_id: 0,
        use_proxy: true,
        block_heavy_media: false,
      });
      toast(`实时浏览器已开机${r?.display ? `（${r.display}）` : ""}`);
      const next = await get<StatusResp>("/api/system/status");
      setStatus(next);
      setSelected(target);
    } catch (err: any) {
      toast(err?.message ?? "启动浏览器失败", true);
    } finally {
      setStarting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-label="Camoufox 实时画面"
      className="fixed inset-y-0 right-0 z-40 flex flex-col border-l border-line-strong bg-panel shadow-[-24px_0_60px_-30px_rgba(0,0,0,.8)]"
      style={{ width: "min(760px,72vw)" }}
    >
      <div className="flex h-12 flex-none items-center gap-2 border-b border-line px-3">
        <Monitor size={14} strokeWidth={1.7} />
        <b className="text-[11.5px]">实时画面</b>
        <div className="ml-1 flex gap-0.5 overflow-auto">
          {runningList.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => setSelected(r.key)}
              title={String(r.info.current_url ?? "空闲")}
              aria-pressed={r.key === activeKey}
              className={cn(
                "h-6 whitespace-nowrap rounded-md px-2 font-mono text-[10px]",
                r.key === activeKey ? "bg-accent/13 text-tx" : "text-tx3 hover:text-tx2"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
        <span className="ml-auto rounded-md border border-line px-1.5 py-0.5 font-mono text-[10px] text-tx3">
          {sid ? `session ${sid.slice(-8)}` : "未连接"}
        </span>
        <button
          type="button"
          aria-label="关闭实时画面"
          title="关闭（Esc）"
          onClick={() => setOpen(false)}
          className="grid h-[26px] w-[26px] place-items-center rounded-md text-tx3 hover:bg-accent/10 hover:text-tx"
        >
          <X size={14} strokeWidth={1.8} />
        </button>
      </div>

      <div className="relative min-h-0 flex-1 bg-[#0a0b10]">
        {ready && sid ? (
          <iframe
            key={sid}
            title="Camoufox 实时画面"
            src={viewerUrl(sid)}
            className="h-full w-full border-0"
            allow="clipboard-read; clipboard-write"
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-[repeating-linear-gradient(45deg,#0c0d13_0_10px,#0e1017_10px_20px)]">
            <div className="flex w-[300px] flex-col items-center gap-2 rounded-xl border border-line-strong bg-elev p-4 text-center">
              <b className="text-[13px]">会话尚未启动</b>
              <p className="text-[10.5px] leading-relaxed text-tx3">
                点击启动后在此接管浏览器。画面支持鼠标与键盘，验证码可直接在画布上操作。
              </p>
              <button
                type="button"
                onClick={() => void boot()}
                disabled={starting}
                className="mt-1 inline-flex h-7 items-center gap-1.5 rounded-[7px] bg-amber px-3 text-[11.5px] font-semibold text-[#1c1305] disabled:opacity-60"
              >
                <Power size={13} strokeWidth={1.8} />
                {starting ? "正在启动…" : "启动浏览器"}
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex h-9 flex-none items-center gap-2 border-t border-line px-3 text-[10px] text-tx3">
        <span>browser_id · {activeKey || "default"}</span>
        <span>·</span>
        <span>{status?.docker?.sandbox_reachable ? "沙盒在线" : "沙盒未就绪"}</span>
        <span className="ml-auto font-mono">{runId || "无活动会话"}</span>
      </div>
    </div>
  );
}
