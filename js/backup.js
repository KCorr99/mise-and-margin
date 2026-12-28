// Chooses the message shown when a save fails.
function describeSaveFailure(error) {
  var storageFull = error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
  if (storageFull) {
    return 'Storage is full, so your latest changes are NOT saved. Download a backup first. Then edit older orders and remove their photos to free up space.';
  }
  return 'Your latest changes are NOT saved. Download a backup now, before you close this page.';
}

function showDataWarning(message, canDeleteKeptCopy) {
  document.getElementById('dataWarningText').textContent = message;
  document.getElementById('deleteKeptCopyBtn').classList.toggle('hidden', !canDeleteKeptCopy);
  document.getElementById('dataWarning').classList.remove('hidden');
}

function hideDataWarning() {
  document.getElementById('dataWarning').classList.add('hidden');
}

// Use instead of showToast after saveState(), so a failed save never looks like a success.
function showSavedToast(msg) {
  if (!lastSaveFailed) showToast(msg);
}

function collectUnreadableData() {
  var found = [];
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var key = localStorage.key(i);
      if (key.indexOf(UNREADABLE_PREFIX) === 0) found.push(localStorage.getItem(key));
    }
    if (savesPaused) found.push(localStorage.getItem(STORAGE_KEY));
  } catch (e) {
    console.warn('Could not check for unreadable data:', e);
  }
  return found;
}

function downloadBackup() {
  try {
    var now = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    var stamp = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate()) +
      '-' + pad(now.getHours()) + pad(now.getMinutes());
    var backup = {
      app: 'Mise & Margin',
      backupVersion: 1,
      createdAt: now.toISOString(),
      site: location.host,
      state: state,
      unreadableData: collectUnreadableData()
    };
    var url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    var link = document.createElement('a');
    link.href = url;
    link.download = 'mise-and-margin-backup-' + stamp + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
    showToast('Check your downloads for the backup file.');
  } catch (e) {
    console.warn('Could not create backup:', e);
    showToast('Backup failed. Keep this page open and try again.');
  }
}

// Clears the reminder once the old data is recovered. Current data is not touched.
function confirmDeleteKeptCopy() {
  var ok = confirm('Delete the old copy?\n\nOnly do this if you have got your old data back or no longer need it. Your current recipes, pantry, orders and event logs will stay. This cannot be undone.');
  if (!ok) return;
  removeUnreadableCopies();
  hideDataWarning();
  showKeptDataReminder();
}

function confirmResetAppData() {
  var ok = confirm('Erase everything on this device?\n\nThis deletes all your recipes, pantry items, orders and event logs, and puts the sample data back. It cannot be undone. Download a backup first.');
  if (!ok) return;
  removeUnreadableCopies();
  resetDemoData();
}
