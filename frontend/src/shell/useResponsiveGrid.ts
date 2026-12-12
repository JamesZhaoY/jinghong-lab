import { useEffect } from "react";
import { useUi } from "@/stores/ui";

/**
 * App 自己按 sidebarWidth / inspectorOpen 计算列宽。
 * 这里只处理 App 管不到的移动端细节：底部导航需要留出占位高度。
 * 不再覆写 gridTemplateColumns，否则会把检查器那一列一起抹掉。
 */
export function useResponsiveGrid() {
  const view = useUi((s) => s.view);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>("#root > div");
    if (!root) return;

    const apply = () => {
      const compact = window.matchMedia("(max-width: 720px)").matches;
      root.style.gridTemplateRows = compact ? "1fr 54px" : "100vh";
      root.style.paddingBottom = compact ? "54px" : "";
    };

    apply();
    const mq = window.matchMedia("(max-width: 720px)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [view]);
}
