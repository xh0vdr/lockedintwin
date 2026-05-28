import { useEffect, useRef, useState } from "react";

/**
 * Simple pull-to-refresh for the document body.
 * Triggers `onRefresh` when user pulls down from scroll-top by more than `threshold` px.
 */
export function usePullToRefresh(onRefresh: () => Promise<unknown> | unknown, threshold = 70) {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startY = useRef<number | null>(null);
  const activeRef = useRef(false);

  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (window.scrollY > 4) return;
      startY.current = e.touches[0].clientY;
      activeRef.current = true;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!activeRef.current || startY.current == null) return;
      const dy = e.touches[0].clientY - startY.current;
      if (dy <= 0) {
        setPull(0);
        return;
      }
      // Resistance
      const eased = Math.min(120, dy * 0.55);
      setPull(eased);
    };
    const onTouchEnd = async () => {
      if (!activeRef.current) return;
      const reached = pull >= threshold;
      activeRef.current = false;
      startY.current = null;
      if (reached && !refreshing) {
        setRefreshing(true);
        setPull(56);
        try {
          await onRefresh();
        } finally {
          setRefreshing(false);
          setPull(0);
        }
      } else {
        setPull(0);
      }
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [pull, refreshing, threshold, onRefresh]);

  return { pull, refreshing };
}
