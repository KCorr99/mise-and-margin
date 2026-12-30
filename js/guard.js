// -----------------------------------------------------------------------
// GUARD: ASKS BEFORE ANYTHING IS DELETED OR REPLACED
// -----------------------------------------------------------------------
var guardOnConfirm = null;

// Opens the "are you sure?" popup. Nothing happens unless she agrees, and then
// onConfirm runs. Options:
//   title, message, confirmLabel, cancelLabel
//   permanent: true    red button, and adds "This cannot be undone."
//   offerBackup: true  shows a Download backup button
function askFirst(options) {
  var message = options.message + (options.permanent ? '\n\nThis cannot be undone.' : '');
  var dialog = document.getElementById('guardDialog');

  try {
    document.getElementById('guardTitle').textContent = options.title;
    document.getElementById('guardMessage').textContent = message;
    document.getElementById('guardBackupBtn').classList.toggle('hidden', !options.offerBackup);
    document.getElementById('guardBackupResult').textContent = '';

    var cancelBtn = document.getElementById('guardCancelBtn');
    cancelBtn.textContent = options.cancelLabel || 'Cancel';

    var confirmBtn = document.getElementById('guardConfirmBtn');
    confirmBtn.textContent = options.confirmLabel;
    confirmBtn.classList.toggle('bg-red-600', !!options.permanent);
    confirmBtn.classList.toggle('bg-espresso', !options.permanent);

    guardOnConfirm = options.onConfirm;
    dialog.showModal();
    cancelBtn.focus();
  } catch (e) {
    // The popup could not open, so use the browser's own one instead.
    console.warn('Could not open the popup:', e);
    guardOnConfirm = null;
    if (confirm(options.title + '\n\n' + message)) options.onConfirm();
  }
}

function answerGuard(agreed) {
  var action = guardOnConfirm;
  guardOnConfirm = null;
  document.getElementById('guardDialog').close();
  if (agreed && action) action();
}
