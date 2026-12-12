import { useEffect, useMemo, useState } from "react";
import { ChevronRight, GitBranch, ListTree, Gauge } from "lucide-react";
import { cn } from "@/components/ui/cn";
import { useUi } from "@/stores/ui";
import { fmtMs, describeTool, toolMeta, summarizeResult } from "./toolMeta";
import { getJournal, subscribeJournal, type RawToolEvent } from "./toolJournal";
import { usePlanEdges } from "./usePlan";
import { useTurnViews } from "./eventsView";

type Tab = "exec" | "plan" | "usage";

const TABS: Array<{ id: Tab; label: string; icon: typeof ListTree }> = [
  { id: "exec", label: "执行", icon: ListTree },
  { id: "plan", label: "计划", icon: GitBranch },
  { id: "usage", label: "用量", icon: Gauge },
];

function fmtTokens(n: number) {
  if (!n) return "0";
  if (n < 1000) return String(n);
  return `${(n / 1000).toFixed(1)}k`;
}

export function ChatInspector() {
  const runId = useUi((s) => s.activeRunId);
  const toggleInspector = useUi((s) => s.toggleInspector);
  const [tab, setTab] = useState<Tab>("exec");
  const [events, setEvents] = useState<RawToolEvent[]>(() => getJournal(runId));
  const [focusId, setFocusId] = useState("");
  const [openId, setOpenId] = useState("");
  const plan = usePlanEdges(runId);
  const { usage, status } = useTurnViews(runId);

  useEffect(() => {
    setEvents(getJournal(runId));
    return subscribeJournal((rid) => {
      if (rid === runId) setEvents(getJournal(runId).slice());
    });
  }, [runId]);

  useEffect(() => {
    const onFocus = (e: Event) => {
      const detail = (e as CustomEvent<{ callId: string }>).detail;
      if (!detail?.callId) return;
      setTab("exec");
      setFocusId(detail.callId);
      setOpenId(detail.callId);
      document.getElementById(`ev-${detail.callId}`)?.scrollIntoView({ block: "nearest" });
    };
    window.addEventListener("jh:focus-tool", onFocus);
    return () => window.removeEventListener("jh:focus-tool", onFocus);
  }, []);

  const running = events.filter((e) => e.status === "running").length;
  const done = events.filter((e) => e.status === "ok").length;
  const failed = events.filter((e) => e.status === "fail" || e.status === "skipped").length;

  const totalMs = useMemo(() => events.reduce((acc, e) => acc + (e.durationMs || 0), 0), [events]);

  return (
    <aside aria-label="会话执行记录" className="flex min-h-0 flex-col border-l border-line bg-panel">
      <div className="flex h-12 flex-none items-center gap-1 border-b border-line px-2.5">
        <div className="flex flex-1 gap-px">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                aria-pressed={tab === t.id}
                onClick={() => setTab(t.id)}
                className={cn(
                  "inline-flex h-[25px] items-center gap-1 rounded-md px-2 text-[10.5px] transition-colors",
                  tab === t.id ? "bg-accent/12 text-tx" : "text-tx3 hover:text-tx2"
                )}
              >
                <Icon size={12} strokeWidth={1.7} />
                {t.label}
              </button>
            );
          })}
        </div>
        <button
          type="button"
          aria-label="收起检查器"
          title="收起检查器"
          onClick={toggleInspector}
          className="grid h-[26px] w-[26px] place-items-center rounded-md text-tx3 hover:bg-accent/10 hover:text-tx"
        >
          <ChevronRight size={14} strokeWidth={1.8} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-auto p-2 pb-3.5">
        {tab === "exec" && (
          <>
            <div className="flex items-center justify-between px-1 py-1.5 text-[9.5px] uppercase tracking-wide text-tx3">
              <span>本轮 · {events.length} 次调用</span>
              <span>{totalMs ? fmtMs(totalMs) : "—"}</span>
            </div>
            <div className="mb-2 flex gap-1.5 px-1 text-[9.5px] text-tx3">
              <span className="text-accent">运行 {running}</span>
              <span className="text-teal">完成 {done}</span>
              <span className="text-danger">异常 {failed}</span>
              <span className="ml-auto">{status}</span>
            </div>
            {events.length === 0 && (
              <p className="px-1.5 py-6 text-center text-[10.5px] leading-relaxed text-tx3">
                还没有工具调用记录。发起任务后，这里会按时间列出每次调用的参数与结果。
              </p>
            )}
            {events.map((ev, i) => {
              const meta = toolMeta(ev.name);
              const target = describeTool(ev.name, ev.args);
              const sum = summarizeResult(ev.name, ev.resultPreview);
              const open = openId === ev.callId;
              return (
                <div key={ev.callId || `${ev.name}-${i}`} id={ev.callId ? `ev-${ev.callId}` : undefined}>
                  <button
                    type="button"
                    onClick={() => setOpenId(open ? "" : ev.callId)}
                    className={cn(
                      "flex w-full items-start gap-2 rounded-md px-1 py-1.5 text-left transition-colors hover:bg-accent/6",
                      focusId === ev.callId && "bg-accent/10"
                    )}
                  >
                    <span className="mt-1.5 flex w-3 flex-none flex-col items-center">
                      <span
                        className={cn(
                          "h-1.5 w-1.5 rounded-full",
                          ev.status === "running" && "bg-accent",
                          ev.status === "ok" && "bg-teal",
                          ev.status === "fail" && "bg-danger",
                          ev.status === "skipped" && "bg-amber"
                        )}
                      />
                      <span className="mt-0.5 w-px flex-1 bg-line" style={{ minHeight: 10 }} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5">
                        <span className="truncate font-mono text-[10px] text-tx2">{ev.name || meta.label}</span>
                        <span className="ml-auto flex-none font-mono text-[9px] text-tx3">{fmtMs(ev.durationMs)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-[9.5px] text-tx3">
                        {target || meta.label}
                        {ev.resultPreview ? ` · ${sum.text}` : ""}
                      </span>
                    </span>
                  </button>
                  {open && (
                    <div className="mx-1 mb-2 rounded-md border border-line bg-bg">
                      <div className="flex items-center gap-1 border-b border-line px-2 py-1 text-[9.5px] text-tx2">
                        参数与结果
                        {ev.repeatFailure && <span className="text-danger">· 熔断跳过</span>}
                      </div>
                      <pre className="max-h-[180px] overflow-auto whitespace-pre-wrap break-all px-2 py-2 font-mono text-[10px] leading-relaxed text-tx2">
{JSON.stringify(ev.args ?? {}, null, 2)}
                      </pre>
                      {ev.resultPreview && (
                        <pre className="max-h-[220px] overflow-auto whitespace-pre-wrap break-all border-t border-line px-2 py-2 font-mono text-[10px] leading-relaxed text-tx2">
{ev.resultPreview}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {tab === "plan" && (
          <>
            <div className="flex items-center justify-between px-1 py-1.5 text-[9.5px] uppercase tracking-wide text-tx3">
              <span>DAG 计划</span>
              <span>{plan ? `第 ${plan.step + 1} 步` : "—"}</span>
            </div>
            {!plan && (
              <p className="px-1.5 py-6 text-center text-[10.5px] leading-relaxed text-tx3">
                本次运行还没有产生并行计划。当 Agent 同时发起多个工具调用时，依赖关系会显示在这里。
              </p>
            )}
            {plan?.edges.map((n) => {
              const meta = toolMeta(n.tool);
              return (
                <div key={n.id} className="mb-1.5 rounded-md border border-line bg-accent/4 px-2 py-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="grid h-4 w-4 place-items-center rounded bg-accent/13 font-mono text-[9px] text-accent">
                      {meta.glyph}
                    </span>
                    <span className="truncate font-mono text-[10px] text-tx2">{n.tool}</span>
                    <span className="ml-auto rounded border border-line px-1 text-[9px] text-tx3">{n.policy}</span>
                  </div>
                  {n.depends_on.length > 0 && (
                    <div className="mt-1 truncate pl-5 text-[9.5px] text-tx3">
                      依赖 {n.depends_on.length} 个前置节点
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

        {tab === "usage" && (
          <>
            <div className="flex items-center justify-between px-1 py-1.5 text-[9.5px] uppercase tracking-wide text-tx3">
              <span>本次运行</span>
              <span>{usage.calls} 次请求</span>
            </div>
            <div className="rounded-md border border-line bg-accent/4 px-2 py-2">
              {[
                ["prompt tokens", usage.prompt_tokens],
                ["completion tokens", usage.completion_tokens],
                ["cached tokens", usage.cached_tokens],
              ].map(([label, value]) => (
                <div key={String(label)} className="flex justify-between py-0.5 text-[10px] text-tx3">
                  <span>{label}</span>
                  <b className="font-mono text-[10px] text-tx2">{fmtTokens(Number(value))}</b>
                </div>
              ))}
            </div>
            <p className="px-1 pt-2.5 text-[9.5px] leading-relaxed text-tx3">
              以上为运行累计值。上下文占用比例需要后端在 usage 事件补充 last_turn_prompt_tokens 与 context_window 后才能展示。
            </p>
          </>
        )}
      </div>
    </aside>
  );
}
