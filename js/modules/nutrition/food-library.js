import { $, fmt } from '../../core/dom.js';
import {
  calculateProtein,
  calculateNutrition
} from './calculator.js';
import {
  filterFoodRecords,
  fetchFoodRecords,
  getFoodSelection,
  createIngredient
} from './nutrition.js';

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

function estimate() {
  const weight = Number($('weight').value);
  const rate = Number($('rate').value);
  const servingSize = Number($('servingSize').value);

  $('estimate').textContent =
    'Estimated protein: ' +
    fmt(calculateProtein(weight, rate, servingSize));
}

export function initializeFoodLibrary(onAdd) {
  $('food').onchange = updateSelectedFood;

  $('foodCategory').onchange = () => {
    $('foodSearch').value = '';
    filterFoods();
  };

  $('foodSearch').oninput = filterFoods;

  $('weight').oninput = estimate;
  $('rate').oninput = estimate;
  $('servingSize').oninput = estimate;

  $('add').onclick = () => {
    const { item, error } = createIngredient(
      $('food').value,
      Number($('weight').value),
      $('rate').value,
      Number($('servingSize').value)
    );

    if (error) return alert(error);

    if (item.name === 'Custom food') {
      onAdd(item);
    } else {
      const food = foodLibrary.find(
        row => row.name === item.name
      );

      if (!food) {
        return alert('Select a food from the library.');
      }

      const nutrients = calculateNutrition(
        item.weight,
        food
      );

      onAdd({ ...item, ...nutrients });
    }
    
    $('weight').value = '';
    estimate();
  };

  estimate();
  return loadFoodDatabase();
}
