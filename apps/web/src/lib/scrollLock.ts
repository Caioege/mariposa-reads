import { useEffect } from 'react';

let lockCount = 0;
let touchStartX = 0;
let touchStartY = 0;
let savedAppScrollTop = 0;
let savedWindowScrollY = 0;

function onLockedScroll(e: Event) {
  const target = e.target;
  if (target instanceof HTMLElement && target.classList.contains('app-scroll')) {
    if (target.scrollTop !== savedAppScrollTop) {
      target.scrollTop = savedAppScrollTop;
    }
    return;
  }
  if (target === document || target === document.documentElement || target === document.body) {
    if (window.scrollY !== savedWindowScrollY) {
      window.scrollTo(0, savedWindowScrollY);
    }
  }
}

function isScrollableY(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  if (style.overflowY !== 'auto' && style.overflowY !== 'scroll') return false;
  return el.scrollHeight > el.clientHeight + 1;
}

function isScrollableX(el: HTMLElement): boolean {
  const style = window.getComputedStyle(el);
  if (style.overflowX !== 'auto' && style.overflowX !== 'scroll') return false;
  return el.scrollWidth > el.clientWidth + 1;
}

function findScrollableAncestorY(start: HTMLElement | null, boundary: HTMLElement): HTMLElement | null {
  let el: HTMLElement | null = start;
  while (el && el !== boundary.parentElement) {
    if (isScrollableY(el)) return el;
    if (el === boundary) break;
    el = el.parentElement;
  }
  return null;
}

function findScrollableAncestorX(start: HTMLElement | null, boundary: HTMLElement): HTMLElement | null {
  let el: HTMLElement | null = start;
  while (el && el !== boundary.parentElement) {
    if (isScrollableX(el)) return el;
    if (el === boundary) break;
    el = el.parentElement;
  }
  return null;
}

function onTouchStart(e: TouchEvent) {
  if (e.touches.length !== 1) return;
  touchStartX = e.touches[0].clientX;
  touchStartY = e.touches[0].clientY;
}

function onTouchMove(e: TouchEvent) {
  if (e.touches.length !== 1) return;
  const target = e.target as HTMLElement | null;
  if (!target) return;

  // Permite controles deslizantes (ex: progresso de páginas) e gestos de arrastar do handle
  if (
    target.closest('[data-allow-touch-drag]') ||
    target.closest('.sheet-drag-zone') ||
    target.closest('input[type="range"]')
  ) {
    return;
  }

  const sheetPanel = target.closest('.sheet-panel') as HTMLElement | null;
  if (!sheetPanel) {
    if (e.cancelable) e.preventDefault();
    return;
  }

  const currentX = e.touches[0].clientX;
  const currentY = e.touches[0].clientY;
  const dx = currentX - touchStartX;
  const dy = currentY - touchStartY;

  // Gesto horizontal dentro de faixa rolável (ex: série, chips, barra de ações)
  if (Math.abs(dx) > Math.abs(dy) && findScrollableAncestorX(target, sheetPanel)) {
    return;
  }

  const scrollable = findScrollableAncestorY(target, sheetPanel);
  if (!scrollable) {
    if (e.cancelable) e.preventDefault();
    return;
  }

  const atTop = scrollable.scrollTop <= 0;
  const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1;

  if ((dy > 0 && atTop) || (dy < 0 && atBottom)) {
    if (e.cancelable) e.preventDefault();
  }
}

function onWheel(e: WheelEvent) {
  const target = e.target as HTMLElement | null;
  if (!target) return;

  const sheetPanel = target.closest('.sheet-panel') as HTMLElement | null;
  if (!sheetPanel) {
    if (e.cancelable) e.preventDefault();
    return;
  }

  // Rolagem horizontal dentro do sheet
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && findScrollableAncestorX(target, sheetPanel)) {
    return;
  }

  if (e.deltaY === 0) return;

  const scrollable = findScrollableAncestorY(target, sheetPanel);
  if (!scrollable) {
    if (e.cancelable) e.preventDefault();
    return;
  }

  const atTop = scrollable.scrollTop <= 0;
  const atBottom = scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1;

  if ((e.deltaY < 0 && atTop) || (e.deltaY > 0 && atBottom)) {
    if (e.cancelable) e.preventDefault();
  }
}

function acquireScrollLock() {
  lockCount += 1;
  if (lockCount === 1) {
    const appScroll = document.querySelector('.app-scroll') as HTMLElement | null;
    savedAppScrollTop = appScroll ? appScroll.scrollTop : 0;
    savedWindowScrollY = window.scrollY;
    document.documentElement.classList.add('mariposa-scroll-locked');
    document.addEventListener('scroll', onLockedScroll, { capture: true, passive: true });
    document.addEventListener('touchstart', onTouchStart, { passive: true });
    document.addEventListener('touchmove', onTouchMove, { passive: false });
    document.addEventListener('wheel', onWheel, { passive: false });
  }
}

function releaseScrollLock() {
  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) {
    const restoreTop = savedAppScrollTop;
    const restoreWinY = savedWindowScrollY;
    document.removeEventListener('scroll', onLockedScroll, { capture: true });
    document.removeEventListener('touchstart', onTouchStart);
    document.removeEventListener('touchmove', onTouchMove);
    document.removeEventListener('wheel', onWheel);
    document.documentElement.classList.remove('mariposa-scroll-locked');
    const restore = () => {
      if (lockCount !== 0) return;
      const appScroll = document.querySelector('.app-scroll') as HTMLElement | null;
      if (appScroll && appScroll.scrollTop !== restoreTop) {
        appScroll.scrollTop = restoreTop;
      }
      if (window.scrollY !== restoreWinY) {
        window.scrollTo(0, restoreWinY);
      }
    };
    restore();
    window.requestAnimationFrame(restore);
    window.setTimeout(restore, 40);
  }
}

/**
 * Bloqueia a rolagem do fundo enquanto qualquer bottom sheet ou modal estiver aberto.
 * Usa contagem de referências para suportar overlays aninhados (ex: livro -> lightbox).
 */
export function useScrollLock(active = true): void {
  useEffect(() => {
    if (!active) return;
    acquireScrollLock();
    return () => {
      releaseScrollLock();
    };
  }, [active]);
}
