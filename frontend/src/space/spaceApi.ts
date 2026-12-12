import { api, del, get, post } from "@/lib/api";

export interface FsEntry {
  name: string;
  path: string;
  rel_path: string;
  is_dir: boolean;
  size: number;
  mtime: number;
}

export interface FsListing {
  path: string;
  rel_path: string;
  parent_rel_path: string | null;
  is_dir: boolean;
  entries: FsEntry[];
}

export interface FsContent {
  kind: "text" | "image" | "binary";
  path: string;
  rel_path: string;
  name: string;
  ext: string;
  size: number;
  truncated: boolean;
  content: string;
  data_url?: string;
  mime_type?: string;
}

export const listDir = (path: string) =>
  get<FsListing>(`/api/sandbox/fs/list?path=${encodeURIComponent(path)}`);

export const readFile = (path: string) =>
  get<FsContent>(`/api/sandbox/fs/read?path=${encodeURIComponent(path)}`);

export const downloadFile = (path: string) =>
  api<Blob>(`/api/sandbox/fs/download?path=${encodeURIComponent(path)}`, { raw: true });

export const cleanup = (scope: "tmp" | "workspace" | "both") =>
  post<{ scope: string; removed: number }>("/api/sandbox/fs/cleanup", { scope, confirm: true });

export const removePath = (path: string) =>
  del<{ deleted: boolean; path: string; was_dir: boolean }>(
    `/api/sandbox/fs/delete?path=${encodeURIComponent(path)}`
  );
