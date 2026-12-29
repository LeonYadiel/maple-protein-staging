import { loadData, saveData } from './storage.js';

// Each action builds a new candidate. Readers see it only after a successful write.
export function openRecords(onSaveError) {
  let current = loadData() ?? { goal: 110, logs: [], presets: [] };
  const listeners = new Set();

  function commit(next) {
    const previous = current;
    try {
      saveData(next);
    } catch (error) {
      onSaveError(error);
      return false;
    }

    current = next;
    for (const listener of listeners) listener(next, previous);
    return true;
  }

  return {
    // Treat returned snapshots as read-only. Identity also guards async imports.
    read: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    setGoal: goal => commit({ ...current, goal }),
    setPresets: presets => commit({ ...current, presets }),
    append(entry) {
      return commit({ ...current, logs: [...current.logs, entry] });
    },
    remove(entry) {
      // Older imports can have missing or repeated IDs. Use the rendered record.
      const index = current.logs.indexOf(entry);
      if (index === -1) return false;
      const logs = current.logs.filter((_, i) => i !== index);
      return commit({ ...current, logs });
    },
    restore: commit
  };
}
