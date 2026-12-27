import {
  filterFoodRecords,
  fetchFoodRecords,
  getFoodSelection,
  createIngredient,
  prepareMeal,
  sumProtein as sum
} from './modules/nutrition/nutrition.js';
  
import { calculateProtein } from './modules/nutrition/calculator.js';

import {
  copyPreset,
  preparePreset,
  removePreset
} from './modules/nutrition/presets.js';

import {
  day,
  getHistory
} from './modules/nutrition/history.js';
  
import {
  loadData,
  saveData,
  loadPanelPreferences,
  savePanelPreferences,
  parseBackup
} from './core/storage.js';

const $ = id => document.getElementById(id);

/* FOOD DATABASE */

let foodLibrary = [];

/* FOOD CATEGORY ICONS */

const categoryIcons = {
  meat: '🍖',
  seafood: '🐟',
  eggs: '🥚',
  dairy: '🥛',
  grains: '🍚',
  legumes: '🫘',
  vegetables: '🥬',
  fruits: '🍊',
  nuts: '🌰',
  snacks: '🍘'
};

const foods = Object.create(null);
foods['Custom food'] = 0;

/* GENERATE FOOD CATEGORIES */

function populateCategories() {
  const dropdown = $('foodCategory');

dropdown.replaceChildren(
    new Option('🍱 All categories', 'all'),
    new Option('✏️ Custom food', 'custom')
);

  const categories = [
    ...new Set(foodLibrary.map(food => food.category))
  ];

  categories.forEach(category => {
    const icon = categoryIcons[category] || '🍽️';

    const label = category
      .replace(/[-_]/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());

    dropdown.add(
      new Option(`${icon} ${label}`, category)
    );
  });
}

/* FILTER FOOD LIBRARY */

function filterFoods() {
  const dropdown = $('food');
  const category = $('foodCategory').value;
  const query = $('foodSearch').value;

  const previous = dropdown.value;
  const previousRate = $('rate').value;

  // Handle dedicated Custom food category
  if (category === 'custom') {
    dropdown.replaceChildren(
      new Option('Custom food', 'Custom food')
    );

    updateSelectedFood();

    if (previous === 'Custom food') {
      $('rate').value = previousRate;
      estimate();
    }

    return;
  }

  // Filter database foods
   const filtered = filterFoodRecords(
    foodLibrary,
    category,
    query
  );

  dropdown.replaceChildren();

  // Handle empty search results
  if (!filtered.length) {
    const option = new Option('No matching foods', '');
    option.disabled = true;
    dropdown.add(option);
    dropdown.value = '';

    updateSelectedFood();
    return;
  }

  // Populate matching foods
  filtered.forEach(food => {
    dropdown.add(new Option(food.name, food.name));
  });

  // Preserve selection only if still available
  if (filtered.some(food => food.name === previous)) {
    dropdown.value = previous;
  } else {
    dropdown.selectedIndex = 0;
  }

  updateSelectedFood();
}

  
/* UPDATE SELECTED FOOD */
function updateSelectedFood() {
  const name = $('food').value;

  const {
    isCustom,
    servingSize,
    rate,
    canAdd
  } = getFoodSelection(name, foods);

  // Reset reference serving size
  $('servingSize').value = servingSize;
  $('servingSize').readOnly = !isCustom;

  // Configure protein input
  $('rate').value = rate;
  $('rate').readOnly = !isCustom;

  // Update nutritional label
  $('rateLabel').textContent = isCustom
    ? 'Protein per serving (g)'
    : 'Protein per 100 g';

  $('add').disabled = !canAdd;

  $('selectedFood').textContent = name
    ? 'Selected food: ' + name
    : 'No matching foods. Try another search.';

  estimate();
}

async function loadFoodDatabase() {
  const dropdown = $('food');
  const addButton = $('add');

  dropdown.disabled = true;
  addButton.disabled = true;

  $('foodSearch').disabled = true;
  $('foodCategory').disabled = true;
  dropdown.replaceChildren(
    new Option('Loading food library...', '')
  );

  try {
    foodLibrary = await fetchFoodRecords();

    foodLibrary.forEach(food => {
      foods[food.name] = food.protein;
    });

    console.log(`Loaded ${foodLibrary.length} foods`);

  } catch (error) {
    console.error('Food database failed to load:', error);

    alert(
      'Food library unavailable. Custom food is still available.'
    );
  }

  populateCategories();

  // Fall back to manual entry if the database is unavailable
  if (!foodLibrary.length) {
    $('foodCategory').value = 'custom';
  }

  filterFoods();

  dropdown.disabled = false;
  $('foodSearch').disabled = false;
  $('foodCategory').disabled = false;
}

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

function persist(candidate = data) {
  try {
    const snapshot = JSON.stringify(candidate);

    saveData(candidate);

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

/* UTILITY FUNCTIONS */

function fmt(n) {
  return Number(n.toFixed(1)) + ' g';
}

function el(tag, t) {
  let e = document.createElement(tag);
  e.textContent = t;
  return e;
}

  
/* RENDER DASHBOARD */

function render() {
  let d = $('date').value;

  if (!d) return;

    const {
    today: v,
    week: wt,
    month: mt,
    weekAverage,
    monthAverage,
    chart
  } = getHistory(data.logs, d, Number($('period').value));
  let g = data.goal;

  $('today').textContent = fmt(v) + ' / ' + fmt(g);
  $('progress').max = g;
  $('progress').value = v;

  $('remaining').textContent =
    v >= g ? 'Goal reached!' : fmt(g - v) + ' remaining';

  let entries = $('entries');
  entries.replaceChildren();

    data.logs.forEach((x, index) => {
    if (x.date !== d) return;
    let r = el('div', '');
    r.className = 'entry';

    let desc = el('div', x.name + ' · ' + fmt(x.protein));

    if (x.items) {
      desc.append(
        el(
          'small',
          ' (' + x.items.map(
            i => i.name + ' ' + i.weight + ' g'
          ).join(', ') + ')'
        )
      );
    }

    let b = el('button', 'Delete');
    b.className = 'secondary';

    b.onclick = () => {
      data.logs.splice(index, 1);

      if (!persist()) return;

      render();
    };

    r.append(desc, b);
    entries.append(r);
  });

  if (!entries.children.length) {
    entries.textContent = 'No meals logged yet.';
  }

  $('stats').replaceChildren();

  [
    ['Day', v],
    ['Week', wt],
    ['Month', mt]
  ].forEach(([k, n]) => {
    let box = el('div', k);
    box.append(el('strong', fmt(n)));
    $('stats').append(box);
  });

    $('averages').textContent =
    'Week average: ' +
    fmt(weekAverage) +
    ' · Month average: ' +
    fmt(monthAverage);

  const max = Math.max(g, ...chart.map(row => row.protein));

  $('chart').replaceChildren();

  chart.forEach(({ date: k, protein }) => {
    let r = el('div', '');
    r.className = 'chartrow';

    let b = el('div', '');
    b.className = 'bar';
    b.style.width = (100 * protein / max) + '%';

    r.append(
      el('span', k.slice(5)),
      b,
      el('span', fmt(protein))
    );

    $('chart').append(r);
  });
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

  data.logs.push({
    id: Date.now() + Math.random(),
    date: $('date').value,
    name,
    protein,
    items
  });

  if (!persist()) return false;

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

function estimate() {
  const weight = Number($('weight').value);
  const rate = Number($('rate').value);
  const servingSize = Number($('servingSize').value);

  $('estimate').textContent =
    'Estimated protein: ' +
    fmt(calculateProtein(weight, rate, servingSize));
}

function presets() {
  $('presets').replaceChildren(
    new Option('Load saved meal', '')
  );

  data.presets.forEach((p, i) => {
    $('presets').add(new Option(p.name, i));
  });
}


/* INTERFACE PREFERENCES */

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

initializePanels();
  

/* INITIALIZE APPLICATION */

$('date').value = day(new Date());
$('goal').value = data.goal;

loadFoodDatabase();

/* FOOD LIBRARY EVENTS */

$('food').onchange = updateSelectedFood;

$('foodCategory').onchange = () => {
  $('foodSearch').value = '';
  filterFoods();
};

$('foodSearch').oninput = filterFoods;
  
$('weight').oninput = estimate;
$('rate').oninput = estimate;
$('servingSize').oninput = estimate;

$('date').onchange = $('period').onchange = render;

$('goal').onchange = () => {
  let g = Number($('goal').value);

  if (g > 0 && g <= 500) {
    data.goal = g;

    if (!persist()) {
      $('goal').value = data.goal;
      return;
    }

    render();
    
  } else {
    $('goal').value = data.goal;
  }
};

  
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

$('add').onclick = () => {
  const { item, error } = createIngredient(
    $('food').value,
    Number($('weight').value),
    $('rate').value,
    Number($('servingSize').value)
  );

  if (error) return alert(error);

  meal.push(item);
  mealRender();
  $('weight').value = '';
  estimate();
};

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

estimate();
mealRender();
presets();
render();
