import { $, el, fmt } from './core/dom.js';
import { initializeSettings } from './core/settings.js';
import { loadData, saveData, parseBackup } from './core/storage.js';
import { initializeFoodLibrary } from './modules/nutrition/food-library.js';
import {
  initializeDashboard,
  renderDashboard
} from './modules/nutrition/dashboard.js';
import { prepareMeal, sumProtein as sum } from './modules/nutrition/nutrition.js';
import {
  copyPreset,
  preparePreset,
  removePreset
} from './modules/nutrition/presets.js';

/* APPLICATION DATA INITIALIZATION */

let data;
let meal = [];

try {
  const stored = loadData();

  data = stored ?? {
    goal: 110,
    logs: [],
    presets: []
  };
} catch (error) {
  console.error('Application data load failed:', error);

  alert(
    'Unable to load saved records. ' +
    'Application startup stopped to protect your data. ' +
    'Do not clear browser storage.'
  );

  throw error;
}

/* LAST SUCCESSFUL DATA STATE */

let lastSavedData = JSON.stringify(data);

/* SAVE APPLICATION DATA */

function persist(candidate) {
  try {
    const snapshot = saveData(candidate);
    data = candidate;
    lastSavedData = snapshot;

    return true;
  } catch (error) {
    data = JSON.parse(lastSavedData);

    console.error('Application data save failed:', error);

    alert(
      'Unable to save changes. ' +
      'Your previous records have been retained. ' +
      'Reload the application before continuing.'
    );

    return false;
  }
}

function render() {
  renderDashboard(data, deleteEntry);
}

function deleteEntry(index) {
  const logs = data.logs.filter((_, i) => i !== index);
  if (persist({ ...data, logs })) render();
}

function saveGoal(goal) {
  if (!persist({ ...data, goal })) return false;
  render();
  return true;
}

/* PROTEIN LOGGING */

function log(name, protein, items) {
  if (
    !$('date').value ||
    !Number.isFinite(protein) ||
    protein <= 0
  ) {
    return alert('Enter a date and positive protein amount.');
  }

  const entry = {
    id: Date.now() + Math.random(),
    date: $('date').value,
    name,
    protein,
    items
  };

  if (!persist({ ...data, logs: [...data.logs, entry] })) {
    return false;
  }

  render();

  return true;
}

/* MEAL CALCULATOR */

function mealRender() {
  $('ingredients').replaceChildren();

  meal.forEach((x, i) => {
    let r = el('div', '');
    r.className = 'entry';

    let b = el('button', 'Remove');
    b.className = 'secondary';

    b.onclick = () => {
      meal.splice(i, 1);
      mealRender();
    };

    r.append(
      el(
        'span',
        x.name + ' · ' + x.weight + ' g · ' + fmt(x.protein)
      ),
      b
    );

    $('ingredients').append(r);
  });

  $('mealtotal').textContent =
    'Meal protein: ' + fmt(sum(meal));
}

function presets() {
  $('presets').replaceChildren(
    new Option('Load saved meal', '')
  );

  data.presets.forEach((p, i) => {
    $('presets').add(new Option(p.name, i));
  });
}

/* QUICK LOG EVENTS */

$('quick').onclick = () => {
  let p = Number($('quickg').value);

  if (p > 0) {
    if (!log($('quickname').value || 'Quick protein', p)) {
      return;
    }
    $('quickg').value = '';
    $('quickname').value = '';
  } else {
    alert('Enter protein grams.');
  }
};

/* MEAL EVENTS */

$('saveMeal').onclick = () => {
  const entry = prepareMeal($('mealname').value, meal);

  if (!entry) return alert('Add ingredients first.');

  if (!log(entry.name, entry.protein, entry.items)) {
    return;
  }

  meal = [];
  $('mealname').value = '';
  mealRender();
};

/* MEAL PRESETS */

function savePresets(next) {
  if (persist({ ...data, presets: next })) {
    presets();
  }
}

$('preset').onclick = () => {
  const change = preparePreset(
    data.presets,
    $('mealname').value,
    meal
  );

  if (!change) {
    return alert('Name the meal and add ingredients first.');
  }

  if (
    change.existing &&
    !confirm(`Overwrite "${change.existing.name}"?`)
  ) {
    return;
  }

  savePresets(change.next);
};

$('presets').onchange = () => {
  const selected = $('presets').value;

  if (selected === '') return;

  const preset = data.presets[Number(selected)];

  if (!preset) return;

  meal = copyPreset(preset).items;
  $('mealname').value = preset.name;

  mealRender();
};

$('deletePreset').onclick = () => {
  const selected = $('presets').value;

  if (selected === '') {
    return alert('Select a meal preset first.');
  }

  const index = Number(selected);
  const preset = data.presets[index];

  if (!preset || !confirm(`Delete "${preset.name}"?`)) {
    return;
  }

  savePresets(removePreset(data.presets, index));
};

/* EXPORT BACKUP */

$('export').onclick = () => {
  let a = document.createElement('a');

  a.href = URL.createObjectURL(
    new Blob(
      [JSON.stringify(data)],
      { type: 'application/json' }
    )
  );

  a.download = 'maple-protein-backup.json';
  a.click();

  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* RESTORE BACKUP */

$('import').onchange = async () => {
  const input = $('import');
  const file = input.files[0];

  if (!file) return;

  const before = lastSavedData;
  let candidate;

  try {
    candidate = parseBackup(await file.text());
  } catch {
    alert(
      'Cannot read or validate this backup. ' +
      'Nothing was restored.'
    );
    return;
  } finally {
    input.value = '';
  }

  if (before !== lastSavedData) {
    alert(
      'Records changed while reading the backup. ' +
      'Please try again.'
    );
    return;
  }

  if (!confirm('Replace current records with backup?')) {
    return;
  }

  if (!persist(candidate)) return;

  $('goal').value = data.goal;
  presets();
  render();
};

/* START APPLICATION */

initializeDashboard(render);
initializeSettings(() => data.goal, saveGoal);
initializeFoodLibrary(item => {
  meal.push(item);
  mealRender();
});

mealRender();
presets();
render();
