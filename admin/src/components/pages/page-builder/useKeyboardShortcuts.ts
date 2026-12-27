import { useEffect } from "react";

export function useKeyboardShortcuts({
  enabled,
  onUndo,
  onRedo,
  onDelete,
  onEscape,
  onDuplicate,
  onNudge,
  onSelectAll,
}: {
  enabled: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onDelete: () => void;
  onEscape: () => void;
  onDuplicate: () => void;
  onNudge: (dx: -1 | 0 | 1, dy: -1 | 0 | 1) => void;
  onSelectAll: () => void;
}) {
  useEffect(() => {
    if (!enabled) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const editing = Boolean(
        target?.closest(
          "input, textarea, select, [contenteditable='true'], .ProseMirror, [role='dialog']",
        ),
      );
      const textEditing = Boolean(
        target?.closest(".ProseMirror, [contenteditable='true']"),
      );
      const command = event.metaKey || event.ctrlKey;

      if (event.key === "Escape") {
        if (textEditing) return;
        event.preventDefault();
        onEscape();
        return;
      }
      if (editing) return;

      if (command && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) onRedo();
        else onUndo();
        return;
      }
      if (command && event.key.toLowerCase() === "y") {
        event.preventDefault();
        onRedo();
        return;
      }
      if (command && event.key.toLowerCase() === "a") {
        event.preventDefault();
        onSelectAll();
        return;
      }
      if (command && event.key.toLowerCase() === "d") {
        event.preventDefault();
        onDuplicate();
        return;
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        onDelete();
        return;
      }
      const nudge = {
        ArrowLeft: [-1, 0],
        ArrowRight: [1, 0],
        ArrowUp: [0, -1],
        ArrowDown: [0, 1],
      }[event.key];
      if (nudge) {
        event.preventDefault();
        onNudge(nudge[0] as -1 | 0 | 1, nudge[1] as -1 | 0 | 1);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    enabled,
    onDelete,
    onDuplicate,
    onEscape,
    onNudge,
    onSelectAll,
    onRedo,
    onUndo,
  ]);
}
