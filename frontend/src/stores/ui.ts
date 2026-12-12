import { create } from "zustand";

export type ViewName =
  | "home" | "chat" | "space" | "vault" | "docs" | "review" | "mail" | "settings";

const THEME_KEY = "awb.theme";
const MOTION_KEY = "jh.motion";

export type MotionMode = "auto" | "reduced";

interface UiState {
  view: ViewName;
  theme: "dark" | "light";
  motion: MotionMode;
  sidebarOpen: boolean;
  sidebarWidth: number;
  inspectorOpen: boolean;
  stageOpen: boolean;
  paletteOpen: boolean;
  banner: string | null;
  activeRunId: string;
  paneRunIds: string[];
  setView: (v: ViewName) => void;
  toggleTheme: () => void;
  setMotion: (m: MotionMode) => void;
  toggleSidebar: () => void;
  setSidebarWidth: (px: number) => void;
  toggleInspector: () => void;
  setStageOpen: (open: boolean) => void;
  setPaletteOpen: (open: boolean) => void;
  setBanner: (text: string | null) => void;
  openRun: (runId: string) => void;
  addPane: (runId?: string) => void;
  closePane: (index: number) => void;
}

function readTheme(): "dark" | "light" {
  try {
    const t = localStorage.getItem(THEME_KEY);
    if (t === "light" || t === "dark") return t;
  } catch {
    /* ignore */
  }
  return "dark";
}

function readMotion(): MotionMode {
  try {
    return localStorage.getItem(MOTION_KEY) === "reduced" ? "reduced" : "auto";
  } catch {
    return "auto";
  }
}

function applyTheme(theme: "dark" | "light") {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* ignore */
  }
}

function applyMotion(mode: MotionMode) {
  document.documentElement.dataset.motion = mode === "reduced" ? "reduced" : "";
  try {
    localStorage.setItem(MOTION_KEY, mode);
  } catch {
    /* ignore */
  }
}

applyTheme(readTheme());
applyMotion(readMotion());

export const MAX_PANES = 6;

export const useUi = create<UiState>((set, get) => ({
  view: "chat",
  theme: readTheme(),
  motion: readMotion(),
  sidebarOpen: true,
  sidebarWidth: 264,
  inspectorOpen: true,
  stageOpen: false,
  paletteOpen: false,
  banner: null,
  activeRunId: "",
  paneRunIds: [],
  setView: (view) => set({ view }),
  toggleTheme: () => {
    const theme = get().theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    set({ theme });
  },
  setMotion: (motion) => {
    applyMotion(motion);
    set({ motion });
  },
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarWidth: (px) => set({ sidebarWidth: Math.min(420, Math.max(208, px)) }),
  toggleInspector: () => set((s) => ({ inspectorOpen: !s.inspectorOpen })),
  setStageOpen: (stageOpen) => set({ stageOpen }),
  setPaletteOpen: (paletteOpen) => set({ paletteOpen }),
  setBanner: (banner) => set({ banner }),
  openRun: (activeRunId) => set({ activeRunId, view: "chat" }),
  addPane: (runId = "") =>
    set((s) => (s.paneRunIds.length + 1 >= MAX_PANES ? s : { paneRunIds: [...s.paneRunIds, runId] })),
  closePane: (index) => set((s) => ({ paneRunIds: s.paneRunIds.filter((_, i) => i !== index) })),
}));
