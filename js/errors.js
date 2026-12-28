window.onerror = function (message, source, lineno) {
  var banner = document.getElementById('globalErrorBanner');
  var text = document.getElementById('globalErrorText');
  if (banner && text) {
    var file = String(source || '').split('/').pop();
    text.textContent = 'App Error (' + (file ? file + ', ' : '') + 'Line ' + lineno + '): ' + message;
    banner.classList.remove('hidden');
  }
  return false;
};
