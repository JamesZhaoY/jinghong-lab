export const DEMO =
  (typeof window !== "undefined" && Boolean((window as any).__DEMO_MODE__)) ||
  (typeof __DEMO__ !== "undefined" && __DEMO__) ||
  Boolean((window as any).__demoFetch);

declare const __DEMO__: boolean;
