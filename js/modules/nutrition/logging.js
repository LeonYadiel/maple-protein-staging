import { $, el, fmt } from '../../core/dom.js';
import { prepareMeal, sumProtein as sum } from './nutrition.js';
import { copyPreset, preparePreset, removePreset } from './presets.js';

export function initializeLogging(records, getDate) {
  let meal = [];

  /* NUTRITION LOGGING */

  function log(entry) {
    const date = getDate();

    if (
      !date ||
      !Number.isFinite(entry.protein) ||
      entry.protein <= 0
    ) {
      alert('Enter a date and positive protein amount.');
      return false;
    }

    return records.append({
      ...entry,
      id: Date.now() + Math.random(),
      date
    });
  }

  /* MEAL CALCULATOR */

  function mealRender() {
    $('ingredients').replaceChildren();

    meal.forEach((x, i) => {
      const r = el('div', '');
      r.className = 'entry';

      const b = el('button', 'Remove');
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

    records.read().presets.forEach((p, i) => {
      $('presets').add(new Option(p.name, i));
    });
  }

  /* QUICK LOG EVENTS */

  $('quick').onclick = () => {
    const p = Number($('quickg').value);

    if (p > 0) {
      const entry = {
        name: $('quickname').value || 'Quick protein',
        protein: p
      };

      if (!log(entry)) return;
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

    if (!log(entry)) return;

    meal = [];
    $('mealname').value = '';
    mealRender();
  };

  /* MEAL PRESETS */

  $('preset').onclick = () => {
    const change = preparePreset(
      records.read().presets,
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

    records.setPresets(change.next);
  };

  $('presets').onchange = () => {
    const selected = $('presets').value;

    if (selected === '') return;

    const preset = records.read().presets[Number(selected)];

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
    const preset = records.read().presets[index];

    if (!preset || !confirm(`Delete "${preset.name}"?`)) {
      return;
    }

    records.setPresets(removePreset(records.read().presets, index));
  };

  records.subscribe((next, before) => {
    if (next.presets !== before.presets) presets();
  });

  mealRender();
  presets();

  return item => {
    meal.push(item);
    mealRender();
  };
}
