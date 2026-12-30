// -----------------------------------------------------------------------
// 6. INGREDIENT PANTRY DATABASE LOGIC & RENDERING
// -----------------------------------------------------------------------
function renderPantryTable() {
  var tbody = document.getElementById('pantryTableBody');
  var query = (document.getElementById('pantrySearchInput').value || '').toLowerCase().trim();
  var sym = (CURRENCIES[state.currency] && CURRENCIES[state.currency].symbol) || '$';

  var filtered = state.pantry.filter(function (item) {
    return item.name.toLowerCase().indexOf(query) !== -1 || item.packUnit.toLowerCase().indexOf(query) !== -1;
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="py-10 text-center text-warmMuted text-sm">No matching ingredients found in your pantry.</td></tr>';
    return;
  }

  var packUnits = ['g', 'kg', 'oz', 'lb', 'ml', 'L', 'cup', 'fl oz', 'pcs'];

  tbody.innerHTML = filtered.map(function (item) {
    var unitOptions = packUnits.map(function (u) {
      return '<option value="' + u + '" ' + (u === item.packUnit ? 'selected' : '') + '>' + u + '</option>';
    }).join('');

    return (
      '<tr class="hover:bg-alabaster/70 transition">' +
        '<td class="py-3 px-4 sm:px-6 font-semibold text-espresso">' +
          '<input type="text" value="' + escapeHtml(item.name) + '" onchange="updatePantryItem(\'' + item.id + '\', \'name\', this.value)" class="w-full bg-transparent border-b border-transparent hover:border-warmBorder focus:border-terracotta focus:outline-none py-0.5 font-semibold text-espresso" />' +
        '</td>' +
        '<td class="py-3 px-3">' +
          '<input type="number" min="0.001" step="any" value="' + item.packQty + '" oninput="updatePantryItem(\'' + item.id + '\', \'packQty\', this.value)" class="w-20 px-2.5 py-1.5 rounded-lg bg-alabaster border border-warmBorder font-mono font-semibold text-espresso focus:bg-white focus:outline-none focus:border-terracotta" />' +
        '</td>' +
        '<td class="py-3 px-3">' +
          '<select onchange="updatePantryItem(\'' + item.id + '\', \'packUnit\', this.value)" class="px-2.5 py-1.5 rounded-lg bg-alabaster border border-warmBorder font-mono font-medium text-espresso focus:bg-white focus:outline-none focus:border-terracotta">' +
            unitOptions +
          '</select>' +
        '</td>' +
        '<td class="py-3 px-3">' +
          '<div class="relative inline-block">' +
            '<span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-warmMuted">' + sym + '</span>' +
            '<input type="number" min="0" step="0.01" value="' + item.packPrice + '" oninput="updatePantryItem(\'' + item.id + '\', \'packPrice\', this.value)" class="w-28 pl-6 pr-2.5 py-1.5 rounded-lg bg-alabaster border border-warmBorder font-mono font-semibold text-espresso focus:bg-white focus:outline-none focus:border-terracotta" />' +
          '</div>' +
        '</td>' +
        '<td id="norm-cost-' + item.id + '" class="py-3 px-4 font-mono text-xs text-sage font-semibold">' +
          getNormalizedUnitDisplay(item, sym) +
        '</td>' +
        '<td class="py-3 px-4 text-right">' +
          '<button type="button" onclick="deletePantryItem(\'' + item.id + '\')" title="Delete ingredient" class="p-1.5 rounded-lg text-warmMuted hover:text-red-600 hover:bg-red-50 transition">' +
            '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>' +
          '</button>' +
        '</td>' +
      '</tr>'
    );
  }).join('');
}

function updatePantryItem(id, field, value) {
  var item = state.pantry.find(function (p) { return p.id === id; });
  if (!item) return;
  if (field === 'packQty') {
    item.packQty = Math.max(0.0001, parseFloat(value) || 0);
  } else if (field === 'packPrice') {
    item.packPrice = Math.max(0, parseFloat(value) || 0);
  } else {
    item[field] = value;
  }

  var sym = (CURRENCIES[state.currency] && CURRENCIES[state.currency].symbol) || '$';
  var normCell = document.getElementById('norm-cost-' + id);
  if (normCell) {
    normCell.textContent = getNormalizedUnitDisplay(item, sym);
  }
  saveState();
}

function handleAddPantryItem(e) {
  e.preventDefault();
  var name = document.getElementById('newIngName').value.trim();
  var packQty = parseFloat(document.getElementById('newIngQty').value);
  var packUnit = document.getElementById('newIngUnit').value;
  var packPrice = parseFloat(document.getElementById('newIngPrice').value);

  if (!name || !(packQty > 0) || packPrice < 0) return;

  state.pantry.unshift({
    id: 'ing-' + Date.now(),
    name: name,
    packQty: packQty,
    packUnit: packUnit,
    packPrice: packPrice
  });

  document.getElementById('newIngName').value = '';
  document.getElementById('newIngQty').value = '';
  document.getElementById('newIngPrice').value = '';

  saveState();
  updateBadges();
  renderPantryTable();
  showSavedToast('Added "' + name + '" to Ingredient Pantry');
}

// Returns the names of the recipes that use this ingredient, for the delete warning.
// Includes the recipe open in Costing if it has unsaved changes.
function findRecipesUsing(ingredientId) {
  function usesIt(recipe) {
    return (recipe.items || []).some(function (row) { return row.ingredientId === ingredientId; });
  }

  var found = state.savedRecipes.filter(usesIt);
  var names = found.map(function (r) { return r.name; });

  var current = state.currentRecipe;
  var alreadyNamed = found.some(function (r) { return r.id === current.id; });
  if (!alreadyNamed && hasUnsavedCosting() && usesIt(current)) {
    names.push((current.name.trim() || 'Unnamed Menu Item') + ' (open in Costing)');
  }
  return names;
}

function deletePantryItem(id) {
  if (state.pantry.length <= 1) {
    showToast('Keep at least one ingredient in your pantry');
    return;
  }
  var recipeNames = findRecipesUsing(id);
  var warning = '';
  if (recipeNames.length === 1) {
    warning = '1 recipe uses it: ' + recipeNames[0] + '. Its cost will be too low until you restore it.';
  } else if (recipeNames.length > 1) {
    warning = recipeNames.length + ' recipes use it: ' + recipeNames.join(', ') + '. Their costs will be too low until you restore it.';
  }
  askToDelete('pantry', id, warning);
}

function openQuickAddIngredientModal() {
  var modal = document.getElementById('quickAddModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.getElementById('modalIngName').focus();
}

function closeQuickAddModal() {
  var modal = document.getElementById('quickAddModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function handleQuickAddSubmit(e) {
  e.preventDefault();
  var name = document.getElementById('modalIngName').value.trim();
  var packQty = parseFloat(document.getElementById('modalIngQty').value);
  var packUnit = document.getElementById('modalIngUnit').value;
  var packPrice = parseFloat(document.getElementById('modalIngPrice').value);

  if (!name || !(packQty > 0)) return;

  var newId = 'ing-' + Date.now();
  state.pantry.unshift({
    id: newId,
    name: name,
    packQty: packQty,
    packUnit: packUnit,
    packPrice: packPrice
  });

  document.getElementById('modalIngName').value = '';
  document.getElementById('modalIngPrice').value = '';
  closeQuickAddModal();

  addRecipeRow(newId);
  updateBadges();
  showSavedToast('Added "' + name + '" & inserted into recipe');
}
