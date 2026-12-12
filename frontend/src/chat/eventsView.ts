import { useMemo } from "react";
import { useEvents } from "@/stores/events";
import type { Turn, ToolCall } from "@/lib/types";

export interface ToolView extends ToolCall {
  toolName: string;
  targetText: string;
  glyph: string;
  durationMs: number;
  preview: string;
  skipped: boolean;
  repeatFailure: boolean;
}

export interface TurnView {
  id: string;
  role: "user" | "assistant";
  text: string;
  reasoning: string;
  tools: ToolView[];
  hitl?: { reason: string; at: number };
  proposal?: Turn["proposal"];
  streaming: boolean;
  ts: number;
}

function str(v: unknown) {
  return typeof v === "string" ? v : v == null ? "" : String(v);
}

/**
 * 后端真实载荷：tool_start{tool_call_id,tool,arguments} / tool_end{tool_call_id,tool,duration_ms,result_preview,skipped,repeat_failure}
 * 这里只在渲染侧做投影，不修改共享 store。
 */
export function useTurnViews(runId: string): { turns: TurnView[]; status: string; usage: {
  prompt_tokens: number; completion_tokens: number; cached_tokens: number; calls: number;
} } {
  const slice = useEvents((s) => s.byRun[runId]);
  return useMemo(() => {
    if (!slice) {
      return { turns: [], status: "idle", usage: { prompt_tokens: 0, completion_tokens: 0, cached_tokens: 0, calls: 0 } };
    }
    return {
      turns: slice.turns as TurnView[],
      status: slice.status,
      usage: slice.usage,
    };
  }, [slice]);
}

export interface ToolEvent {
  callId: string;
  name: string;
  args: unknown;
  resultPreview: string;
  durationMs: number;
  status: "running" | "ok" | "fail" | "skipped";
  skipped: boolean;
  repeatFailure: boolean;
  step: number;
  ts: number;
}

/** 从 store 的 turns 还原出可用于检查器的时间线（工具调用是唯一含完整信息的部分）。 */
export function flattenTools(turns: TurnView[]): ToolEvent[] {
  const out: ToolEvent[] = [];
  for (const t of turns) {
    for (const c of t.tools) {
      out.push({
        callId: c.callId,
        name: c.name,
        args: c.args,
        resultPreview: typeof c.result === "string" ? c.result : "",
        durationMs: 0,
        status: c.status,
        skipped: c.status === "skipped",
        repeatFailure: false,
        step: c.step ?? 0,
        ts: c.startedAt ?? t.ts,
      });
    }
  }
  return out;
}

export { str };
