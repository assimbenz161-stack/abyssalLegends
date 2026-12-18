/**
 * Utility to request full screen on user interaction when supported by the browser.
 * Safely ignores errors in iframe sandbox environments.
 */
export async function enterFullscreenOnPlay(): Promise<void> {
  if (typeof document === 'undefined') return;

  try {
    if (document.fullscreenElement) return;

    const docEl = document.documentElement as HTMLElement & {
      webkitRequestFullscreen?: () => Promise<void>;
      mozRequestFullScreen?: () => Promise<void>;
      msRequestFullscreen?: () => Promise<void>;
    };

    if (typeof docEl.requestFullscreen === 'function') {
      await docEl.requestFullscreen().catch(() => {});
    } else if (typeof docEl.webkitRequestFullscreen === 'function') {
      await docEl.webkitRequestFullscreen().catch?.(() => {});
    } else if (typeof docEl.mozRequestFullScreen === 'function') {
      await docEl.mozRequestFullScreen().catch?.(() => {});
    } else if (typeof docEl.msRequestFullscreen === 'function') {
      await docEl.msRequestFullscreen().catch?.(() => {});
    }
  } catch {
    // Gracefully ignore iframe permission errors or browser security restrictions
  }
}
