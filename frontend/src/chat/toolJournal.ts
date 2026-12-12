import { events } from "@/lib/ws";

export interface RawToolEvent {
  callId: string;
  runId: string;
  step: number;
  name: string;
  args: unknown;
  resultPreview: string;
  durationMs: number;
  status: "running" | "ok" | "fail" | "skipped";
  skipped: boolean;
  repeatFailure: boolean;
  ts: number;
}

type Listener = (runId: string, ev: RawToolEvent) => void;

const MAX_PER_RUN = 600;
const journal = new Map<string, RawToolEvent[]>();
const listeners = new Set<Listener>();

function push(runId: string, ev: RawToolEvent) {
  const list = journal.get(runId) ?? [];
  const idx = list.findIndex((x) => x.callId === ev.callId);
  if (idx >= 0) list[idx] = { ...list[idx], ...ev };
  else list.push(ev);
  if (list.length > MAX_PER_RUN) list.splice(0, list.length - MAX_PER_RUN);
  journal.set(runId, list);
  listeners.forEach((fn) => fn(runId, ev));
}

export function getJournal(runId: string): RawToolEvent[] {
  return journal.get(runId) ?? [];
}

export function subscribeJournal(fn: Listener): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** 只读探针：把工具/计划/用量类的原始事件留档，供检查器显示真实耗时与结果。 */
export function startToolJournal(): () => void {
  return events.subscribe((msg) => {
    if (msg.event !== "agent_event") return;
    const d = msg.data ?? {};
    const runId = String(d.run_id ?? "");
    if (!runId) return;
    const kind = String(d.kind ?? "");
    if (kind === "tool_start") {
      push(runId, {
        callId: String(d.tool_call_id ?? ""),
        runId,
        step: Number(d.step ?? 0),
        name: String(d.tool ?? ""),
        args: d.arguments,
        resultPreview: "",
        durationMs: 0,
        status: "running",
        skipped: false,
        repeatFailure: false,
        ts: Number(d.ts ?? Date.now() / 1000),
      });
    } else if (kind === "tool_end") {
      push(runId, {
        callId: String(d.tool_call_id ?? ""),
        runId,
        step: Number(d.step ?? 0),
        name: String(d.tool ?? ""),
        args: undefined,
        resultPreview: String(d.result_preview ?? ""),
        durationMs: Number(d.duration_ms ?? 0),
        status: d.skipped ? "skipped" : d.repeat_failure ? "fail" : "ok",
        skipped: Boolean(d.skipped),
        repeatFailure: Boolean(d.repeat_failure),
        ts: Number(d.ts ?? Date.now() / 1000),
      });
    }
  });
}

let started = false;

/** 模块加载即开始留档：TurnCard/ChatInspector 静态 import 本文件，覆盖整条工作流。 */
export function ensureToolJournalStarted(): void {
  if (started) return;
  started = true;
  startToolJournal();
}

ensureToolJournalStarted();
