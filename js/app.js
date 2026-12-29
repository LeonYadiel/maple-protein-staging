import { openRecords } from './core/records.js';
import { initializeBackups } from './core/backups.js';
import { initializeSettings } from './core/settings.js';
import { initializeDashboard } from './modules/nutrition/dashboard.js';
import { initializeLogging } from './modules/nutrition/logging.js';
import { initializeFoodLibrary } from './modules/nutrition/food-library.js';

function reportSaveError(error) {
  console.error('Application data save failed:', error);
  alert(
    'Unable to save changes. Your previous records have been retained. ' +
    'Reload the application before continuing.'
  );
}

function start() {
  let records;
  try {
    records = openRecords(reportSaveError);
  } catch (error) {
    console.error('Application data load failed:', error);
    alert(
      'Unable to load saved records. Application startup stopped to protect ' +
      'your data. Do not clear browser storage.'
    );
    throw error;
  }

  initializeSettings(records);
  const getDate = initializeDashboard(records);
  const addIngredient = initializeLogging(records, getDate);
  initializeFoodLibrary(addIngredient);
  initializeBackups(records);
}

start();
