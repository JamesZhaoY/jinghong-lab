import { useEffect, useRef, useState } from "react";
import { useUi } from "@/stores/ui";

/**
 * 视觉辅助开关的状态图标（本地实现，无额外依赖）。
 *
 * - 关闭：一条静止的闭眼弧线（眼睑下垂），带两点睫毛细痕；
 * - 开启：整只眼睁开，每 2.8~5.4 秒眨一次，其中约三成概率连眨两下；
 *   闭眼时眼廓与瞳孔一起压扁、同时淡入闭眼弧线，看起来是真的「合上」而不是「眼珠消失」；
 *   两次眨眼之间瞳孔会轻微游移（±1px），像在工作。
 *
 * 因为运行镜像离线、不引入新 npm 包，所以没有用 lucide-animated 之类的现成组件，
 * 只用 SVG + CSS transform 过渡；`motion === "reduced"` 时完全静止。
 */
export function BlinkingEye({
  open,
  size = 13,
  className = "",
}: {
  open: boolean;
  size?: number;
  className?: string;
}) {
  const reduced = useUi((s) => s.motion) === "reduced";
  const [shut, setShut] = useState(false);
  const [look, setLook] = useState({ x: 0, y: 0 });
  const timers = useRef<number[]>([]);

  useEffect(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (!open || reduced) {
      setShut(false);
      setLook({ x: 0, y: 0 });
      return;
    }

    let alive = true;
    const later = (fn: () => void, ms: number) => {
      timers.current.push(window.setTimeout(() => alive && fn(), ms));
    };

    const blinkOnce = (after: () => void) => {
      setShut(true);
      later(() => {
        setShut(false);
        after();
      }, 110);
    };

    const loop = () => {
      later(() => {
        if (!alive) return;
        setLook({
          x: Math.round((Math.random() - 0.5) * 2),
          y: Math.round((Math.random() - 0.5) * 1.4),
        });
        const double = Math.random() < 0.3;
        blinkOnce(() => (double ? blinkOnce(loop) : loop()));
      }, 2800 + Math.random() * 2600);
    };

    loop();
    return () => {
      alive = false;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
    };
  }, [open, reduced]);

  const closed = !open || shut;
  const squeeze = shut && open && !reduced ? 0.08 : 1;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {open && (
        <g
          style={{
            transform: `translateY(${look.y * 0.5}px) scaleY(${squeeze})`,
            transformOrigin: "12px 12px",
            opacity: shut ? 0 : 1,
            transition: shut
              ? "transform 70ms ease-in, opacity 70ms ease-in"
              : "transform 150ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 90ms ease-out",
          }}
        >
          <path d="M2.5 12S6 5.6 12 5.6 21.5 12 21.5 12 18 18.4 12 18.4 2.5 12 2.5 12Z" />
          <g transform={`translate(${look.x} ${look.y})`}>
            <circle cx="12" cy="12" r="3.1" fill="currentColor" stroke="none" />
          </g>
        </g>
      )}
      <g
        style={{
          opacity: closed ? 1 : 0,
          transition: "opacity 90ms ease-out",
        }}
      >
        <path d="M3.6 13.3c3.1 1.9 5.7 2.7 8.4 2.7s5.3-.8 8.4-2.7" />
        <path d="M6.1 16.3l-1 1.5M12 17.6v1.7M17.9 16.3l1 1.5" strokeWidth={1.3} opacity={0.55} />
      </g>
    </svg>
  );
}
