/**
 * Safely requests fullscreen mode when starting gameplay, ignoring browser or iframe rejections.
 */
export function enterFullscreenOnPlay(): void {
  if (typeof document === 'undefined') return;
  try {
    if (document.fullscreenElement) return;
    const root = document.documentElement;
    if (typeof root.requestFullscreen === 'function') {
      const result = root.requestFullscreen();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    }
  } catch {
    // Fullscreen may be blocked inside embedded iframes or without a direct user gesture.
  }
}
