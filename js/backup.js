function isStorageFullError(error) {
  return !!error && (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED');
}

// Chooses the message shown when a save fails.
function describeSaveFailure(error) {
  if (isStorageFullError(error)) {
    return 'Storage is full, so your latest changes are NOT saved. Download a backup first. Then empty Recently deleted, or remove photos from older orders, to free up space.';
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
function showSavedToast(msg, onUndo) {
  if (!lastSaveFailed) showToast(msg, onUndo);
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

// An open popup covers the toast, so the result is shown inside the popup too.
function showBackupResult(msg) {
  showToast(msg);
  document.getElementById('guardBackupResult').textContent = msg;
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
    showBackupResult('Check your downloads for the backup file.');
  } catch (e) {
    console.warn('Could not create backup:', e);
    showBackupResult('Backup failed. Keep this page open and try again.');
  }
}

// Clears the reminder once the old data is recovered. Current data is not touched.
function confirmDeleteKeptCopy() {
  askFirst({
    title: 'Delete the old copy?',
    message: 'Only do this if you have got your old data back or no longer need it. Your current recipes, pantry, orders and event logs will stay.',
    confirmLabel: 'Delete old copy',
    permanent: true,
    offerBackup: true,
    onConfirm: function () {
      removeUnreadableCopies();
      hideDataWarning();
      showKeptDataReminder();
    }
  });
}

function confirmResetAppData() {
  askFirst({
    title: 'Erase everything on this device?',
    message: 'This deletes all your recipes, pantry items, orders and event logs, and everything in Recently deleted. The sample data is put back. Download a backup first.',
    confirmLabel: 'Erase everything',
    permanent: true,
    offerBackup: true,
    onConfirm: function () {
      removeUnreadableCopies();
      resetDemoData();
    }
  });
}
