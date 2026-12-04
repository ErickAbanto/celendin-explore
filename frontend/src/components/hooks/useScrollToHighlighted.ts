import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import type { FlatList, ScrollView } from 'react-native';

export function useScrollToHighlighted(
  deps: readonly unknown[] = [],
  offsetY = 12
) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const yMapRef = useRef<Record<string, number>>({});
  const [pendingTargetId, setPendingTargetId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightedId) return undefined;
    const timer = setTimeout(() => setHighlightedId(null), 2800);
    return () => clearTimeout(timer);
  }, [highlightedId]);

  useEffect(() => {
    if (!pendingTargetId) return undefined;
    const y = yMapRef.current[pendingTargetId];
    if (typeof y !== 'number') return undefined;
    const timer = setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: Math.max(0, y - offsetY),
        animated: true,
      });
      setPendingTargetId(null);
    }, 80);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingTargetId, offsetY, ...deps]);

  const registerItemY = useCallback(
    (id: string, y: number) => {
      yMapRef.current[id] = y;
      if (pendingTargetId === id) {
        setTimeout(() => {
          scrollRef.current?.scrollTo({
            y: Math.max(0, y - offsetY),
            animated: true,
          });
          setPendingTargetId(null);
        }, 80);
      }
    },
    [pendingTargetId, offsetY]
  );

  const resetYMap = useCallback(() => {
    yMapRef.current = {};
  }, []);

  const clearHighlight = useCallback(() => {
    setPendingTargetId(null);
    setHighlightedId(null);
  }, []);

  return {
    scrollRef,
    pendingTargetId,
    setPendingTargetId,
    highlightedId,
    setHighlightedId,
    registerItemY,
    resetYMap,
    clearHighlight,
  };
}

export function useFlatListScrollToHighlighted<T extends { id: string }>(
  items: readonly T[]
) {
  const flatListRef = useRef<FlatList<T> | null>(null);
  const retryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pendingTargetId, setPendingTargetId] = useState<string | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  useEffect(() => {
    if (!highlightedId) return undefined;
    const timer = setTimeout(() => setHighlightedId(null), 2800);
    return () => clearTimeout(timer);
  }, [highlightedId]);

  useEffect(() => {
    if (!pendingTargetId) return undefined;
    const index = items.findIndex((item) => item.id === pendingTargetId);
    if (index < 0) return undefined;

    const timer = setTimeout(() => {
      flatListRef.current?.scrollToIndex({
        index,
        animated: true,
        viewPosition: 0.1,
      });
      setPendingTargetId(null);
    }, 80);

    return () => clearTimeout(timer);
  }, [pendingTargetId, items]);

  useEffect(() => {
    return () => {
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const handleScrollToIndexFailed = useCallback(
    (info: { index: number; averageItemLength: number }) => {
      flatListRef.current?.scrollToOffset({
        offset: info.averageItemLength * info.index,
        animated: true,
      });
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
      retryTimerRef.current = setTimeout(() => {
        flatListRef.current?.scrollToIndex({
          index: info.index,
          animated: true,
          viewPosition: 0.1,
        });
      }, 120);
    },
    []
  );

  const clearHighlight = useCallback(() => {
    setPendingTargetId(null);
    setHighlightedId(null);
  }, []);

  return {
    flatListRef,
    setPendingTargetId,
    highlightedId,
    setHighlightedId,
    handleScrollToIndexFailed,
    clearHighlight,
  };
}
