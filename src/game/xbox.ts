import { useEffect, useState } from 'react';
import { audio } from './audio';

/**
 * Xbox / TV mode.
 *
 * - Turns on automatically for an Xbox browser (user agent), with `?xbox=1` / `#xbox`,
 *   or when a controller is connected. The choice is saved on the device.
 * - Gamepad: left stick / D-pad moves the highlight, A selects (or holds to focus and
 *   releases to throw during a game), B goes back, LB/RB switch tabs, Start pauses.
 * - Arrow keys + Enter/Esc do the same job when a keyboard is plugged into the console.
 * - The shooting itself lives in Dartboard3D; this module only handles menus and focus.
 */
export interface XboxSnapshot {
  mode: boolean;
  padConnected: boolean;
  padId: string;
  /** True while the player is throwing (or in a live mini-game): menu navigation is off. */
  navSuppressed: boolean;
}

type Dir = 'up' | 'down' | 'left' | 'right';

const STORAGE_KEY = 'ap27.xboxMode';
const FOCUSABLE = [
  'button:not([disabled])',
  'a[href]',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

let snapshot: XboxSnapshot = { mode: false, padConnected: false, padId: '', navSuppressed: false };
const listeners = new Set<() => void>();
let started = false;
let dirLatched: Dir | null = null;
let nextRepeatAt = 0;
const pressed: boolean[] = [];
let prevAny = false;

function emit(patch: Partial<XboxSnapshot>) {
  snapshot = { ...snapshot, ...patch };
  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('xbox-on', snapshot.mode);
    document.body.classList.toggle('xbox-on', snapshot.mode);
  }
  listeners.forEach((l) => l());
}

export function getXbox(): XboxSnapshot {
  return snapshot;
}

export function isXboxMode(): boolean {
  return snapshot.mode;
}

/** First connected controller, if the browser exposes one. */
export function getActivePad(): Gamepad | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return null;
  try {
    const pads = navigator.getGamepads();
    for (let i = 0; i < pads.length; i += 1) {
      const p = pads[i];
      if (p && p.connected) return p;
    }
  } catch {
    /* ignore */
  }
  return null;
}

// ---------------- focus helpers ----------------

function isVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const cs = window.getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) return false;
  if (el.closest('[hidden]')) return false;
  return true;
}

function queryFocusable(root: ParentNode): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => isVisible(el) && !el.hasAttribute('data-gp-skip'),
  );
}

/** Topmost open dialog (pause card, results, player picker, party intro/result). */
function overlayScope(): HTMLElement | null {
  const overlays = Array.from(document.querySelectorAll<HTMLElement>('.modal-backdrop, .results-overlay')).filter((el) =>
    isVisible(el),
  );
  return overlays.length ? overlays[overlays.length - 1] : null;
}

function clearGpFocus() {
  document.querySelectorAll('.gp-focus').forEach((el) => el.classList.remove('gp-focus'));
}

function focusElement(el: HTMLElement) {
  document.querySelectorAll('.gp-focus').forEach((n) => {
    if (n !== el) n.classList.remove('gp-focus');
  });
  el.classList.add('gp-focus');
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
  try {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'auto' });
  } catch {
    /* ignore */
  }
}

/** True while the player is throwing darts: the pad belongs to the board, not the menus. */
export function setNavSuppressed(v: boolean) {
  if (snapshot.navSuppressed === v) return;
  emit({ navSuppressed: v });
  if (v) {
    dirLatched = null;
    clearGpFocus();
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) active.blur();
  }
}

/** Put the highlight back on the best control for the current screen or dialog. */
export function resetXboxFocus() {
  if (!snapshot.mode) return;
  window.requestAnimationFrame(() => {
    if (!snapshot.mode || snapshot.navSuppressed) return;
    const scope = overlayScope();
    let target: HTMLElement | undefined;
    if (scope) {
      const list = queryFocusable(scope);
      target = list.find((el) => el.hasAttribute('data-gp-default')) ?? list[0];
    } else {
      const main = document.querySelector<HTMLElement>('.app-main');
      const list = main ? queryFocusable(main) : [];
      target =
        list.find((el) => el.hasAttribute('data-gp-default')) ??
        list[0] ??
        queryFocusable(document).find((el) => el.hasAttribute('data-gp-default')) ??
        queryFocusable(document)[0];
    }
    if (target) focusElement(target);
  });
}

function moveFocus(dir: Dir): boolean {
  const scope = overlayScope();
  const items = queryFocusable(scope ?? document);
  if (!items.length) return false;
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (!active || !items.includes(active)) {
    const target = items.find((el) => el.hasAttribute('data-gp-default')) ?? items[0];
    focusElement(target);
    return true;
  }
  const cr = active.getBoundingClientRect();
  const cx = cr.left + cr.width / 2;
  const cy = cr.top + cr.height / 2;
  const horizontal = dir === 'left' || dir === 'right';

  const pick = (cone: number | null): HTMLElement | null => {
    let best: HTMLElement | null = null;
    let bestScore = Infinity;
    for (const el of items) {
      if (el === active) continue;
      const r = el.getBoundingClientRect();
      const dx = r.left + r.width / 2 - cx;
      const dy = r.top + r.height / 2 - cy;
      const primary = dir === 'left' ? -dx : dir === 'right' ? dx : dir === 'up' ? -dy : dy;
      if (primary <= 4) continue;
      const secondary = horizontal ? Math.abs(dy) : Math.abs(dx);
      if (cone !== null && secondary > primary * cone + 70) continue;
      const score = primary + secondary * (cone === null ? 2.2 : 1.55);
      if (score < bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  };

  const target = pick(2.4) ?? pick(null);
  if (!target) return false;
  focusElement(target);
  return true;
}

function cycleTab(delta: number) {
  if (overlayScope()) return;
  const groups = ['.cz-nav-item', '[role="tab"]'];
  let tabs: HTMLElement[] = [];
  for (const sel of groups) {
    const els = Array.from(document.querySelectorAll<HTMLElement>(sel)).filter((el) => isVisible(el));
    if (els.length > 1) {
      tabs = els;
      break;
    }
  }
  if (!tabs.length) return;
  const activeIdx = tabs.findIndex(
    (el) => el.classList.contains('is-active') || el.getAttribute('aria-selected') === 'true',
  );
  const base = activeIdx >= 0 ? activeIdx : tabs.findIndex((el) => el === document.activeElement);
  const next = (Math.max(0, base) + delta + tabs.length) % tabs.length;
  tabs[next].click();
  window.requestAnimationFrame(() => {
    const again = tabs[next];
    if (again && again.isConnected) focusElement(again);
  });
}

function handleBack() {
  const scope = overlayScope();
  if (scope) {
    const back = scope.querySelector<HTMLElement>('[data-gp-back]');
    if (back) back.click();
    return;
  }
  if (snapshot.navSuppressed) return;
  window.dispatchEvent(new CustomEvent('xbox-back'));
}

function handleSelect() {
  const scope = overlayScope();
  const items = queryFocusable(scope ?? document);
  const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  if (active && active !== document.body && items.includes(active)) {
    active.click();
  } else {
    resetXboxFocus();
  }
}

// ---------------- mode switching ----------------

export function setXboxMode(on: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, on ? '1' : '0');
  } catch {
    /* private mode */
  }
  emit({ mode: on });
  if (on) {
    resetXboxFocus();
  } else {
    clearGpFocus();
    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) active.blur();
  }
}

export function toggleXboxMode(): boolean {
  setXboxMode(!snapshot.mode);
  return snapshot.mode;
}

// ---------------- keyboard as a controller ----------------

function onKeyNav(ev: KeyboardEvent) {
  if (!snapshot.mode) return;
  const t = ev.target as HTMLElement | null;
  const tag = t?.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return;
  if (ev.key === 'Escape') {
    handleBack();
    return;
  }
  if (snapshot.navSuppressed) return;
  const map: Record<string, Dir> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  const dir = map[ev.key];
  if (dir && moveFocus(dir)) ev.preventDefault();
}

// ---------------- gamepad loop ----------------

function poll() {
  window.requestAnimationFrame(poll);
  const pad = getActivePad();
  if (pad && !snapshot.padConnected) emit({ padConnected: true, padId: pad.id });
  if (!pad && snapshot.padConnected) emit({ padConnected: false, padId: '' });
  if (!pad) {
    dirLatched = null;
    prevAny = false;
    return;
  }

  const buttons = pad.buttons;
  const down = (i: number) => Boolean(buttons[i] && buttons[i].pressed);
  const edge = (i: number) => {
    const cur = down(i);
    const was = pressed[i] ?? false;
    pressed[i] = cur;
    return cur && !was;
  };

  const eA = edge(0);
  const eB = edge(1);
  const eLB = edge(4);
  const eRB = edge(5);
  const eStart = edge(9);
  const dLeft = edge(12);
  const dRight = edge(13);
  const dUp = edge(14);
  const dDown = edge(15);

  const any = buttons.some((b) => b && b.pressed);
  if (any && !prevAny) {
    // A controller press counts as a user gesture, so audio is allowed to start.
    audio.init();
    audio.resume();
  }
  prevAny = any;

  if (!snapshot.mode) return;

  const now = performance.now();
  if (eStart) window.dispatchEvent(new CustomEvent('xbox-start'));
  if (eB) handleBack();

  if (snapshot.navSuppressed) {
    dirLatched = null;
    return;
  }

  if (eLB) cycleTab(-1);
  if (eRB) cycleTab(1);

  const ax = pad.axes[0] ?? 0;
  const ay = pad.axes[1] ?? 0;
  let dir: Dir | null = null;
  if (dLeft || ax < -0.55) dir = 'left';
  else if (dRight || ax > 0.55) dir = 'right';
  else if (dUp || ay < -0.55) dir = 'up';
  else if (dDown || ay > 0.55) dir = 'down';

  if (dir) {
    if (dir !== dirLatched) {
      dirLatched = dir;
      nextRepeatAt = now + 380;
      moveFocus(dir);
    } else if (now >= nextRepeatAt) {
      nextRepeatAt = now + 130;
      moveFocus(dir);
    }
  } else {
    dirLatched = null;
  }

  if (eA) handleSelect();
}

export function initXbox() {
  if (started || typeof window === 'undefined') return;
  started = true;

  let mode = false;
  let pad = getActivePad();
  try {
    const params = new URLSearchParams(window.location.search);
    const flag = (params.get('xbox') ?? '').toLowerCase();
    const hash = window.location.hash.toLowerCase();
    const saved = window.localStorage.getItem(STORAGE_KEY);
    const uaXbox = /xbox/i.test(navigator.userAgent || '');
    if (flag === '1' || flag === 'on' || hash === '#xbox') mode = true;
    else if (flag === '0' || flag === 'off' || hash === '#phone') mode = false;
    else if (uaXbox) mode = true;
    else mode = saved === '1';
  } catch {
    mode = false;
  }
  emit({ mode, padConnected: Boolean(pad), padId: pad?.id ?? '' });

  window.addEventListener('gamepadconnected', () => {
    pad = getActivePad();
    emit({ padConnected: Boolean(pad), padId: pad?.id ?? '' });
    // Plugging in a pad turns the console layout on, unless the player chose otherwise.
    let saved: string | null = null;
    try {
      saved = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    if (!snapshot.mode && saved !== '0') setXboxMode(true);
  });
  window.addEventListener('gamepaddisconnected', () => {
    pad = getActivePad();
    emit({ padConnected: Boolean(pad), padId: pad?.id ?? '' });
  });

  window.addEventListener('pointerdown', clearGpFocus, true);
  window.addEventListener('keydown', onKeyNav);

  // A dialog opening (player picker, party card, results) moves the highlight into it.
  const mo = new MutationObserver((records) => {
    if (!snapshot.mode || snapshot.navSuppressed) return;
    for (const rec of records) {
      for (const node of Array.from(rec.addedNodes)) {
        if (
          node instanceof HTMLElement &&
          (node.matches('.modal-backdrop, .results-overlay') ||
            node.querySelector('.modal-backdrop, .results-overlay'))
        ) {
          resetXboxFocus();
          return;
        }
      }
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });

  window.requestAnimationFrame(poll);
}

// ---------------- React hook ----------------

export function useXbox(): XboxSnapshot {
  const [snap, setSnap] = useState<XboxSnapshot>(() => snapshot);
  useEffect(() => {
    initXbox();
    const cb = () => setSnap({ ...snapshot });
    listeners.add(cb);
    cb();
    return () => {
      listeners.delete(cb);
    };
  }, []);
  return snap;
}
