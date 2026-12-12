import { useEffect, useState } from "react";
import { events } from "@/lib/ws";

export interface PlanNode {
  id: string;
  tool: string;
  depends_on: string[];
  policy: string;
  resources: string[];
}

export function usePlanEdges(runId: string): { step: number; edges: PlanNode[] } | null {
  const [plan, setPlan] = useState<{ step: number; edges: PlanNode[] } | null>(null);

  useEffect(() => {
    setPlan(null);
    const unsubscribe = events.subscribe((msg) => {
      if (msg.event !== "agent_event") return;
      const d = msg.data ?? {};
      if (String(d.run_id ?? "") !== runId) return;
      if (String(d.kind ?? "") !== "tool_plan") return;
      const edges = Array.isArray(d.edges) ? (d.edges as PlanNode[]) : [];
      setPlan({ step: Number(d.step ?? 0), edges });
    });
    return () => {
      unsubscribe();
    };
  }, [runId]);

  return plan;
}
