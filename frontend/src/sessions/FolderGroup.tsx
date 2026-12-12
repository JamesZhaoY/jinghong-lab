import { useDroppable } from "@dnd-kit/core";
import { ChevronRight, Folder, FolderPlus, Plus } from "lucide-react";
import type { Folder as FolderType, RunMeta } from "@/lib/types";
import { cn } from "@/components/ui/cn";
import { RunItem } from "./RunItem";

export function FolderGroup({
  folder,
  runs,
  collapsed,
  onToggle,
  activeRunId,
  onSelect,
  onRunContext,
  onFolderContext,
}: {
  folder: FolderType | null;
  runs: RunMeta[];
  collapsed: boolean;
  onToggle: () => void;
  activeRunId: string;
  onSelect: (runId: string) => void;
  onRunContext: (run: RunMeta, e: React.MouseEvent) => void;
  onFolderContext?: (folder: FolderType, e: React.MouseEvent) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `folder:${folder?.id ?? "__none"}`,
    data: { folderId: folder?.id ?? "" },
  });

  return (
    <div className="mt-1.5">
      <div
        ref={setNodeRef}
        className={cn(
          "flex items-center gap-1 rounded-md px-1.5 py-1 transition-colors",
          isOver && "bg-accent/13 outline outline-1 outline-accent/35"
        )}
        onContextMenu={(e) => {
          if (!folder) return;
          e.preventDefault();
          onFolderContext?.(folder, e);
        }}
      >
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          className="flex min-w-0 flex-1 items-center gap-1 text-left"
        >
          <ChevronRight
            size={12}
            strokeWidth={1.7}
            className={cn("flex-none text-tx3 transition-transform", !collapsed && "rotate-90")}
          />
          {folder ? (
            <Folder size={12} strokeWidth={1.7} className="flex-none text-tx3" />
          ) : (
            <FolderPlus size={12} strokeWidth={1.7} className="flex-none text-tx3" />
          )}
          <span className="truncate text-[10px] font-semibold uppercase tracking-[0.05em] text-tx3">
            {folder?.name ?? "未分组"}
          </span>
          <span className="ml-auto pr-1 font-mono text-[9.5px] text-tx3">{runs.length}</span>
        </button>
      </div>
      {!collapsed && (
        <div className="mt-0.5 flex flex-col gap-px">
          {runs.map((run) => (
            <RunItem
              key={run.id}
              run={run}
              active={run.id === activeRunId}
              onSelect={() => onSelect(run.id)}
              onContextMenu={(e) => onRunContext(run, e)}
            />
          ))}
          {!runs.length && <p className="px-2 py-1 text-[10px] text-tx3">拖拽会话到此处归类</p>}
        </div>
      )}
    </div>
  );
}

export function NewFolderButton({ onCreate }: { onCreate: () => void }) {
  return (
    <button
      type="button"
      onClick={onCreate}
      aria-label="新建目录"
      title="新建目录"
      className="grid h-[26px] w-[26px] place-items-center rounded-md text-tx3 transition-colors hover:bg-accent/10 hover:text-tx"
    >
      <Plus size={14} strokeWidth={1.7} />
    </button>
  );
}
