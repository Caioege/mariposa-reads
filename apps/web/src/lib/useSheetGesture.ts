import { useCallback, useRef, useState } from 'react';
import { useScrollLock } from './scrollLock';

interface UseSheetGestureOptions {
  onClose: () => void;
  expandable?: boolean;
  initialExpanded?: boolean;
}

/**
 * Gesto suave de arrastar/expandir para Bottom Sheets mobile-first:
 * - Arrastar para cima no handle expande o sheet para quase tela cheia (98%)
 * - Rolar o conteúdo para baixo expande automaticamente
 * - Arrastar para baixo no topo recolhe ou fecha com animação elástica
 */
export function useSheetGesture({
  onClose,
  expandable = false,
  initialExpanded = false,
}: UseSheetGestureOptions) {
  useScrollLock(true);
  const [expanded, setExpanded] = useState(initialExpanded);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);

  const onDragStart = useCallback((clientY: number) => {
    startYRef.current = clientY;
    startTimeRef.current = Date.now();
    setDragging(true);
  }, []);

  const onDragMove = useCallback((clientY: number) => {
    if (startYRef.current === null) return;
    const delta = clientY - startYRef.current;
    if (delta > 0) {
      // Arrastar para baixo: acompanha o dedo com leve resistência após 180px
      const resisted = delta > 180 ? 180 + (delta - 180) * 0.35 : delta;
      setDragY(resisted);
    } else if (expandable && delta < 0) {
      // Arrastar para cima: feedback sutil antes de expandir
      setDragY(Math.max(-34, delta * 0.3));
    }
  }, [expandable]);

  const onDragEnd = useCallback(() => {
    if (startYRef.current === null) return;
    const elapsed = Math.max(1, Date.now() - startTimeRef.current);
    const currentDelta = dragY;
    const velocity = currentDelta / elapsed; // px/ms

    startYRef.current = null;
    setDragging(false);

    if (expandable && currentDelta < -18) {
      setExpanded(true);
      setDragY(0);
      return;
    }

    if (currentDelta > 96 || (currentDelta > 42 && velocity > 0.45)) {
      if (expandable && expanded && currentDelta < 185 && velocity < 0.7) {
        setExpanded(false);
        setDragY(0);
      } else {
        setDragY(420);
        window.setTimeout(onClose, 140);
      }
      return;
    }

    setDragY(0);
  }, [dragY, expandable, expanded, onClose]);

  const handleProps = {
    onPointerDown: (e: React.PointerEvent) => {
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      onDragStart(e.clientY);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (startYRef.current === null) return;
      onDragMove(e.clientY);
    },
    onPointerUp: () => onDragEnd(),
    onPointerCancel: () => onDragEnd(),
    onClick: () => {
      if (expandable && Math.abs(dragY) < 4) {
        setExpanded((v) => !v);
      }
    },
  };

  const onBodyScroll = useCallback(
    (e: React.UIEvent<HTMLElement>) => {
      if (!expandable) return;
      if (!expanded && e.currentTarget.scrollTop > 22) {
        setExpanded(true);
      }
    },
    [expandable, expanded],
  );

  const sheetStyle: React.CSSProperties = {
    transform: dragY !== 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
    transition: dragging
      ? 'none'
      : 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1), height 0.32s cubic-bezier(0.22, 1, 0.36, 1), max-height 0.32s cubic-bezier(0.22, 1, 0.36, 1), border-radius 0.28s ease',
  };

  return {
    expanded,
    setExpanded,
    dragging,
    dragY,
    handleProps,
    onBodyScroll,
    sheetStyle,
  };
}
