import { useEffect, useState } from "react";
import { useUi } from "@/stores/ui";

export function useGlobalHotkeys() {
  const toggleSidebar = useUi((s) => s.toggleSidebar);
  const toggleTheme = useUi((s) => s.toggleTheme);
  const setPaletteOpen = useUi((s) => s.setPaletteOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const meta = e.metaKey || e.ctrlKey;
      if (!meta) return;
      const key = e.key.toLowerCase();
      if (key === "k") {
        e.preventDefault();
        setPaletteOpen(true);
      } else if (key === "b") {
        e.preventDefault();
        toggleSidebar();
      } else if (key === "j") {
        e.preventDefault();
        toggleTheme();
      } else if (key === "f") {
        if (document.documentElement.dataset.view !== "chat") return;
        e.preventDefault();
        window.dispatchEvent(new CustomEvent("jh:find"));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [toggleSidebar, toggleTheme, setPaletteOpen]);
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() =>
    typeof window === "undefined" ? false : window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}
