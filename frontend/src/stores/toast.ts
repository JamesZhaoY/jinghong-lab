import { create } from "zustand";

interface ToastState {
  message: string;
  error: boolean;
  seq: number;
  show: (message: string, error?: boolean) => void;
}

let timer: number | undefined;

export const useToast = create<ToastState>((set) => ({
  message: "",
  error: false,
  seq: 0,
  show: (message, error = false) => {
    set((s) => ({ message, error, seq: s.seq + 1 }));
    if (timer) window.clearTimeout(timer);
    timer = window.setTimeout(() => set((s) => ({ ...s, message: "" })), 2600);
  },
}));

export const toast = (message: string, error = false) => useToast.getState().show(message, error);
