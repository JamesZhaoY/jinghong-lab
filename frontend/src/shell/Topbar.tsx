import { useEffect, useMemo, useState } from "react";
import { MonitorPlay, PanelRight, Square, Terminal, Columns2, Command, PanelLeftOpen } from "lucide-react";
import { useUi, MAX_PANES } from "@/stores/ui";
import { useRuns } from "@/stores/runs";
import { useRunSlice } from "@/stores/events";
import { post } from "@/lib/api";
import { fmtDuration } from "@/lib/format";
import { toast } from "@/stores/toast";
import { Pill } from "@/components/ui/primitives";
import { useConfirm } from "@/components/ui/Dialog";

const VIEW_LABEL: Record<string, string> = {
  home: "首页",
  chat: "工作台",
  space: "工作空间",
  vault: "保险库",
  docs: "文档管理",
  review: "待审核",
  mail: "邮箱管理",
  settings: "系统设置",
};

const BROWSER_TOOLS = new Set([
  "browser_open_session",
  "browser_goto",
  "browser_snapshot",
  "browser_click",
  "browser_type",
  "browser_press_key",
  "browser_scroll",
  "browser_wait_for_human",
  "vision_solve_captcha",
  "captcha_driver",
]);

const PULSE: Record<string, { cls: string; label: string; animate: boolean }> = {
  running: { cls: "bg-accent/12 text-accent border-accent/24", label: "协议执行中", animate: true },
  browser: { cls: "bg-teal/12 text-teal border-teal/24", label: "浏览器接管", animate: true },
  waiting_for_human: { cls: "bg-amber/13 text-amber border-amber/30", label: "等待人工", animate: true },
  completed: { cls: "bg-teal/12 text-teal border-teal/20", label: "已完成", animate: false },
  stopped: { cls: "bg-accent/6 text-tx3 border-line", label: "已停止", animate: false },
  error: { cls: "bg-danger/12 text-danger border-danger/26", label: "执行失败", animate: false },
  idle: { cls: "bg-accent/5 text-tx3 border-line", label: "待命", animate: false },
};

export function Topbar() {
  const view = useUi((s) => s.view);
  const activeRunId = useUi((s) => s.activeRunId);
  const paneRunIds = useUi((s) => s.paneRunIds);
  const addPane = useUi((s) => s.addPane);
  const setStageOpen = useUi((s) => s.setStageOpen);
  const stageOpen = useUi((s) => s.stageOpen);
  const toggleInspector = useUi((s) => s.toggleInspector);
  const inspectorOpen = useUi((s) => s.inspectorOpen);
  const sidebarOpen = useUi((s) => s.sidebarOpen);
  const toggleSidebar = useUi((s) => s.toggleSidebar);
  const setPaletteOpen = useUi((s) => s.setPaletteOpen);
  const runs = useRuns((s) => s.runs);
  const slice = useRunSlice(activeRunId);
  const { confirm, confirmNode } = useConfirm();
  const [now, setNow] = useState(() => Date.now());

  const isChat = view === "chat";
  const running = ["running", "waiting_for_human"].includes(String(slice?.status ?? ""));

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const run = useMemo(() => runs.find((r) => r.id === activeRunId), [runs, activeRunId]);

  useEffect(() => {
    if (!isChat) {
      document.title = `${VIEW_LABEL[view] ?? view} · jinghong`;
      return;
    }
    const title = run?.title?.trim();
    document.title = title && title !== "新任务" ? `${title} · jinghong` : "jinghong";
  }, [isChat, view, run?.title]);
  const turns = slice?.turns ?? [];
  const tools = turns.reduce((n, t) => n + t.tools.length, 0);

  const phase = useMemo(() => {
    const status = String(slice?.status ?? (activeRunId ? "running" : "idle"));
    if (status !== "running") return status;
    const last = turns[turns.length - 1];
    const active = last?.tools?.find((c) => c.status === "running");
    return active && BROWSER_TOOLS.has(active.name) ? "browser" : "running";
  }, [slice?.status, turns, activeRunId]);

  const pulse = PULSE[phase] ?? PULSE.idle;

  const startedAt = turns[0]?.ts ? turns[0].ts * 1000 : 0;
  const elapsed = startedAt && running ? Math.max(0, (now - startedAt) / 1000) : 0;

  const stop = async () => {
    if (!activeRunId) return;
    const ok = await confirm({
      title: "停止当前任务？",
      text: "已产生的记录会保留，可稍后通过会话恢复。",
      okText: "停止任务",
    });
    if (!ok) return;
    try {
      await post(`/api/agent/runs/${encodeURIComponent(activeRunId)}/stop`);
      toast("已请求停止");
    } catch (err) {
      toast(err instanceof Error ? err.message : "停止失败", true);
    }
  };

  const newPane = () => {
    if (paneRunIds.length + 1 >= MAX_PANES) {
      toast(`最多 ${MAX_PANES} 个分窗`, true);
      return;
    }
    addPane(activeRunId);
  };

  return (
    <>
      <header className="flex h-12 flex-none items-center gap-2.5 border-b border-line bg-panel/80 px-3.5 backdrop-blur-md">
        {isChat && !sidebarOpen && (
          <button
            type="button"
            aria-label="展开会话列表 ⌘B"
            title="展开会话列表 ⌘B"
            onClick={toggleSidebar}
            className="grid h-[26px] w-[26px] place-items-center rounded-md text-tx3 hover:bg-accent/10 hover:text-tx"
          >
            <PanelLeftOpen size={14} strokeWidth={1.7} />
          </button>
        )}

        {isChat ? (
          <>
            {activeRunId ? (
              <span
                role="status"
                aria-live="polite"
                className={`inline-flex h-[23px] flex-none items-center gap-1.5 rounded-md border px-2 text-[10.5px] font-medium ${pulse.cls}`}
              >
                <span className="relative flex h-1.5 w-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-current" />
                  {pulse.animate && (
                    <span
                      className="absolute -inset-1 rounded-full border border-current"
                      style={{
                        animation: phase === "waiting_for_human" ? "breath 1.5s ease-in-out infinite" : "ring 2.2s ease-out infinite",
                      }}
                    />
                  )}
                </span>
                {pulse.label}
              </span>
            ) : (
              <Pill tone="idle">待命</Pill>
            )}

            <span className="max-w-[300px] truncate text-[12.5px] font-medium">
              {run?.title || (activeRunId ? "未命名任务" : "新任务")}
            </span>
            <span className="hidden items-center gap-1.5 text-[10px] text-tx3 md:flex">
              {activeRunId && <span className="font-mono">{activeRunId}</span>}
              {activeRunId && <span>·</span>}
              <span>{tools} 次调用</span>
              {running && (
                <>
                  <span>·</span>
                  <span className="font-mono">{fmtDuration(elapsed)}</span>
                </>
              )}
            </span>
            <span className="flex-1" />
            <span className="hidden items-center gap-1.5 sm:flex">
              <Pill tone="idle">camoufox</Pill>
              <Pill tone="idle" className="font-mono">
                {run?.provider_id || "自动模型"}
              </Pill>
            </span>
            {running && activeRunId && (
              <button
                type="button"
                onClick={stop}
                className="inline-flex h-6 items-center gap-1 rounded-md bg-danger px-2 text-[10.5px] font-medium text-white hover:brightness-105"
              >
                <Square size={11} strokeWidth={2} />
                停止
              </button>
            )}
            <button
              type="button"
              aria-label="实时画面"
              title="实时画面"
              onClick={() => setStageOpen(!stageOpen)}
              data-active={stageOpen || undefined}
              className="grid h-[26px] w-[26px] place-items-center rounded-md text-tx3 hover:bg-accent/10 hover:text-tx"
            >
              <MonitorPlay size={14} strokeWidth={1.7} />
            </button>
            <button
              type="button"
              aria-label="新分窗"
              title="新分窗"
              onClick={newPane}
              className="grid h-[26px] w-[26px] place-items-center rounded-md text-tx3 hover:bg-accent/10 hover:text-tx"
            >
              <Columns2 size={14} strokeWidth={1.7} />
            </button>
            <button
              type="button"
              aria-label="执行记录面板"
              title="执行记录面板"
              onClick={toggleInspector}
              data-active={inspectorOpen || undefined}
              className={`grid h-[26px] w-[26px] place-items-center rounded-md hover:bg-accent/10 ${
                inspectorOpen ? "text-accent" : "text-tx3 hover:text-tx"
              }`}
            >
              <PanelRight size={14} strokeWidth={1.7} />
            </button>
          </>
        ) : (
          <>
            <span className="text-[12.5px] font-medium">{VIEW_LABEL[view] ?? view}</span>
            <span className="flex-1" />
            <button
              type="button"
              aria-label="新分窗"
              title="新分窗"
              onClick={newPane}
              className="grid h-[26px] w-[26px] place-items-center rounded-md text-tx3 hover:bg-accent/10 hover:text-tx"
            >
              <Columns2 size={14} strokeWidth={1.7} />
            </button>
          </>
        )}

        <button
          type="button"
          aria-label="命令面板 ⌘K"
          title="命令面板 ⌘K"
          onClick={() => setPaletteOpen(true)}
          className="grid h-[26px] w-[26px] place-items-center rounded-md text-tx3 hover:bg-accent/10 hover:text-tx"
        >
          <Command size={14} strokeWidth={1.7} />
        </button>
        {!isChat && (
          <span className="hidden items-center gap-1 text-[10px] text-tx3 sm:flex">
            <Terminal size={12} strokeWidth={1.7} />
            ⌘K
          </span>
        )}
      </header>
      {confirmNode}
    </>
  );
}
