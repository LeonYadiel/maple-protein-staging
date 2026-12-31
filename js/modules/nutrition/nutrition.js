import { calculateProtein } from './calculator.js';

/* FOOD LIBRARY FILTERING */

export function filterFoodRecords(
  foodLibrary,
  category,
  query
) {
  const normalizedQuery = query.trim().toLowerCase();

  return foodLibrary.filter(food => {
    const matchesCategory =
      category === 'all' || food.category === category;

    const matchesSearch =
      food.name.toLowerCase().includes(normalizedQuery);

    return matchesCategory && matchesSearch;
  });
}


/* FOOD DATABASE */

export async function fetchFoodRecords(request = fetch) {
  const response = await request('./data/foods.json');

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const records = await response.json();

  const text = value =>
    typeof value === 'string' && value.trim() !== '';

  const nutrient = value =>
    Number.isFinite(value) && value >= 0 && value <= 100;

  if (!Array.isArray(records) || !records.length || !records.every(food =>
    food && text(food.id) && text(food.name) && text(food.category) &&
    nutrient(food.protein) && nutrient(food.carbs) && nutrient(food.fat) &&
    Number.isFinite(food.calories) && food.calories >= 0
  )) {
    throw new Error('Invalid food database');
  }

  const ids = new Set(records.map(food => food.id));
  const names = new Set(records.map(food => food.name));

  if (
    ids.size !== records.length ||
    names.size !== records.length ||
    names.has('Custom food')
  ) {
    throw new Error('Duplicate or reserved food identifiers');
  }

  return records;
}


/* FOOD SELECTION */

export function getFoodSelection(name, foods) {
  return {
    isCustom: name === 'Custom food',
    servingSize: 100,
    rate: name ? (foods[name] ?? 0) : '',
    canAdd: Boolean(name)
  };
}


/* INGREDIENT MANAGEMENT */

export function createIngredient(
  name,
  weight,
  rateText,
  servingSize
) {
  const rate = Number(rateText);

  if (!name) {
    return { error: 'Select a food first.' };
  }

  if (!Number.isFinite(weight) || weight <= 0) {
    return {
      error: 'Enter a food weight greater than zero.'
    };
  }

  if (!Number.isFinite(servingSize) || servingSize <= 0) {
    return {
      error: 'Enter a serving size greater than zero.'
    };
  }

  if (
    !rateText.trim() ||
    !Number.isFinite(rate) ||
    rate < 0 ||
    rate > servingSize
  ) {
    return {
      error: 'Protein must be between 0 and ' + servingSize + ' g.'
    };
  }

  return {
    item: {
      name,
      weight,
      protein: calculateProtein(weight, rate, servingSize)
    }
  };
}


/* NUTRIENT TOTALS */

export function sumNutrient(items, nutrient) {
  if (!items.length) return null;

  let total = 0;

  for (const item of items) {
    const value = item[nutrient];

    if (!Number.isFinite(value) || value < 0) {
      return null;
    }

    total += value;

    if (!Number.isFinite(total)) return null;
  }

  return total;
}


/* PROTEIN TOTALS */

export function sumProtein(items) {
  return items.reduce(
    (total, item) => total + item.protein,
    0
  );
}


/* COMPLETE NUTRITION TOTALS */

export function sumNutrition(items) {
  return {
    protein: sumProtein(items),
    carbs: sumNutrient(items, 'carbs'),
    fat: sumNutrient(items, 'fat'),
    calories: sumNutrient(items, 'calories')
  };
}


/* MEAL PREPARATION */

export function prepareMeal(name, items) {
  const totals = sumNutrition(items);

  if (!Number.isFinite(totals.protein) ||
      totals.protein <= 0) {
    return null;
  }

  return {
    name: name || 'Meal',
    ...totals,
    items: items.map(item => ({ ...item }))
  };
}
