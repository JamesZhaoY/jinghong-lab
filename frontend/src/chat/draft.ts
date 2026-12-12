import { create } from "zustand";

interface DraftState {
  text: string;
  setText: (t: string) => void;
  fill: (t: string) => void;
  clear: () => void;
}

export const useDraft = create<DraftState>((set) => ({
  text: "",
  setText: (text) => set({ text }),
  fill: (text) => set({ text }),
  clear: () => set({ text: "" }),
}));
