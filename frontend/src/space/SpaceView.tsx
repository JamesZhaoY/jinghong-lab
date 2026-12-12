import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  Download,
  Eraser,
  File as FileIcon,
  Folder,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { Button, EmptyState, IconButton, Input, Panel, Segment } from "@/components/ui/primitives";
import { useConfirm } from "@/components/ui/Dialog";
import { toast } from "@/stores/toast";
import { fmtBytes, fmtDay, fmtTime } from "@/lib/format";
import {
  cleanup,
  downloadFile,
  listDir,
  readFile,
  removePath,
  type FsContent,
  type FsEntry,
  type FsListing,
} from "./spaceApi";

type CleanScope = "tmp" | "workspace" | "both";

const ROOTS: Array<{ label: string; path: string }> = [
  { label: "workspace", path: "/sandbox/workspace" },
  { label: "artifacts", path: "/sandbox/artifacts" },
  { label: "tmp", path: "/sandbox/tmp" },
];

function parentOf(listing: FsListing | null) {
  if (!listing) return null;
  if (listing.parent_rel_path === null) return null;
  return listing.parent_rel_path ? `/sandbox/${listing.parent_rel_path}` : "/sandbox";
}

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function PreviewBody({ file }: { file: FsContent }) {
  if (file.kind === "image" && file.data_url) {
    return (
      <div className="grid place-items-center p-3">
        <img src={file.data_url} alt={file.name} className="max-h-[320px] max-w-full rounded-md border border-line" />
      </div>
    );
  }
  return (
    <pre className="max-h-[360px] overflow-auto p-2.5 font-mono text-[10.5px] leading-[1.65] whitespace-pre-wrap text-tx2">
      {file.content || "（空文件）"}
    </pre>
  );
}

export function SpaceView() {
  const [path, setPath] = useState(ROOTS[0].path);
  const [listing, setListing] = useState<FsListing | null>(null);
  const [selected, setSelected] = useState<FsEntry | null>(null);
  const [file, setFile] = useState<FsContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [cleanScope, setCleanScope] = useState<CleanScope>("tmp");
  const { confirm, confirmNode } = useConfirm();

  const open = useCallback(async (target: string) => {
    setLoading(true);
    setError("");
    try {
      const data = await listDir(target);
      setListing(data);
      setPath(data.is_dir ? data.path : target);
      if (!data.is_dir) {
        const content = await readFile(target);
        setSelected(data.entries[0] ?? null);
        setFile(content);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "目录读取失败");
      setListing(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void open(ROOTS[0].path);
  }, [open]);

  const entries = useMemo(() => {
    if (!listing) return [];
    const q = filter.trim().toLowerCase();
    return q ? listing.entries.filter((e) => e.name.toLowerCase().includes(q)) : listing.entries;
  }, [listing, filter]);

  async function activate(entry: FsEntry) {
    setSelected(entry);
    if (entry.is_dir) {
      setFile(null);
      await open(entry.path);
      return;
    }
    try {
      setFile(await readFile(entry.path));
    } catch (err) {
      toast(err instanceof Error ? err.message : "文件读取失败", true);
    }
  }

  async function download(entry: FsEntry) {
    try {
      saveBlob(await downloadFile(entry.path), entry.name);
    } catch (err) {
      toast(err instanceof Error ? err.message : "下载失败", true);
    }
  }

  async function remove(entry: FsEntry) {
    const ok = await confirm({
      title: `删除「${entry.name}」？`,
      text: entry.is_dir ? "目录会连同内部所有文件一并删除，无法撤销。" : "文件将被永久删除，无法撤销。",
      okText: "删除",
      tone: "danger",
    });
    if (!ok) return;
    try {
      await removePath(entry.path);
      toast("已删除");
      if (selected?.path === entry.path) {
        setSelected(null);
        setFile(null);
      }
      await open(listing?.path ?? ROOTS[0].path);
    } catch (err) {
      toast(err instanceof Error ? err.message : "删除失败", true);
    }
  }

  async function runCleanup() {
    const label = cleanScope === "both" ? "tmp 与 workspace" : cleanScope;
    const ok = await confirm({
      title: `清理 ${label}？`,
      text: "清理会删除目录内的临时文件；有任务正在运行或等待人工处理时后端会拒绝执行。",
      okText: "开始清理",
      tone: "danger",
    });
    if (!ok) return;
    try {
      const res = await cleanup(cleanScope);
      toast(`已清理 ${res.removed} 项`);
      await open(listing?.path ?? ROOTS[0].path);
    } catch (err) {
      toast(err instanceof Error ? err.message : "清理失败", true);
    }
  }

  const crumbs = (listing?.rel_path ?? "").split("/").filter(Boolean);
  const parent = parentOf(listing);

  return (
    <div className="min-h-0 flex-1 overflow-auto">
      <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-3 px-5 py-4">
        <header className="flex flex-wrap items-end gap-3">
          <div>
            <h2 className="text-[17px] font-semibold tracking-tight">工作空间</h2>
            <p className="mt-0.5 text-[11px] text-tx3">
              沙盒目录只读预览与清理；删除操作会连同子目录一起移除。
            </p>
          </div>
          <span className="flex-1" />
          <Segment
            value={cleanScope}
            onChange={(v) => setCleanScope(v)}
            options={[
              { value: "tmp", label: "tmp" },
              { value: "workspace", label: "workspace" },
              { value: "both", label: "全部" },
            ]}
          />
          <Button size="sm" onClick={() => void runCleanup()}>
            <Eraser size={13} strokeWidth={1.7} />
            清理临时文件
          </Button>
          <Button size="sm" onClick={() => void open(listing?.path ?? path)} disabled={loading}>
            <RefreshCw size={13} strokeWidth={1.7} className={loading ? "animate-spin" : undefined} />
            刷新
          </Button>
        </header>

        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-tx3">
          {ROOTS.map((root) => (
            <Button
              key={root.path}
              size="sm"
              variant={listing?.path === root.path ? "primary" : "outline"}
              onClick={() => void open(root.path)}
            >
              {root.label}
            </Button>
          ))}
          <span className="mx-1 h-3 w-px bg-line-strong" />
          <button
            type="button"
            className="rounded px-1 font-mono hover:text-tx"
            onClick={() => void open("/sandbox")}
          >
            /sandbox
          </button>
          {crumbs.map((c, i) => {
            const target = `/sandbox/${crumbs.slice(0, i + 1).join("/")}`;
            return (
              <span key={target} className="flex items-center gap-1">
                <span>/</span>
                <button
                  type="button"
                  className="rounded px-1 font-mono hover:text-tx"
                  onClick={() => void open(target)}
                >
                  {c}
                </button>
              </span>
            );
          })}
        </div>

        {error && (
          <p role="alert" className="rounded-md border border-danger/25 bg-danger/10 px-2.5 py-2 text-[11px] text-danger">
            {error}
          </p>
        )}

        <div className="flex items-center gap-2">
          {parent && (
            <Button size="sm" onClick={() => void open(parent)}>
              <ChevronLeft size={13} strokeWidth={1.7} />
              上一级
            </Button>
          )}
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="过滤当前目录…"
            className="max-w-[240px]"
            aria-label="过滤当前目录"
          />
          <span className="text-[10px] text-tx3">{entries.length} 项</span>
        </div>

        <div className="overflow-auto rounded-[9px] border border-line bg-panel">
          <table className="w-full table-fixed border-collapse text-left">
            <thead>
              <tr>
                <th className="h-8 w-[54%] border-b border-line bg-accent/5 px-3 text-[9.5px] font-semibold tracking-wide text-tx3">
                  名称
                </th>
                <th className="h-8 w-[14%] border-b border-line bg-accent/5 px-3 text-[9.5px] font-semibold tracking-wide text-tx3">
                  大小
                </th>
                <th className="h-8 w-[20%] border-b border-line bg-accent/5 px-3 text-[9.5px] font-semibold tracking-wide text-tx3">
                  修改时间
                </th>
                <th className="h-8 w-[12%] border-b border-line bg-accent/5 px-3 text-[9.5px] font-semibold tracking-wide text-tx3">
                  操作
                </th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr
                  key={entry.path}
                  className={`cursor-pointer border-b border-line last:border-0 hover:bg-accent/6 ${
                    selected?.path === entry.path ? "bg-accent/10" : ""
                  }`}
                  onClick={() => void activate(entry)}
                >
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-1.5">
                      {entry.is_dir ? (
                        <Folder size={14} strokeWidth={1.7} className="flex-none text-accent" />
                      ) : (
                        <FileIcon size={14} strokeWidth={1.7} className="flex-none text-tx3" />
                      )}
                      <span className="truncate text-[11.5px] text-tx" title={entry.name}>
                        {entry.name}
                      </span>
                    </span>
                  </td>
                  <td className="px-3 py-2 font-mono text-[10px] text-tx3">
                    {entry.is_dir ? "—" : fmtBytes(entry.size)}
                  </td>
                  <td className="px-3 py-2 font-mono text-[10px] text-tx3">
                    {fmtDay(entry.mtime)} {fmtTime(entry.mtime)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-0.5" onClick={(e) => e.stopPropagation()}>
                      {!entry.is_dir && (
                        <IconButton label={`下载 ${entry.name}`} onClick={() => void download(entry)}>
                          <Download size={13} strokeWidth={1.7} />
                        </IconButton>
                      )}
                      <IconButton
                        label={`删除 ${entry.name}`}
                        onClick={() => void remove(entry)}
                        className="hover:bg-danger/12 hover:text-danger"
                      >
                        <Trash2 size={13} strokeWidth={1.7} />
                      </IconButton>
                    </div>
                  </td>
                </tr>
              ))}
              {!entries.length && (
                <tr>
                  <td colSpan={4}>
                    {loading ? (
                      <div className="py-8 text-center text-[11px] text-tx3">正在读取目录…</div>
                    ) : (
                      <EmptyState
                        title={filter ? "没有匹配的文件" : "目录为空"}
                        desc={filter ? "试试清空过滤条件。" : "任务运行时会在 workspace / artifacts / tmp 下产生文件。"}
                      />
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Panel
          title="文件预览"
          extra={selected ? `${selected.name}${file ? ` · ${file.kind}` : " · 目录"}` : "选择左侧文件"}
          bodyClassName="p-0"
        >
          {selected?.is_dir ? (
            <div className="px-3 py-4 text-[11px] text-tx3">目录不支持预览，点击左侧条目进入。</div>
          ) : file ? (
            <>
              {file.truncated && (
                <div className="border-b border-line bg-amber/8 px-2.5 py-1.5 text-[10px] text-amber">
                  文件较大，仅显示前 {fmtBytes(file.content.length)} 内容。
                </div>
              )}
              <PreviewBody file={file} />
            </>
          ) : (
            <div className="px-3 py-4 text-[11px] text-tx3">选择任意文本、JSON、HAR 或图片文件查看内容。</div>
          )}
        </Panel>
      </div>
      {confirmNode}
    </div>
  );
}
