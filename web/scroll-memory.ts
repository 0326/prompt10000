interface ScrollMemory {
  key: string;
  y: number;
  extra?: number;
}

let memory: ScrollMemory | null = null;

export function rememberScroll(key: string, extra?: number): void {
  memory = {
    key,
    y: typeof window === "undefined" ? 0 : window.scrollY,
    extra,
  };
}

export function peekScroll(key: string, consume = false): ScrollMemory | null {
  if (!memory || memory.key !== key) return null;
  const value = memory;
  if (consume) memory = null;
  return value;
}

export function restoreScrollPosition(y: number): () => void {
  let secondFrame = 0;
  const firstFrame = window.requestAnimationFrame(() => {
    window.scrollTo(0, y);
    secondFrame = window.requestAnimationFrame(() => window.scrollTo(0, y));
  });
  return () => {
    window.cancelAnimationFrame(firstFrame);
    window.cancelAnimationFrame(secondFrame);
  };
}
