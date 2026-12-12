import { create } from "zustand";
import type { RunStatus, ToolCall, Turn } from "@/lib/types";

interface RunSlice {
  turns: Turn[];
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    cached_tokens: number;
    calls: number;
  };
  status: RunStatus;
  pendingProposals: number;
}

const emptySlice = (): RunSlice => ({
  turns: [],
  usage: { prompt_tokens: 0, completion_tokens: 0, cached_tokens: 0, calls: 0 },
  status: "idle",
  pendingProposals: 0,
});

interface EventsState {
  byRun: Record<string, RunSlice>;
  ensure: (runId: string) => RunSlice;
  apply: (runId: string, ev: any) => void;
  hydrate: (runId: string, turns: Turn[], status?: RunStatus) => void;
  reset: (runId: string) => void;
}

const seen = new Map<string, number>();

function keyOf(runId: string, ev: any) {
  return [runId, ev.kind, ev.ts ?? 0, ev.msg_id ?? "", ev.step ?? ""].join("|");
}

function nowTs() {
  return Date.now() / 1000;
}

function lastAssistant(turns: Turn[]) {
  for (let i = turns.length - 1; i >= 0; i -= 1) if (turns[i].role === "assistant") return turns[i];
  return null;
}

export const useEvents = create<EventsState>((set, get) => ({
  byRun: {},
  ensure: (runId) => get().byRun[runId] ?? emptySlice(),
  hydrate: (runId, turns, status) =>
    set((s) => ({
      byRun: {
        ...s.byRun,
        [runId]: { ...(s.byRun[runId] ?? emptySlice()), turns, status: status ?? s.byRun[runId]?.status ?? "idle" },
      },
    })),
  reset: (runId) =>
    set((s) => ({ byRun: { ...s.byRun, [runId]: emptySlice() } })),
  apply: (runId, ev) => {
    const kind = String(ev?.kind ?? "");
    if (!kind) return;
    const k = keyOf(runId, ev);
    if (seen.has(k)) return;
    seen.set(k, Date.now());

    const cur = get().byRun[runId] ?? emptySlice();
    const turns = cur.turns.slice();
    let status = cur.status;
    let pending = cur.pendingProposals;
    const usage = { ...cur.usage };

    const pushAssistant = () => {
      const last = lastAssistant(turns);
      if (last && last.streaming) return last;
      const t: Turn = {
        id: `a_${ev.msg_id || Math.random().toString(36).slice(2, 8)}`,
        role: "assistant",
        text: "",
        reasoning: "",
        tools: [],
        ts: Number(ev.ts) || nowTs(),
        streaming: true,
      };
      turns.push(t);
      return t;
    };

    switch (kind) {
      case "user_message": {
        turns.push({
          id: `u_${ev.msg_id || Math.random().toString(36).slice(2, 8)}`,
          role: "user",
          text: String(ev.content ?? ev.text ?? ""),
          reasoning: "",
          tools: [],
          ts: Number(ev.ts) || nowTs(),
        });
        break;
      }
      case "assistant_delta": {
        const t = pushAssistant();
        t.text += String(ev.delta ?? "");
        break;
      }
      case "assistant_message": {
        const t = pushAssistant();
        t.text = String(ev.content ?? ev.text ?? t.text);
        t.streaming = false;
        break;
      }
      case "reasoning_delta": {
        const t = pushAssistant();
        t.reasoning += String(ev.delta ?? "");
        break;
      }
      case "reasoning": {
        const t = pushAssistant();
        t.reasoning = String(ev.content ?? ev.text ?? t.reasoning);
        break;
      }
      case "tool_start": {
        const t = pushAssistant();
        const call: ToolCall = {
          callId: String(ev.call_id ?? ev.id ?? `c${t.tools.length}`),
          name: String(ev.name ?? ev.tool ?? "tool"),
          args: ev.args,
          status: "running",
          startedAt: Number(ev.ts) || nowTs(),
          step: ev.step,
        };
        t.tools = [...t.tools, call];
        break;
      }
      case "tool_end": {
        const t = pushAssistant();
        const id = String(ev.call_id ?? ev.id ?? "");
        t.tools = t.tools.map((c) =>
          c.callId === id || (!id && c.status === "running")
            ? {
                ...c,
                status: ev.error ? "fail" : ev.skipped ? "skipped" : "ok",
                result: typeof ev.result === "string" ? ev.result : JSON.stringify(ev.result ?? ""),
                endedAt: Number(ev.ts) || nowTs(),
              }
            : c
        );
        break;
      }
      case "waiting_for_human": {
        const t = pushAssistant();
        t.hitl = { reason: String(ev.reason ?? "captcha"), note: "", at: Number(ev.ts) || nowTs() };
        status = "waiting_for_human";
        break;
      }
      case "human_resumed": {
        const t = lastAssistant(turns);
        if (t) t.hitl = undefined;
        status = "running";
        break;
      }
      case "usage": {
        usage.prompt_tokens = Number(ev.prompt_tokens ?? ev.totals?.prompt_tokens ?? usage.prompt_tokens);
        usage.completion_tokens = Number(ev.completion_tokens ?? ev.totals?.completion_tokens ?? usage.completion_tokens);
        usage.cached_tokens = Number(ev.cached_tokens ?? ev.totals?.cached_tokens ?? usage.cached_tokens);
        usage.calls += 1;
        break;
      }
      case "status_change": {
        const next = String(ev.status ?? "");
        if (next) status = next as RunStatus;
        break;
      }
      case "vault_proposal_created":
      case "document_proposal_created": {
        pending += 1;
        const t = lastAssistant(turns);
        if (t) {
          t.proposal = {
            kind: kind === "vault_proposal_created" ? "credential" : "document",
            proposalId: String(ev.proposal_id ?? ""),
            title: String(ev.title ?? ev.site ?? ""),
            site: String(ev.site ?? ""),
          };
        }
        break;
      }
      case "failure_breaker":
      case "error": {
        status = "error";
        const t = lastAssistant(turns);
        if (t) t.streaming = false;
        break;
      }
      case "task_completion": {
        status = "completed";
        const t = lastAssistant(turns);
        if (t) t.streaming = false;
        break;
      }
      default:
        break;
    }

    set((s) => ({
      byRun: { ...s.byRun, [runId]: { turns, status, usage, pendingProposals: pending } },
    }));
  },
}));

export const useRunSlice = (runId: string) => useEvents((s) => s.byRun[runId]);
