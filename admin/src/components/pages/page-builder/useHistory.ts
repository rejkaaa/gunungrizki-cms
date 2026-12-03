import { useCallback, useEffect, useRef, useState } from "react";
import type { PageLayoutEditorData } from "@/features/pages/page-layout";

type HistoryMode = "instant" | "debounced";

export function usePageHistory(
  value: PageLayoutEditorData,
  onChange: (value: PageLayoutEditorData) => void,
) {
  const currentRef = useRef(value);
  const onChangeRef = useRef(onChange);
  const pastRef = useRef<PageLayoutEditorData[]>([]);
  const futureRef = useRef<PageLayoutEditorData[]>([]);
  const pendingBaseRef = useRef<PageLayoutEditorData | null>(null);
  const transactionBaseRef = useRef<PageLayoutEditorData | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [, setRevision] = useState(0);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    currentRef.current = value;
  }, [value]);

  const refresh = useCallback(() => setRevision((revision) => revision + 1), []);

  const flushPending = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = null;
    const base = pendingBaseRef.current;
    if (!base) return;
    pastRef.current = [...pastRef.current, base].slice(-100);
    futureRef.current = [];
    pendingBaseRef.current = null;
    refresh();
  }, [refresh]);

  const beginTransaction = useCallback(() => {
    if (transactionBaseRef.current) return;
    flushPending();
    transactionBaseRef.current = structuredClone(currentRef.current);
  }, [flushPending]);

  const endTransaction = useCallback(() => {
    const base = transactionBaseRef.current;
    if (!base) return;
    transactionBaseRef.current = null;
    if (JSON.stringify(base) === JSON.stringify(currentRef.current)) return;
    pastRef.current = [...pastRef.current, base].slice(-100);
    futureRef.current = [];
    refresh();
  }, [refresh]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const applyChange = useCallback(
    (next: PageLayoutEditorData, mode: HistoryMode = "debounced") => {
      const current = currentRef.current;
      if (JSON.stringify(current) === JSON.stringify(next)) return;

      if (transactionBaseRef.current) {
        currentRef.current = next;
        onChangeRef.current(next);
        return;
      }

      if (mode === "debounced") {
        if (!pendingBaseRef.current) {
          pendingBaseRef.current = structuredClone(current);
        }
        currentRef.current = next;
        onChangeRef.current(next);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(flushPending, 350);
        return;
      }

      flushPending();
      pastRef.current = [...pastRef.current, structuredClone(current)].slice(-100);
      futureRef.current = [];
      currentRef.current = next;
      onChangeRef.current(next);
      refresh();
    },
    [flushPending, refresh],
  );

  const undo = useCallback(() => {
    endTransaction();
    flushPending();
    const target = pastRef.current.at(-1);
    if (!target) return;
    pastRef.current = pastRef.current.slice(0, -1);
    futureRef.current = [...futureRef.current, structuredClone(currentRef.current)];
    const restored = structuredClone(target);
    currentRef.current = restored;
    onChangeRef.current(restored);
    refresh();
  }, [endTransaction, flushPending, refresh]);

  const redo = useCallback(() => {
    endTransaction();
    flushPending();
    const target = futureRef.current.at(-1);
    if (!target) return;
    futureRef.current = futureRef.current.slice(0, -1);
    pastRef.current = [...pastRef.current, structuredClone(currentRef.current)].slice(-100);
    const restored = structuredClone(target);
    currentRef.current = restored;
    onChangeRef.current(restored);
    refresh();
  }, [endTransaction, flushPending, refresh]);

  return {
    applyChange,
    beginTransaction,
    endTransaction,
    undo,
    redo,
    canUndo: pastRef.current.length > 0 || pendingBaseRef.current !== null,
    canRedo: futureRef.current.length > 0,
  };
}
