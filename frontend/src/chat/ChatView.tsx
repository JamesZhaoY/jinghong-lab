import { useEffect, useState } from "react";
import { get } from "@/lib/api";
import { useEvents } from "@/stores/events";
import { useUi } from "@/stores/ui";
import { useRuns } from "@/stores/runs";
import type { Turn } from "@/lib/types";
import { Thread } from "./Thread";
import { Composer } from "./Composer";
import { EmptyState } from "./EmptyState";
import { useDraft } from "./draft";

function hydrateTurns(raw: any[]): Turn[] {
  const out: Turn[] = [];
  for (const m of raw ?? []) {
    const role = m?.role === "assistant" ? "assistant" : m?.role === "user" ? "user" : null;
    if (!role) continue;
    const text = String(m?.content ?? "");
    if (!text.trim()) continue;
    out.push({
      id: `${role}_${out.length}`,
      role,
      text,
      reasoning: "",
      tools: [],
      ts: Number(m?.ts ?? Date.now() / 1000),
    });
  }
  return out;
}

export function ChatPane({ runId, compact = false }: { runId: string; compact?: boolean }) {
  const [hydrated, setHydrated] = useState(false);
  const clear = useDraft((s) => s.clear);

  useEffect(() => {
    clear();
    if (!runId) {
      setHydrated(true);
      return;
    }
    let alive = true;
    setHydrated(false);
    get<unknown>(`/api/agent/runs/${encodeURIComponent(runId)}`)
      .then((data) => {
        if (!alive) return;
        const run = (data as any)?.run ?? data;
        const turns = hydrateTurns(run?.messages ?? []);
        useEvents.getState().hydrate(runId, turns, run?.status);
      })
      .catch(() => {
        /* 历史读取失败不阻塞实时流 */
      })
      .finally(() => alive && setHydrated(true));
    return () => {
      alive = false;
    };
  }, [runId, clear]);

  if (!runId) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <EmptyState />
        <Composer runId="" autoFocus />
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Thread runId={runId} />
      {!compact && <Composer runId={runId} />}
      {hydrated ? null : <span className="sr-only">正在读取历史…</span>}
    </div>
  );
}

export function ChatView() {
  const activeRunId = useUi((s) => s.activeRunId);
  const paneRunIds = useUi((s) => s.paneRunIds);
  const loadRuns = useRuns((s) => s.load);

  useEffect(() => {
    void loadRuns();
  }, [loadRuns]);

  if (paneRunIds.length > 0) {
    return (
      <div className="flex min-h-0 flex-1 divide-x divide-line overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <ChatPane runId={activeRunId} />
        </div>
        {paneRunIds.map((id) => (
          <div key={id || "new"} className="flex min-h-0 min-w-0 flex-1 flex-col">
            <ChatPane runId={id} compact />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ChatPane runId={activeRunId} />
    </div>
  );
}
