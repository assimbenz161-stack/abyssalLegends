export function enterFullscreenOnPlay(): void {
  if (typeof document === 'undefined') return;
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void;
  };
  if (document.fullscreenElement) return;
  try {
    const req = el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.();
    if (req && typeof (req as Promise<void>).catch === 'function') {
      (req as Promise<void>).catch(() => {
        // Ignore fullscreen rejection in embedded preview iframes or restricted contexts
      });
    }
  } catch {
    // Ignore unsupported environments
  }
}
