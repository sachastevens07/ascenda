/**
 * Runs something only after every dropdown menu has finished closing (29 November 2026).
 *
 * On iOS a new modal (a pop-up, a sheet) can't be presented while another modal is still
 * closing. Tapping "End workout" closed the dropdown and opened "Discard this session?" at the
 * same moment: the pop-up never appeared but still blocked every tap, so the app looked frozen.
 * AnchoredMenu registers itself here while it's on screen; showDialog and menu actions wait.
 */
let openMenus = 0;
const waiting: (() => void)[] = [];

export function menuShown(): () => void {
  openMenus += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    openMenus = Math.max(0, openMenus - 1);
    if (openMenus === 0 && waiting.length > 0) {
      const list = waiting.splice(0);
      // One more frame so the native modal has fully gone.
      setTimeout(() => list.forEach((run) => run()), 60);
    }
  };
}

export function afterMenusClosed(run: () => void): void {
  if (openMenus === 0) {
    run();
    return;
  }
  waiting.push(run);
}
