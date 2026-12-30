// -----------------------------------------------------------------------
// 2. CURRENCY FORMATTING
// -----------------------------------------------------------------------
// The app only uses Gambian dalasi (GMD).
var CURRENCY_SYMBOL = 'D';

function formatMoney(amount) {
  var val = isFinite(amount) ? Number(amount) : 0;
  return CURRENCY_SYMBOL + val.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// -----------------------------------------------------------------------
// 3. DEFAULT DEMO DATA & STATE MANAGEMENT
// -----------------------------------------------------------------------
var STORAGE_KEY = 'mise_and_margin_state_v3';

var state = {
  currency: 'GMD',
  previousCurrency: '', // what the old currency picker said, if it was not GMD
  activeTab: 'calculator',
  pantry: JSON.parse(JSON.stringify(DEFAULT_PANTRY)),
  savedRecipes: JSON.parse(JSON.stringify(SAMPLE_RECIPES)),
  currentRecipe: JSON.parse(JSON.stringify(SAMPLE_RECIPES[0])),
  blankRecipe: null, // how the last blank recipe looked when it was started
  orders: JSON.parse(JSON.stringify(SAMPLE_ORDERS)),
  scaleLogs: JSON.parse(JSON.stringify(SAMPLE_SCALE_LOGS)),
  recentlyDeleted: []
};

var ordersViewMode = 'board';
var orderStatusFilter = 'upcoming';
var calendarCursorDate = new Date();
var selectedCalendarDateStr = getRelativeDateStr(3);
var modalDraftPhotos = [];
var currentInvoiceOrder = null;
var scaleTargetsByLogId = {};
var draftScaleLogRows = [];

// Copies of saved data the app could not read are kept under this prefix.
var UNREADABLE_PREFIX = 'mise_and_margin_unreadable_';
var savesPaused = false;
var lastSaveFailed = false;
var storageIsFull = false;

function loadState() {
  var raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch (e) {
    console.warn('Could not open browser storage:', e);
  }
  if (!raw) return;

  var parsed = null;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    console.warn('Could not read saved state:', e);
  }

  if (!parsed || !Array.isArray(parsed.pantry) || !parsed.currentRecipe) {
    protectUnreadableData(raw);
    return;
  }

  // Older saves may say USD, GBP or EUR. The app is always in GMD now, so remember
  // the old choice: it is the only clue to what the older numbers mean.
  var savedCurrency = parsed.currency || 'USD';
  state.previousCurrency = savedCurrency === 'GMD' ? (parsed.previousCurrency || '') : savedCurrency;
  state.activeTab = parsed.activeTab || 'calculator';
  state.pantry = parsed.pantry;
  state.savedRecipes = Array.isArray(parsed.savedRecipes) ? parsed.savedRecipes : JSON.parse(JSON.stringify(SAMPLE_RECIPES));
  state.currentRecipe = parsed.currentRecipe;
  state.orders = Array.isArray(parsed.orders) ? parsed.orders : JSON.parse(JSON.stringify(SAMPLE_ORDERS));
  state.scaleLogs = Array.isArray(parsed.scaleLogs) ? parsed.scaleLogs : JSON.parse(JSON.stringify(SAMPLE_SCALE_LOGS));
  state.recentlyDeleted = Array.isArray(parsed.recentlyDeleted) ? parsed.recentlyDeleted : [];
  // Only saves from before the app was GMD-only are missing this field.
  if (parsed.previousCurrency === undefined) clearOldBlankExtras();
  state.blankRecipe = parsed.blankRecipe === undefined ? makeOldBlankRecipe() : parsed.blankRecipe;
  showKeptDataReminder();
  if (savedCurrency !== 'GMD') askToCheckPrices();
}

// Blank recipes used to start with 2 for packaging and 5 for labor. Clear those
// from an unsaved recipe that is not using them, so it matches a new blank one.
function clearOldBlankExtras() {
  var recipe = state.currentRecipe;
  var isSaved = state.savedRecipes.some(function (r) { return r.id === recipe.id; });
  if (isSaved || recipe.includeExtras || !recipe.extras) return;
  if (recipe.extras.packaging === 2 && recipe.extras.labor === 5) {
    recipe.extras.packaging = 0;
    recipe.extras.labor = 0;
  }
}

// Older saves do not say how a blank recipe started. It was always 100 g of the first ingredient.
function makeOldBlankRecipe() {
  var recipe = makeBlankRecipe();
  recipe.items.forEach(function (row) {
    row.qty = 100;
    row.unit = 'g';
  });
  return recipe;
}

// Shown once, when data saved under another currency is first opened. The numbers are not converted.
function askToCheckPrices() {
  askFirst({
    title: 'Prices are now in dalasi (D)',
    message: 'Your numbers have not been changed or converted. If you entered any in another currency, or kept the sample prices, they are now too low.\n\nPlease check your pantry prices, packaging and labor costs, orders and event logs.',
    confirmLabel: 'Check pantry prices',
    cancelLabel: 'Close',
    onConfirm: function () { switchTab('pantry'); }
  });
}

// The app is about to show sample data. Keep the original first, because the
// next save would replace it. If there is no room for a copy, stop saving.
function protectUnreadableData(raw) {
  try {
    localStorage.setItem(UNREADABLE_PREFIX + Date.now(), raw);
    showDataWarning('Your saved data could not be opened, so this is sample data. Your original data has been kept. Download a backup and ask for help before adding anything new.');
  } catch (e) {
    savesPaused = true;
    showDataWarning('Your saved data could not be opened, so this is sample data. To protect your original data, nothing you change now will be saved. Download a backup and ask for help.');
  }
}

// Keeps reminding her on later visits, until the kept data has been dealt with.
function showKeptDataReminder() {
  if (collectUnreadableData().length === 0) return;
  showDataWarning('Some earlier data on this device could not be opened. It has been kept. Download a backup and ask for help getting it back.', true);
}

function removeUnreadableCopies() {
  try {
    Object.keys(localStorage).forEach(function (key) {
      if (key.indexOf(UNREADABLE_PREFIX) === 0) localStorage.removeItem(key);
    });
  } catch (e) {
    console.warn('Could not remove unreadable data:', e);
  }
}

// Returns true if the data was saved, false if it was not.
function saveState() {
  if (savesPaused) {
    lastSaveFailed = true;
    return false;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not persist state:', e);
    lastSaveFailed = true;
    storageIsFull = isStorageFullError(e);
    showDataWarning(describeSaveFailure(e));
    return false;
  }
  if (lastSaveFailed) {
    hideDataWarning();
    showKeptDataReminder();
  }
  lastSaveFailed = false;
  storageIsFull = false;
  return true;
}

function resetDemoData() {
  try { localStorage.removeItem(STORAGE_KEY); } catch (_) {}
  savesPaused = false;
  lastSaveFailed = false;
  hideDataWarning();
  state = {
    currency: 'GMD',
    previousCurrency: '',
    activeTab: 'calculator',
    pantry: JSON.parse(JSON.stringify(DEFAULT_PANTRY)),
    savedRecipes: JSON.parse(JSON.stringify(SAMPLE_RECIPES)),
    currentRecipe: JSON.parse(JSON.stringify(SAMPLE_RECIPES[0])),
    blankRecipe: null,
    orders: JSON.parse(JSON.stringify(SAMPLE_ORDERS)),
    scaleLogs: JSON.parse(JSON.stringify(SAMPLE_SCALE_LOGS)),
    recentlyDeleted: []
  };
  scaleTargetsByLogId = {};
  var errBanner = document.getElementById('globalErrorBanner');
  if (errBanner) errBanner.classList.add('hidden');
  renderAll();
  switchTab('calculator');
  showToast('Restored default pantry, orders & event logs');
}
