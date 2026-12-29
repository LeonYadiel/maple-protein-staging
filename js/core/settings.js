import { loadPanelPreferences, savePanelPreferences } from './storage.js';
import { $ } from './dom.js';

export function initializeSettings(records) {
  initializePanels();
  const input = $('goal');
  input.value = records.read().goal;

  records.subscribe((next, before) => {
    if (next.goal !== before.goal) input.value = next.goal;
  });

  input.onchange = () => {
    const goal = Number(input.value);
    if (!(goal > 0 && goal <= 500) || !records.setGoal(goal)) {
      input.value = records.read().goal;
    }
  };
}

function initializePanels() {
  const panels = [
    ...document.querySelectorAll('details[data-panel]')
  ];

  let saved = {};

  try {
    saved = loadPanelPreferences(location.pathname);
  } catch (error) {
    console.error('Panel preferences unavailable:', error);
    return;
  }

  panels.forEach(panel => {
    if (typeof saved[panel.id] === 'boolean') {
      panel.open = saved[panel.id];
    }
  });

  function savePanels() {
    try {
      savePanelPreferences(
        location.pathname,
        Object.fromEntries(
          panels.map(panel => [panel.id, panel.open])
        )
      );
    } catch (error) {
      console.error('Panel preferences save failed:', error);
    }
  }

  panels.forEach(panel =>
    panel.addEventListener('toggle', savePanels)
  );
}
