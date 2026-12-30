// -----------------------------------------------------------------------
// 5. RECIPE COSTING CALCULATOR LOGIC & RENDERING
// -----------------------------------------------------------------------
function computeRecipeFinancials(recipe) {
  var ingredientsTotal = 0;
  var unknownCount = 0;
  var lineDetails = (recipe.items || []).map(function (row) {
    var ing = state.pantry.find(function (p) { return p.id === row.ingredientId; });
    var calc = calculateIngredientLineCost(ing, row.qty, row.unit);
    ingredientsTotal += calc.cost;
    if (calc.problem) unknownCount++;
    return {
      id: row.id,
      ingredientId: row.ingredientId,
      qty: row.qty,
      unit: row.unit,
      ingredient: ing,
      lineCost: calc.cost,
      note: calc.note,
      isCrossUnit: calc.isCrossUnit,
      problem: calc.problem
    };
  });

  var extrasTotal = 0;
  if (recipe.includeExtras) {
    var pkg = parseFloat(recipe.extras && recipe.extras.packaging) || 0;
    var labor = parseFloat(recipe.extras && recipe.extras.labor) || 0;
    var overheadPct = parseFloat(recipe.extras && recipe.extras.overheadPct) || 0;
    var overheadAmount = ingredientsTotal * (overheadPct / 100);
    extrasTotal = pkg + labor + overheadAmount;
  }

  var totalBaseCost = ingredientsTotal + extrasTotal;

  var sellingPrice = 0;
  if (recipe.pricingMode === 'margin') {
    var clampedMargin = Math.min(95, Math.max(0, parseFloat(recipe.marginPct) || 0));
    sellingPrice = clampedMargin >= 100 ? totalBaseCost : totalBaseCost / (1 - clampedMargin / 100);
  } else {
    var mult = Math.max(1, parseFloat(recipe.multiplier) || 1);
    sellingPrice = totalBaseCost * mult;
  }

  var netProfit = sellingPrice - totalBaseCost;
  var actualMarginPct = sellingPrice > 0 ? (netProfit / sellingPrice) * 100 : 0;
  var servings = Math.max(1, parseInt(recipe.servings, 10) || 1);

  return {
    lineDetails: lineDetails,
    unknownCount: unknownCount, // ingredients left out of every total below
    ingredientsTotal: ingredientsTotal,
    extrasTotal: extrasTotal,
    totalBaseCost: totalBaseCost,
    sellingPrice: sellingPrice,
    netProfit: netProfit,
    actualMarginPct: actualMarginPct,
    costPerServing: totalBaseCost / servings,
    pricePerServing: sellingPrice / servings
  };
}

// A total with ingredients left out can only be higher, so say "At least".
function formatRecipeTotal(amount, fin) {
  return (fin.unknownCount > 0 ? 'At least ' : '') + formatMoney(amount);
}

function describeUnknownCosts(count) {
  return count === 1 ? '1 ingredient has no cost' : count + ' ingredients have no cost';
}

function lineCostText(row) {
  return row.problem ? 'Cost unknown' : formatMoney(row.lineCost);
}

function lineCostClass(row) {
  return 'font-mono text-sm font-bold ' + (row.problem ? 'text-red-700' : 'text-espresso');
}

function lineNoteText(row, sharePct) {
  if (row.problem) return '';
  return (row.note ? row.note + ' · ' : '') + sharePct + '%';
}

function findDeletedIngredient(ingredientId) {
  return state.recentlyDeleted.find(function (entry) {
    return entry.kind === 'pantry' && entry.item.id === ingredientId;
  });
}

// Says why a row has no cost and how to fix it. Empty when nothing is wrong.
function lineProblemHtml(row) {
  if (!row.ingredient) {
    var deleted = findDeletedIngredient(row.ingredientId);
    if (!deleted) return 'This ingredient was deleted. Choose another one.';
    return '"' + escapeHtml(deleted.item.name) + '" was deleted. Choose another ingredient or ' +
      '<button type="button" onclick="restoreDeleted(\'' + deleted.id + '\')" class="py-1 font-semibold underline">restore it</button>.';
  }
  if (row.problem === 'units') {
    var fix = isSoldByPiece(row.ingredient)
      ? 'Change the unit to pcs.'
      : 'Change the unit to a weight or volume, such as ' + row.ingredient.packUnit + '.';
    return 'Your pantry has this in ' + row.ingredient.packUnit + ', which cannot be compared with ' + row.unit + '. ' + fix;
  }
  return '';
}

function renderCalculator() {
  var rec = state.currentRecipe;
  document.getElementById('recipeNameInput').value = rec.name;
  document.getElementById('recipeCategoryInput').value = rec.category || 'Cakes & Tortes';
  document.getElementById('recipeServingsInput').value = rec.servings;

  document.getElementById('includeExtrasToggle').checked = !!rec.includeExtras;
  var extrasFields = document.getElementById('extrasFieldsContainer');
  if (rec.includeExtras) {
    extrasFields.classList.remove('opacity-45', 'pointer-events-none');
  } else {
    extrasFields.classList.add('opacity-45', 'pointer-events-none');
  }
  document.getElementById('packagingCostInput').value = rec.extras.packaging;
  document.getElementById('laborCostInput').value = rec.extras.labor;
  document.getElementById('overheadPctInput').value = rec.extras.overheadPct;

  var multBtn = document.getElementById('modeMultiplierBtn');
  var margBtn = document.getElementById('modeMarginBtn');
  var multGroup = document.getElementById('multiplierControlGroup');
  var margGroup = document.getElementById('marginControlGroup');

  if (rec.pricingMode === 'margin') {
    margBtn.className = 'px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-espresso shadow-sm transition';
    multBtn.className = 'px-2.5 py-1 rounded-md text-xs font-semibold text-warmMuted hover:text-espresso transition';
    margGroup.classList.remove('hidden');
    multGroup.classList.add('hidden');
    document.getElementById('marginNumberInput').value = rec.marginPct;
    document.getElementById('marginRangeInput').value = rec.marginPct;
  } else {
    multBtn.className = 'px-2.5 py-1 rounded-md text-xs font-semibold bg-white text-espresso shadow-sm transition';
    margBtn.className = 'px-2.5 py-1 rounded-md text-xs font-semibold text-warmMuted hover:text-espresso transition';
    multGroup.classList.remove('hidden');
    margGroup.classList.add('hidden');
    document.getElementById('multiplierNumberInput').value = rec.multiplier;
    document.getElementById('multiplierRangeInput').value = Math.min(8, rec.multiplier);
  }

  renderRecipeRows();
  updateSummaryPanelOnly();
}

function renderRecipeRows() {
  var container = document.getElementById('recipeRowsContainer');
  var rec = state.currentRecipe;
  var financials = computeRecipeFinancials(rec);

  if (rec.items.length === 0) {
    container.innerHTML =
      '<div class="text-center py-8 px-4 rounded-2xl border border-dashed border-warmBorder bg-alabaster/60">' +
        '<p class="text-sm font-medium text-warmMuted">No ingredients added to this recipe yet.</p>' +
        '<button type="button" onclick="addRecipeRow()" class="mt-2 text-xs font-semibold text-terracotta hover:underline">+ Add your first ingredient</button>' +
      '</div>';
    return;
  }

  var unitsList = ['g', 'kg', 'oz', 'lb', 'ml', 'L', 'cup', 'tbsp', 'tsp', 'fl oz', 'pcs'];

  container.innerHTML = financials.lineDetails.map(function (row) {
    var sharePct = financials.ingredientsTotal > 0
      ? Math.round((row.lineCost / financials.ingredientsTotal) * 100)
      : 0;

    var optionsHtml = state.pantry.map(function (p) {
      var selected = p.id === row.ingredientId ? 'selected' : '';
      return '<option value="' + p.id + '" ' + selected + '>' + escapeHtml(p.name) + ' (' + p.packQty + p.packUnit + ' @ ' + formatMoney(p.packPrice) + ')</option>';
    }).join('');
    // Without this, the browser would show the first pantry item as if it were chosen.
    if (!row.ingredient) {
      optionsHtml = '<option value="" selected disabled>Deleted – choose another</option>' + optionsHtml;
    }

    var unitOptions = unitsList.map(function (u) {
      return '<option value="' + u + '" ' + (u === row.unit ? 'selected' : '') + '>' + u + '</option>';
    }).join('');

    var problemHtml = lineProblemHtml(row);

    return (
      '<div class="group bg-alabaster/70 hover:bg-alabaster border border-warmBorder rounded-xl p-3 transition">' +
        '<div class="grid grid-cols-12 gap-2.5 items-center">' +
          '<div class="order-1 sm:order-none col-span-10 sm:col-span-5">' +
            '<label class="block sm:hidden text-[10px] font-bold uppercase text-warmMuted mb-1">Ingredient</label>' +
            '<select onchange="updateRecipeRow(\'' + row.id + '\', \'ingredientId\', this.value)" class="w-full px-3 py-2 rounded-lg bg-white border border-warmBorder text-xs sm:text-sm font-medium text-espresso focus:outline-none focus:border-terracotta">' +
              optionsHtml +
            '</select>' +
          '</div>' +
          '<div class="order-3 sm:order-none col-span-4 sm:col-span-2">' +
            '<label class="block sm:hidden text-[10px] font-bold uppercase text-warmMuted mb-1">Quantity</label>' +
            '<input type="number" min="0" step="any" value="' + row.qty + '" oninput="updateRecipeRow(\'' + row.id + '\', \'qty\', this.value)" class="w-full px-2.5 py-2 rounded-lg bg-white border border-warmBorder text-xs sm:text-sm font-mono font-semibold text-espresso focus:outline-none focus:border-terracotta" />' +
          '</div>' +
          '<div class="order-3 sm:order-none col-span-4 sm:col-span-2">' +
            '<label class="block sm:hidden text-[10px] font-bold uppercase text-warmMuted mb-1">Unit</label>' +
            '<select onchange="updateRecipeRow(\'' + row.id + '\', \'unit\', this.value)" class="w-full px-2 py-2 rounded-lg bg-white border border-warmBorder text-xs sm:text-sm font-mono font-medium text-espresso focus:outline-none focus:border-terracotta">' +
              unitOptions +
            '</select>' +
          '</div>' +
          '<div class="order-3 sm:order-none col-span-4 sm:col-span-2 text-right">' +
            '<div id="line-cost-' + row.id + '" class="' + lineCostClass(row) + '">' + lineCostText(row) + '</div>' +
            '<div id="line-note-' + row.id + '" class="text-[10px] font-mono text-warmMuted">' + lineNoteText(row, sharePct) + '</div>' +
          '</div>' +
          '<div class="order-2 sm:order-none col-span-2 sm:col-span-1 self-end sm:self-auto pb-1 sm:pb-0 text-right">' +
            '<button type="button" onclick="removeRecipeRow(\'' + row.id + '\')" title="Remove ingredient" class="p-1.5 rounded-lg text-warmMuted hover:text-red-600 hover:bg-red-50 transition">' +
              '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div id="line-problem-' + row.id + '" class="mt-2 text-xs text-red-700' + (problemHtml ? '' : ' hidden') + '">' + problemHtml + '</div>' +
        '<div class="mt-2 h-1 w-full bg-warmBorder/60 rounded-full overflow-hidden">' +
          '<div id="line-bar-' + row.id + '" class="h-full bg-terracotta/70 rounded-full transition-all duration-200" style="width: ' + Math.min(100, sharePct) + '%"></div>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function updateSummaryPanelOnly() {
  var rec = state.currentRecipe;
  var fin = computeRecipeFinancials(rec);

  fin.lineDetails.forEach(function (row) {
    var costEl = document.getElementById('line-cost-' + row.id);
    var noteEl = document.getElementById('line-note-' + row.id);
    var barEl = document.getElementById('line-bar-' + row.id);
    var sharePct = fin.ingredientsTotal > 0
      ? Math.round((row.lineCost / fin.ingredientsTotal) * 100)
      : 0;
    var problemEl = document.getElementById('line-problem-' + row.id);
    if (costEl) {
      costEl.textContent = lineCostText(row);
      costEl.className = lineCostClass(row);
    }
    if (noteEl) noteEl.textContent = lineNoteText(row, sharePct);
    if (problemEl) {
      var problemHtml = lineProblemHtml(row);
      problemEl.innerHTML = problemHtml;
      problemEl.classList.toggle('hidden', !problemHtml);
    }
    if (barEl) barEl.style.width = Math.min(100, sharePct) + '%';
  });

  var servings = Math.max(1, parseInt(rec.servings, 10) || 1);
  document.getElementById('servingBadge').textContent = servings + (servings === 1 ? ' serving' : ' servings');
  var incomplete = fin.unknownCount > 0;
  var warningEl = document.getElementById('summaryCostWarning');
  warningEl.classList.toggle('hidden', !incomplete);
  warningEl.textContent = incomplete
    ? describeUnknownCosts(fin.unknownCount) + ', so the real cost and price are higher. Fix the rows marked "Cost unknown".'
    : '';
  document.getElementById('summaryIngredientsCost').textContent = formatRecipeTotal(fin.ingredientsTotal, fin);

  var extrasRow = document.getElementById('summaryExtrasRow');
  if (rec.includeExtras) {
    extrasRow.classList.remove('hidden');
    document.getElementById('summaryExtrasCost').textContent = formatMoney(fin.extrasTotal);
  } else {
    extrasRow.classList.add('hidden');
  }

  document.getElementById('summaryTotalBaseCost').textContent = formatRecipeTotal(fin.totalBaseCost, fin);
  document.getElementById('summaryPriceAtLeast').classList.toggle('hidden', !incomplete);
  document.getElementById('summarySellingPrice').textContent = formatMoney(fin.sellingPrice);
  document.getElementById('summaryPricePerServing').textContent = formatRecipeTotal(fin.pricePerServing, fin);
  document.getElementById('summaryCostPerServing').textContent = 'Cost: ' + formatRecipeTotal(fin.costPerServing, fin);
  document.getElementById('summaryNetProfit').textContent = incomplete ? '—' : '+' + formatMoney(fin.netProfit);
  document.getElementById('summaryMarginBadge').textContent = incomplete ? 'Not known yet' : fin.actualMarginPct.toFixed(1) + '% margin';
}

function updateRecipeMeta(field, value) {
  if (field === 'servings') {
    state.currentRecipe.servings = Math.max(1, parseInt(value, 10) || 1);
  } else {
    state.currentRecipe[field] = value;
  }
  saveState();
  updateSummaryPanelOnly();
}

// What each row's quantity and unit were before it became pcs, by row id. Not saved.
var amountBeforePieces = {};

// Changes the row's unit to suit its new ingredient.
function updateUnitAfterSwitch(row, ingredient) {
  var earlier = amountBeforePieces[row.id];
  // A new quantity was meant for the pieces, so the old unit no longer fits it.
  var earlierUnit = earlier && earlier.qty === row.qty ? earlier.unit : '';
  var newUnit = chooseUnitAfterSwitch(ingredient, row.unit, earlierUnit);
  if (newUnit === 'pcs' && row.unit !== 'pcs') {
    amountBeforePieces[row.id] = { qty: row.qty, unit: row.unit };
  }
  row.unit = newUnit;
}

function updateRecipeRow(rowId, field, value) {
  var row = state.currentRecipe.items.find(function (r) { return r.id === rowId; });
  if (!row) return;
  if (field === 'qty') {
    row.qty = parseFloat(value) || 0;
  } else if (field === 'ingredientId') {
    row.ingredientId = value;
    var ing = state.pantry.find(function (p) { return p.id === value; });
    if (ing) updateUnitAfterSwitch(row, ing);
    renderRecipeRows();
  } else {
    row[field] = value;
  }
  saveState();
  updateSummaryPanelOnly();
}

function addRecipeRow(specificIngredientId) {
  var defaultIng = specificIngredientId
    ? state.pantry.find(function (p) { return p.id === specificIngredientId; })
    : state.pantry[0];
  if (!defaultIng) return;

  var fam = UNIT_META[defaultIng.packUnit] ? UNIT_META[defaultIng.packUnit].family : 'weight';
  var defaultUnit = fam === 'volume' ? 'ml' : (fam === 'count' ? 'pcs' : 'g');

  state.currentRecipe.items.push({
    id: 'row-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    ingredientId: defaultIng.id,
    qty: defaultUnit === 'pcs' ? 1 : 50,
    unit: defaultUnit
  });
  saveState();
  renderRecipeRows();
  updateSummaryPanelOnly();
}

function removeRecipeRow(rowId) {
  state.currentRecipe.items = state.currentRecipe.items.filter(function (r) { return r.id !== rowId; });
  saveState();
  renderRecipeRows();
  updateSummaryPanelOnly();
}

function toggleExtras(checked) {
  state.currentRecipe.includeExtras = checked;
  saveState();
  renderCalculator();
}

function updateExtraCost(field, value) {
  state.currentRecipe.extras[field] = parseFloat(value) || 0;
  saveState();
  updateSummaryPanelOnly();
}

function setPricingMode(mode) {
  state.currentRecipe.pricingMode = mode;
  saveState();
  renderCalculator();
}

function updatePricingValue(val) {
  var num = parseFloat(val) || 0;
  if (state.currentRecipe.pricingMode === 'margin') {
    state.currentRecipe.marginPct = Math.min(90, Math.max(0, num));
    document.getElementById('marginNumberInput').value = state.currentRecipe.marginPct;
    document.getElementById('marginRangeInput').value = state.currentRecipe.marginPct;
  } else {
    state.currentRecipe.multiplier = Math.max(1, num);
    document.getElementById('multiplierNumberInput').value = state.currentRecipe.multiplier;
    document.getElementById('multiplierRangeInput').value = Math.min(8, state.currentRecipe.multiplier);
  }
  saveState();
  updateSummaryPanelOnly();
}

function makeBlankRecipe() {
  var first = state.pantry[0];
  var byPiece = !!first && isSoldByPiece(first);
  return {
    id: 'rec-' + Date.now(),
    name: 'Untitled Catering Item',
    category: 'Cakes & Tortes',
    servings: 10,
    items: first ? [
      { id: 'row-' + Date.now(), ingredientId: first.id, qty: byPiece ? 1 : 100, unit: byPiece ? 'pcs' : 'g' }
    ] : [],
    includeExtras: false,
    extras: { packaging: 0, labor: 0, overheadPct: 5 },
    pricingMode: 'multiplier',
    multiplier: 2.5,
    marginPct: 60
  };
}

function createNewBlankRecipe() {
  askBeforeReplacingCosting(function () {
    state.currentRecipe = makeBlankRecipe();
    state.blankRecipe = JSON.parse(JSON.stringify(state.currentRecipe));
    saveState();
    switchTab('calculator');
    showToast('Started a fresh recipe cost sheet');
  });
}

// Turns a recipe into text for comparing, without the ids, which are always different.
function recipeContents(recipe) {
  return JSON.stringify(recipe, function (key, value) {
    return key === 'id' ? undefined : value;
  });
}

// True if Costing holds work that is not in the Saved Menu.
function hasUnsavedCosting() {
  var current = recipeContents(state.currentRecipe);
  var saved = state.savedRecipes.find(function (r) { return r.id === state.currentRecipe.id; });
  // Not a new blank recipe: its first row depends on the pantry, which may have changed since.
  var startedAs = saved || state.blankRecipe;
  return !startedAs || current !== recipeContents(startedAs);
}

// Runs replaceIt straight away if nothing would be lost, otherwise asks first.
function askBeforeReplacingCosting(replaceIt) {
  if (!hasUnsavedCosting()) {
    replaceIt();
    return;
  }
  var name = state.currentRecipe.name.trim() || 'Unnamed Menu Item';
  askFirst({
    title: 'Replace what is in Costing?',
    message: '"' + name + '" has changes that are not saved to your menu. They will be lost.',
    confirmLabel: 'Discard changes',
    cancelLabel: 'Keep editing',
    permanent: true,
    onConfirm: replaceIt
  });
}

function saveCurrentRecipeToMenu() {
  if (!state.currentRecipe.name.trim()) {
    state.currentRecipe.name = 'Unnamed Menu Item';
    renderCalculator();
  }
  var recCopy = JSON.parse(JSON.stringify(state.currentRecipe));
  var existingIdx = state.savedRecipes.findIndex(function (r) { return r.id === recCopy.id; });
  if (existingIdx >= 0) {
    state.savedRecipes[existingIdx] = recCopy;
  } else {
    state.savedRecipes.unshift(recCopy);
  }
  saveState();
  updateBadges();
  showSavedToast('Saved "' + recCopy.name + '" to Menu');
}

// -----------------------------------------------------------------------
// 7. SAVED MENU CATALOG RENDERING
// -----------------------------------------------------------------------
function renderSavedMenu() {
  var grid = document.getElementById('savedMenuGrid');
  if (state.savedRecipes.length === 0) {
    grid.innerHTML =
      '<div class="col-span-full bg-white rounded-2xl border border-warmBorder p-10 text-center">' +
        '<p class="font-serif text-lg font-bold text-espresso">No saved menu products yet</p>' +
        '<p class="text-sm text-warmMuted mt-1">Build a recipe in the calculator and click "Save Product to Menu".</p>' +
      '</div>';
    return;
  }

  grid.innerHTML = state.savedRecipes.map(function (rec) {
    var fin = computeRecipeFinancials(rec);
    return (
      '<div class="bg-white rounded-2xl border border-warmBorder p-5 card-shadow flex flex-col justify-between">' +
        '<div>' +
          '<div class="flex items-center justify-between gap-2 mb-2">' +
            '<span class="text-[11px] font-bold uppercase tracking-wider text-terracotta bg-terracotta/10 px-2.5 py-0.5 rounded-full">' +
              escapeHtml(rec.category || 'Menu Item') +
            '</span>' +
            '<span class="text-xs font-mono text-warmMuted">' + rec.servings + ' servings</span>' +
          '</div>' +
          '<h3 class="font-serif text-lg font-bold text-espresso leading-snug">' + escapeHtml(rec.name) + '</h3>' +
          '<p class="text-xs text-warmMuted mt-1">' + rec.items.length + ' ingredients</p>' +
          (fin.unknownCount > 0
            ? '<p class="text-xs font-semibold text-red-700 mt-1">' + describeUnknownCosts(fin.unknownCount) + '. Open it to fix.</p>'
            : '') +
          '<div class="mt-4 pt-4 border-t border-warmBorder grid grid-cols-2 gap-3">' +
            '<div class="bg-alabaster rounded-xl p-2.5">' +
              '<div class="text-[11px] text-warmMuted">Base Cost</div>' +
              '<div class="font-mono text-sm font-bold text-espresso mt-0.5">' + formatRecipeTotal(fin.totalBaseCost, fin) + '</div>' +
              '<div class="text-[10px] font-mono text-warmMuted">' + formatRecipeTotal(fin.costPerServing, fin) + ' / serving</div>' +
            '</div>' +
            '<div class="bg-sageLight rounded-xl p-2.5">' +
              '<div class="text-[11px] text-sage font-medium">Menu Price</div>' +
              '<div class="font-mono text-sm font-bold text-sage mt-0.5">' + formatRecipeTotal(fin.sellingPrice, fin) + '</div>' +
              '<div class="text-[10px] font-mono text-sage">' + formatRecipeTotal(fin.pricePerServing, fin) + ' / serving</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="mt-4 pt-3 border-t border-warmBorder flex items-center justify-between gap-2">' +
          '<div class="text-xs font-mono font-semibold text-sage">' +
            (fin.unknownCount > 0
              ? 'Profit: —'
              : 'Profit: +' + formatMoney(fin.netProfit) + ' (' + fin.actualMarginPct.toFixed(0) + '%)') +
          '</div>' +
          '<div class="flex items-center gap-1.5">' +
            '<button type="button" onclick="loadRecipeIntoCalculator(\'' + rec.id + '\')" class="px-3 py-1.5 rounded-lg bg-espresso text-white text-xs font-semibold hover:bg-espresso/90 transition">' +
              'Open &amp; Edit' +
            '</button>' +
            '<button type="button" onclick="deleteSavedRecipe(\'' + rec.id + '\')" title="Delete saved recipe" class="p-1.5 rounded-lg text-warmMuted hover:text-red-600 hover:bg-red-50 transition">' +
              '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function loadRecipeIntoCalculator(recipeId) {
  var found = state.savedRecipes.find(function (r) { return r.id === recipeId; });
  if (!found) return;
  askBeforeReplacingCosting(function () {
    state.currentRecipe = JSON.parse(JSON.stringify(found));
    saveState();
    switchTab('calculator');
    showToast('Loaded "' + found.name + '"');
  });
}

function deleteSavedRecipe(recipeId) {
  askToDelete('recipe', recipeId);
}
