"use client";

// Single source of truth for the studio's design configuration.
// Every control writes here; the 3D viewport, the right-hand summary and the
// save/cart payloads all read from the same object (no duplicated state).

import { useCallback, useMemo, useState } from "react";
import type { DesignConfig } from "./config";

interface HistoryEntry {
  id: number;
  config: DesignConfig;
}

let nextId = 1;

export function useDesignState(initial: DesignConfig, limit = 60) {
  const [entries, setEntries] = useState<HistoryEntry[]>([{ id: nextId++, config: initial }]);
  const [pointer, setPointer] = useState(0);

  const config = entries[pointer].config;
  const canUndo = pointer > 0;
  const canRedo = pointer < entries.length - 1;

  const push = useCallback(
    (next: DesignConfig) => {
      setEntries((prev) => {
        const truncated = prev.slice(0, pointer + 1);
        const appended = [...truncated, { id: nextId++, config: next }];
        return appended.length > limit ? appended.slice(appended.length - limit) : appended;
      });
      setPointer((p) => Math.min(p + 1, limit - 1));
    },
    [pointer, limit]
  );

  const update = useCallback(
    (patch: Partial<DesignConfig>) => {
      push({ ...config, ...patch });
    },
    [config, push]
  );

  const updateColour = useCallback(
    (key: keyof DesignConfig["colours"], value: string) => {
      const colours = { ...config.colours, [key]: value };
      // The front, back and shoulder panels sit on top of the body. When a panel was the
      // same colour as the body it must follow a body change, otherwise changing the main
      // colour looks like it did nothing.
      if (key === "primary") {
        const previous = config.colours.primary;
        const same = (hex: string) => hex.toLowerCase() === previous.toLowerCase();
        if (same(config.colours.frontPanel)) colours.frontPanel = value;
        if (same(config.colours.backPanel)) colours.backPanel = value;
        if (same(config.colours.shoulder)) colours.shoulder = value;
      }
      push({ ...config, colours });
    },
    [config, push]
  );

  const undo = useCallback(() => setPointer((p) => Math.max(0, p - 1)), []);
  const redo = useCallback(() => setPointer((p) => Math.min(entries.length - 1, p + 1)), [entries.length]);

  /** Replaces the whole design (load saved design / AI seed) and clears history. */
  const load = useCallback((next: DesignConfig) => {
    setEntries([{ id: nextId++, config: next }]);
    setPointer(0);
  }, []);

  const canUndoRef = useMemo(() => canUndo, [canUndo]);

  return {
    config,
    update,
    updateColour,
    undo,
    redo,
    load,
    canUndo: canUndoRef,
    canRedo,
    revision: entries[pointer].id,
  };
}
