/* APPLICATION STORAGE CONFIGURATION */

const STORAGE_KEY = 'mapleProteinStagingV1';


/* STORAGE INITIALIZATION STATE */

let storageInitialized = false;
let storageSnapshot = null;


/* LOAD APPLICATION DATA */

export function loadData() {
  storageInitialized = false;
  storageSnapshot = null;

  const stored = localStorage.getItem(STORAGE_KEY);

  if (stored === null) {
    storageInitialized = true;
    return null;
  }

  const data = JSON.parse(stored);

  try {
    validateData(data);
  } catch (error) {
    throw new Error(
      'Invalid stored application data.',
      { cause: error }
    );
  }

  storageSnapshot = stored;
  storageInitialized = true;

  return data;
}


/* VALIDATE APPLICATION DATA BEFORE SAVING */

function validateOptionalNutrients(record) {
  for (const key of ['calories', 'carbs', 'fat']) {
    const value = record[key];

    if (value === undefined || value === null) continue;

    if (!Number.isFinite(value) || value < 0) {
      throw new Error(`Invalid ${key}.`);
    }
  }
}

function validateData(data) {
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    !Number.isFinite(data.goal) ||
    data.goal <= 0 ||
    data.goal > 500 ||
    !Array.isArray(data.logs) ||
    !Array.isArray(data.presets)
  ) {
    throw new Error('Invalid application data.');
  }

  function validateItems(items) {
    if (!Array.isArray(items)) {
      throw new Error('Invalid ingredient list.');
    }
    
    for (const item of items) {
      if (
        !item ||
        typeof item.name !== 'string' ||
        !Number.isFinite(item.weight) ||
        item.weight <= 0 ||
        !Number.isFinite(item.protein) ||
        item.protein < 0
      ) {
        throw new Error('Invalid ingredient.');
      }
      
      validateOptionalNutrients(item);
    }
  }

  for (const entry of data.logs) {
    if (
      !entry ||
      typeof entry.date !== 'string' ||
      typeof entry.name !== 'string' ||
      !Number.isFinite(entry.protein) ||
      entry.protein < 0
    ) {
      throw new Error('Invalid protein log entry.');
    }

    validateOptionalNutrients(entry);

    if (entry.items !== undefined) {
      validateItems(entry.items);
    }
  }

  for (const preset of data.presets) {
    if (
      !preset ||
      typeof preset.name !== 'string' ||
      !preset.name.trim()
    ) {
      throw new Error('Invalid meal preset.');
    }

    validateItems(preset.items);
  }
}


/* SAVE APPLICATION DATA */

export function saveData(data) {
  if (!storageInitialized) {
    throw new Error(
      'Storage write blocked: initialization incomplete.'
    );
  }

  validateData(data);

  const serialized = JSON.stringify(data);

  const current = localStorage.getItem(STORAGE_KEY);

  if (current !== storageSnapshot) {
    storageInitialized = false;

    throw new Error(
      'Storage changed externally. Reload before saving.'
    );
  }

  localStorage.setItem(STORAGE_KEY, serialized);

  storageSnapshot = serialized;

  return serialized;
}


/* PANEL PREFERENCE STORAGE */

function getPanelPreferenceKey(pathname) {
  return 'mapleProteinPanelsV1:' +
    pathname.replace(/\/index\.html$/, '/');
}


/* LOAD PANEL PREFERENCES */

export function loadPanelPreferences(pathname) {
  const key = getPanelPreferenceKey(pathname);
  const stored = localStorage.getItem(key);

  if (stored === null) {
    return {};
  }

  const preferences = JSON.parse(stored);

  if (
    !preferences ||
    typeof preferences !== 'object' ||
    Array.isArray(preferences)
  ) {
    throw new Error('Invalid panel preferences.');
  }

  return preferences;
}


/* SAVE PANEL PREFERENCES */

export function savePanelPreferences(
  pathname,
  preferences
) {
  if (
    !preferences ||
    typeof preferences !== 'object' ||
    Array.isArray(preferences) ||
    Object.values(preferences).some(
      value => typeof value !== 'boolean'
    )
  ) {
    throw new Error('Invalid panel preferences.');
  }

  const key = getPanelPreferenceKey(pathname);

  localStorage.setItem(
    key,
    JSON.stringify(preferences)
  );
}


/* BACKUP VALIDATION */

export function parseBackup(text) {
  const candidate = JSON.parse(text);

  validateData(candidate);

  for (const { date } of candidate.logs) {
    const day = new Date(date + 'T00:00:00Z');

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(day.getTime()) ||
      day.toISOString().slice(0, 10) !== date
    ) {
      throw new Error('Invalid log date.');
    }
  }

  return candidate;
}
