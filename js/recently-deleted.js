// -----------------------------------------------------------------------
// RECENTLY DELETED: RESTORE THINGS REMOVED BY MISTAKE
// -----------------------------------------------------------------------
// Each entry in state.recentlyDeleted looks like:
//   { id, kind, item, index, deletedAt }
// "item" is the deleted thing, unchanged. "index" is where it was in its list.
var DELETED_KINDS = {
  pantry: { list: 'pantry', label: 'Ingredient', nameField: 'name' },
  recipe: { list: 'savedRecipes', label: 'Menu item', nameField: 'name' },
  order: { list: 'orders', label: 'Order', nameField: 'title' },
  scaleLog: { list: 'scaleLogs', label: 'Event log', nameField: 'title' }
};

function getItemName(kind, item) {
  return item[DELETED_KINDS[kind].nameField] || item.clientName || 'Untitled';
}

// Asks first, then moves the item to Recently deleted. "warning" is optional extra text.
function askToDelete(kind, itemId, warning) {
  var item = state[DELETED_KINDS[kind].list].find(function (x) { return x.id === itemId; });
  if (!item) return;
  askFirst({
    title: 'Delete "' + getItemName(kind, item) + '"?',
    message: (warning ? warning + '\n\n' : '') + 'You can restore it from Recently deleted.',
    confirmLabel: 'Delete',
    cancelLabel: 'Keep it',
    onConfirm: function () { moveToRecentlyDeleted(kind, itemId); }
  });
}

function moveToRecentlyDeleted(kind, itemId) {
  var list = state[DELETED_KINDS[kind].list];
  var index = list.findIndex(function (x) { return x.id === itemId; });
  if (index === -1) return;

  var item = list.splice(index, 1)[0];
  var entry = {
    id: 'del-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    kind: kind,
    item: item,
    index: index,
    deletedAt: new Date().toISOString()
  };
  state.recentlyDeleted.unshift(entry);

  var saved = saveState();
  renderAll();
  // Keeping the item takes up space, so a full device cannot save this delete.
  if (!saved && storageIsFull) {
    askToDeleteForever(entry.id, 'Storage is full, so this delete is not saved yet. Deleting it forever frees up space.');
    return;
  }
  showSavedToast('Deleted "' + getItemName(kind, item) + '"', function () { restoreDeleted(entry.id); });
}

function restoreDeleted(entryId) {
  var entry = state.recentlyDeleted.find(function (e) { return e.id === entryId; });
  if (!entry) return;

  var kind = DELETED_KINDS[entry.kind];
  var list = state[kind.list];
  var item = entry.item;

  // A deleted recipe can be saved again from Costing. Keep both copies.
  var alreadyThere = list.some(function (x) { return x.id === item.id; });
  if (alreadyThere) {
    item.id = item.id + '-restored-' + Date.now();
    item[kind.nameField] = getItemName(entry.kind, item) + ' (restored)';
  }

  list.splice(Math.min(entry.index, list.length), 0, item);
  removeDeletedEntry(entryId);

  saveState();
  renderAll();
  renderRecentlyDeleted();
  showSavedToast('Restored "' + getItemName(entry.kind, item) + '"');
}

function removeDeletedEntry(entryId) {
  state.recentlyDeleted = state.recentlyDeleted.filter(function (e) { return e.id !== entryId; });
}

// Extra text for deleting forever: names the recipes that still use these ingredients.
function describeAffectedRecipes(entries) {
  var names = [];
  entries.forEach(function (entry) {
    if (entry.kind !== 'pantry') return;
    findRecipesUsing(entry.item.id).forEach(function (name) {
      if (names.indexOf(name) === -1) names.push(name);
    });
  });
  if (names.length === 0) return '';
  return '\n\nRecipes still using a deleted ingredient: ' + names.join(', ') + '. Their costs will stay incomplete until you choose another ingredient in them.';
}

// "reason" is optional and replaces the usual message.
function askToDeleteForever(entryId, reason) {
  var entry = state.recentlyDeleted.find(function (e) { return e.id === entryId; });
  if (!entry) return;
  var name = getItemName(entry.kind, entry.item);
  askFirst({
    title: 'Delete "' + name + '" forever?',
    message: (reason || 'It will be removed from Recently deleted.') + describeAffectedRecipes([entry]),
    confirmLabel: 'Delete forever',
    permanent: true,
    onConfirm: function () {
      removeDeletedEntry(entryId);
      saveState();
      updateBadges();
      renderRecentlyDeleted();
      showSavedToast('Deleted "' + name + '" forever');
    }
  });
}

function askToEmptyRecentlyDeleted() {
  var count = state.recentlyDeleted.length;
  if (count === 0) return;
  askFirst({
    title: 'Empty Recently deleted?',
    message: (count === 1 ? 'The 1 item in it will be deleted forever.' : 'All ' + count + ' items in it will be deleted forever.') +
      describeAffectedRecipes(state.recentlyDeleted),
    confirmLabel: 'Delete forever',
    permanent: true,
    onConfirm: function () {
      state.recentlyDeleted = [];
      saveState();
      updateBadges();
      renderRecentlyDeleted();
      showSavedToast('Recently deleted is empty');
    }
  });
}

function openRecentlyDeleted() {
  renderRecentlyDeleted();
  var modal = document.getElementById('recentlyDeletedModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.getElementById('recentlyDeletedCloseBtn').focus();
}

function closeRecentlyDeleted() {
  var modal = document.getElementById('recentlyDeletedModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function renderRecentlyDeleted() {
  var entries = state.recentlyDeleted;
  document.getElementById('emptyRecentlyDeletedBtn').classList.toggle('hidden', entries.length === 0);

  var container = document.getElementById('recentlyDeletedList');
  if (entries.length === 0) {
    container.innerHTML = '<p class="py-8 text-center text-sm text-warmMuted">Nothing here. Things you delete will wait here until you remove them.</p>';
    return;
  }

  container.innerHTML = entries.map(function (entry) {
    var deletedOn = new Date(entry.deletedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    return (
      '<div class="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">' +
        '<div class="min-w-0">' +
          '<p class="text-sm font-semibold text-espresso break-words">' + escapeHtml(getItemName(entry.kind, entry.item)) + '</p>' +
          '<p class="text-xs text-warmMuted">' + DELETED_KINDS[entry.kind].label + ' &bull; Deleted ' + deletedOn + '</p>' +
        '</div>' +
        '<div class="flex items-center gap-2 shrink-0">' +
          '<button type="button" onclick="restoreDeleted(\'' + entry.id + '\')" class="px-3 py-2 rounded-lg bg-sage text-white text-xs font-semibold hover:bg-sage/90 transition">Restore</button>' +
          '<button type="button" onclick="askToDeleteForever(\'' + entry.id + '\')" class="px-3 py-2 rounded-lg text-xs font-semibold text-red-700 hover:bg-red-50 transition">Delete forever</button>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}
