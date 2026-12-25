// Sticks do not count as activity, so a screen may go dark in the middle of a salute. This keeps it on while somebody is at work.
let want = false, lock: WakeLockSentinel | null = null, asking = false;
export async function awake(on: boolean) {
  want = on; if (!on) { const l = lock; lock = null; await l?.release().catch(() => {}); return; }
  if (lock || asking || !('wakeLock' in navigator)) return; asking = true;
  // The browser takes the lock back whenever the page is hidden. Going on after the pause asks again.
  try { const l = await navigator.wakeLock.request('screen'); if (want) { lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } else await l.release(); } catch { /* refused, for example on a low battery */ } finally { asking = false; }
}
