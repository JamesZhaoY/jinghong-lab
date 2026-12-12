import type { ReactNode } from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { X } from "lucide-react";
import { useUi } from "@/stores/ui";
import { ChatPane } from "@/chat/ChatView";

export function PaneGrid() {
  const activeRunId = useUi((s) => s.activeRunId);
  const paneRunIds = useUi((s) => s.paneRunIds);
  const closePane = useUi((s) => s.closePane);

  if (!paneRunIds.length) {
    return <ChatPane runId={activeRunId} />;
  }

  const total = paneRunIds.length + 1;

  return (
    <PanelGroup direction="horizontal" className="min-h-0 flex-1">
      <Panel minSize={22} className="flex min-h-0 min-w-0 flex-col">
        <PaneShell title="主窗" runId={activeRunId}>
          <ChatPane runId={activeRunId} compact />
        </PaneShell>
      </Panel>
      {paneRunIds.map((runId, i) => (
        <PaneSplit key={`${runId}-${i}`}>
          <Panel minSize={22} className="flex min-h-0 min-w-0 flex-col">
            <PaneShell title={`分窗 ${i + 2} / ${total}`} runId={runId} onClose={() => closePane(i)}>
              <ChatPane runId={runId} compact />
            </PaneShell>
          </Panel>
        </PaneSplit>
      ))}
    </PanelGroup>
  );
}

function PaneSplit({ children }: { children: ReactNode }) {
  return (
    <>
      <PanelResizeHandle className="w-[3px] bg-line transition-colors hover:bg-accent/40 data-[resize-handle-state=drag]:bg-accent/60" />
      {children}
    </>
  );
}

function PaneShell({
  title,
  runId,
  onClose,
  children,
}: {
  title: string;
  runId: string;
  onClose?: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <header className="flex h-8 flex-none items-center gap-2 border-b border-line bg-panel2/60 px-2.5">
        <span className="text-[10.5px] font-medium text-tx2">{title}</span>
        <span className="min-w-0 flex-1 truncate font-mono text-[9.5px] text-tx3">{runId || "新任务"}</span>
        {onClose && (
          <button
            type="button"
            aria-label={`关闭${title}`}
            title={`关闭${title}`}
            onClick={onClose}
            className="grid h-5 w-5 place-items-center rounded text-tx3 hover:bg-danger/12 hover:text-danger"
          >
            <X size={12} strokeWidth={2} />
          </button>
        )}
      </header>
      <div className="min-h-0 flex-1">{children}</div>
    </>
  );
}
