// -----------------------------------------------------------------------
// 9. EVENT SCALE LOG MODULE (FIRST-TIME LARGE ORDER LOGGER & AUTO-SCALER)
// -----------------------------------------------------------------------
function toggleNewScaleLogForm(forceState) {
  var form = document.getElementById('newScaleLogForm');
  var shouldShow = typeof forceState === 'boolean' ? forceState : form.classList.contains('hidden');
  if (shouldShow) {
    form.classList.remove('hidden');
    document.getElementById('scaleLogDateInput').value = new Date().toISOString().split('T')[0];
    if (draftScaleLogRows.length === 0) {
      draftScaleLogRows = [
        { id: 'd-1', name: '', qty: '', unit: 'kg', totalCost: '', feedback: 'Just right', adjustPct: 0 },
        { id: 'd-2', name: '', qty: '', unit: 'kg', totalCost: '', feedback: 'Just right', adjustPct: 0 }
      ];
    }
    renderScaleLogDraftRows();
  } else {
    form.classList.add('hidden');
  }
}

function addScaleLogDraftRow() {
  draftScaleLogRows.push({
    id: 'd-' + Date.now() + Math.random().toString(36).slice(2, 5),
    name: '',
    qty: '',
    unit: 'kg',
    totalCost: '',
    feedback: 'Just right',
    adjustPct: 0
  });
  renderScaleLogDraftRows();
}

function removeScaleLogDraftRow(id) {
  draftScaleLogRows = draftScaleLogRows.filter(function (r) { return r.id !== id; });
  renderScaleLogDraftRows();
}

function updateScaleLogDraftRow(id, field, val) {
  var row = draftScaleLogRows.find(function (r) { return r.id === id; });
  if (!row) return;
  if (field === 'adjustPreset') {
    var pct = parseInt(val, 10) || 0;
    row.adjustPct = pct;
    row.feedback = pct > 0 ? ('Ran low (+' + pct + '% next time)') : (pct < 0 ? ('Too much leftover (' + pct + '% next time)') : 'Just right');
  } else {
    row[field] = val;
  }
}

function renderScaleLogDraftRows() {
  var container = document.getElementById('scaleLogDraftRowsContainer');
  var unitOpts = ['kg', 'g', 'lb', 'L', 'ml', 'pcs', 'bags', 'trays'];

  container.innerHTML = draftScaleLogRows.map(function (row) {
    var unitSelectHtml = unitOpts.map(function (u) {
      return '<option value="' + u + '" ' + (u === row.unit ? 'selected' : '') + '>' + u + '</option>';
    }).join('');

    return (
      '<div class="grid grid-cols-12 gap-2 items-center bg-alabaster p-2.5 rounded-xl border border-warmBorder">' +
        '<div class="col-span-12 sm:col-span-4">' +
          '<input type="text" required value="' + escapeHtml(row.name) + '" oninput="updateScaleLogDraftRow(\'' + row.id + '\', \'name\', this.value)" placeholder="Item bought (e.g., Chicken Pieces)" class="w-full px-3 py-1.5 rounded-lg bg-white border border-warmBorder text-xs sm:text-sm font-medium text-espresso focus:outline-none focus:border-sage" />' +
        '</div>' +
        '<div class="col-span-4 sm:col-span-2">' +
          '<input type="number" required min="0.01" step="any" value="' + row.qty + '" oninput="updateScaleLogDraftRow(\'' + row.id + '\', \'qty\', this.value)" placeholder="Qty (45)" class="w-full px-2.5 py-1.5 rounded-lg bg-white border border-warmBorder text-xs sm:text-sm font-mono font-semibold text-espresso focus:outline-none focus:border-sage" />' +
        '</div>' +
        '<div class="col-span-3 sm:col-span-1">' +
          '<select onchange="updateScaleLogDraftRow(\'' + row.id + '\', \'unit\', this.value)" class="w-full px-1.5 py-1.5 rounded-lg bg-white border border-warmBorder text-xs font-mono text-espresso focus:outline-none focus:border-sage">' +
            unitSelectHtml +
          '</select>' +
        '</div>' +
        '<div class="col-span-5 sm:col-span-2">' +
          '<input type="number" min="0" step="0.01" value="' + row.totalCost + '" oninput="updateScaleLogDraftRow(\'' + row.id + '\', \'totalCost\', this.value)" placeholder="Total Cost" class="w-full px-2.5 py-1.5 rounded-lg bg-white border border-warmBorder text-xs sm:text-sm font-mono text-espresso focus:outline-none focus:border-sage" />' +
        '</div>' +
        '<div class="col-span-10 sm:col-span-2">' +
          '<select onchange="updateScaleLogDraftRow(\'' + row.id + '\', \'adjustPreset\', this.value)" class="w-full px-2 py-1.5 rounded-lg bg-white border border-warmBorder text-xs text-espresso focus:outline-none focus:border-sage">' +
            '<option value="0" ' + (row.adjustPct === 0 ? 'selected' : '') + '>Spot on (0%)</option>' +
            '<option value="10" ' + (row.adjustPct === 10 ? 'selected' : '') + '>Ran low (+10%)</option>' +
            '<option value="20" ' + (row.adjustPct === 20 ? 'selected' : '') + '>Way too low (+20%)</option>' +
            '<option value="-10" ' + (row.adjustPct === -10 ? 'selected' : '') + '>Excess leftover (-10%)</option>' +
            '<option value="-20" ' + (row.adjustPct === -20 ? 'selected' : '') + '>Way too much (-20%)</option>' +
          '</select>' +
        '</div>' +
        '<div class="col-span-2 sm:col-span-1 text-right">' +
          '<button type="button" onclick="removeScaleLogDraftRow(\'' + row.id + '\')" class="p-1.5 rounded-lg text-warmMuted hover:text-red-600">&times;</button>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function handleSaveNewScaleLog(e) {
  e.preventDefault();
  var title = document.getElementById('scaleLogTitleInput').value.trim();
  var originalPortions = Math.max(1, parseInt(document.getElementById('scaleLogPortionsInput').value, 10) || 1);
  var eventDate = document.getElementById('scaleLogDateInput').value;
  var notes = document.getElementById('scaleLogNotesInput').value.trim();

  var validItems = draftScaleLogRows
    .filter(function (r) { return r.name.trim() && parseFloat(r.qty) > 0; })
    .map(function (r) {
      return {
        id: 'sci-' + Date.now() + Math.random().toString(36).slice(2, 5),
        name: r.name.trim(),
        qty: parseFloat(r.qty),
        unit: r.unit,
        totalCost: parseFloat(r.totalCost) || 0,
        feedback: r.feedback || 'Just right',
        adjustPct: parseInt(r.adjustPct, 10) || 0
      };
    });

  if (!title || validItems.length === 0) return;

  var newLog = {
    id: 'scale-' + Date.now(),
    title: title,
    originalPortions: originalPortions,
    eventDate: eventDate,
    notes: notes,
    items: validItems
  };

  state.scaleLogs.unshift(newLog);
  scaleTargetsByLogId[newLog.id] = {
    targetPortions: Math.max(10, Math.round(originalPortions / 2)),
    applyAdjustments: true
  };

  document.getElementById('scaleLogTitleInput').value = '';
  document.getElementById('scaleLogPortionsInput').value = '';
  document.getElementById('scaleLogNotesInput').value = '';
  draftScaleLogRows = [];
  toggleNewScaleLogForm(false);

  saveState();
  updateBadges();
  renderScaleLogs();
  showSavedToast('Logged "' + title + '" (' + originalPortions + ' portions)');
}

function updateScaleTarget(logId, targetPortions) {
  if (!scaleTargetsByLogId[logId]) {
    scaleTargetsByLogId[logId] = { targetPortions: 100, applyAdjustments: true };
  }
  scaleTargetsByLogId[logId].targetPortions = Math.max(1, parseInt(targetPortions, 10) || 1);
  renderScaleLogs();
}

function toggleScaleAdjustment(logId, checked) {
  if (!scaleTargetsByLogId[logId]) {
    scaleTargetsByLogId[logId] = { targetPortions: 100, applyAdjustments: checked };
  } else {
    scaleTargetsByLogId[logId].applyAdjustments = checked;
  }
  renderScaleLogs();
}

function deleteScaleLog(logId) {
  state.scaleLogs = state.scaleLogs.filter(function (l) { return l.id !== logId; });
  saveState();
  updateBadges();
  renderScaleLogs();
  showSavedToast('Deleted event scale log');
}

function copyScaledShoppingList(logId) {
  var log = state.scaleLogs.find(function (l) { return l.id === logId; });
  if (!log) return;
  var cfg = scaleTargetsByLogId[log.id] || { targetPortions: Math.round(log.originalPortions / 2), applyAdjustments: true };
  var ratio = cfg.targetPortions / log.originalPortions;

  var totalEstCost = 0;
  var lines = [
    'SCALED SHOPPING LIST: ' + log.title,
    'Target Yield: ' + cfg.targetPortions + ' portions (scaled from ' + log.originalPortions + ' portions)',
    '----------------------------------------'
  ];

  log.items.forEach(function (item) {
    var adjFactor = cfg.applyAdjustments ? (1 + (item.adjustPct || 0) / 100) : 1;
    var scaledQty = item.qty * ratio * adjFactor;
    var scaledCost = (item.totalCost || 0) * ratio * adjFactor;
    totalEstCost += scaledCost;
    var formattedQty = Math.floor(scaledQty) === scaledQty ? String(scaledQty) : scaledQty.toFixed(2);
    lines.push('• ' + formattedQty + ' ' + item.unit + ' — ' + item.name + ' (~' + formatMoney(scaledCost) + ')');
  });

  lines.push('----------------------------------------');
  lines.push('Estimated Total Spend: ' + formatMoney(totalEstCost) + ' (' + formatMoney(totalEstCost / cfg.targetPortions) + ' / portion)');

  copyTextSafely(lines.join('\n'), 'Copied ' + cfg.targetPortions + '-portion shopping list!');
}

function renderScaleLogs() {
  var container = document.getElementById('scaleLogsListContainer');
  if (state.scaleLogs.length === 0) {
    container.innerHTML =
      '<div class="bg-white rounded-2xl border border-warmBorder p-10 text-center">' +
        '<p class="font-serif text-lg font-bold text-espresso">No large batch events logged yet</p>' +
        '<p class="text-sm text-warmMuted mt-1">Click "+ Log New Event Purchase" above after catering a big event so you can auto-scale next time.</p>' +
      '</div>';
    return;
  }

  var presets = [50, 100, 150, 250, 300];

  container.innerHTML = state.scaleLogs.map(function (log) {
    if (!scaleTargetsByLogId[log.id]) {
      scaleTargetsByLogId[log.id] = {
        targetPortions: Math.max(10, Math.round(log.originalPortions / 2)),
        applyAdjustments: true
      };
    }
    var cfg = scaleTargetsByLogId[log.id];
    var ratio = cfg.targetPortions / log.originalPortions;

    var origTotalSpend = log.items.reduce(function (sum, it) { return sum + (parseFloat(it.totalCost) || 0); }, 0);
    var scaledTotalSpend = 0;

    var rowsHtml = log.items.map(function (item) {
      var adjPct = item.adjustPct || 0;
      var adjFactor = cfg.applyAdjustments ? (1 + adjPct / 100) : 1;
      var scaledQty = item.qty * ratio * adjFactor;
      var scaledCost = (item.totalCost || 0) * ratio * adjFactor;
      scaledTotalSpend += scaledCost;

      var fmtOrig = Math.floor(item.qty) === item.qty ? String(item.qty) : item.qty.toFixed(2);
      var fmtScaled = scaledQty >= 10 ? scaledQty.toFixed(1).replace(/\.0$/, '') : scaledQty.toFixed(2).replace(/\.00$/, '');

      var feedbackBadge = adjPct > 0
        ? '<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">+' + adjPct + '% tweak</span>'
        : (adjPct < 0
          ? '<span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800 border border-sky-200">' + adjPct + '% tweak</span>'
          : '<span class="text-[10px] font-medium text-warmMuted">Spot on</span>');

      return (
        '<tr class="hover:bg-alabaster/70 transition">' +
          '<td class="py-2.5 px-3 sm:px-4 font-semibold text-espresso">' +
            '<div>' + escapeHtml(item.name) + '</div>' +
            '<div class="text-[11px] font-normal text-warmMuted">' + escapeHtml(item.feedback || '') + '</div>' +
          '</td>' +
          '<td class="py-2.5 px-3 font-mono text-xs text-warmMuted">' +
            fmtOrig + ' ' + escapeHtml(item.unit) + ' <span class="text-[11px]">(' + formatMoney(item.totalCost) + ')</span>' +
          '</td>' +
          '<td class="py-2.5 px-3">' + feedbackBadge + '</td>' +
          '<td class="py-2.5 px-3 font-mono text-sm font-bold text-sage bg-sageLight/45">' +
            fmtScaled + ' ' + escapeHtml(item.unit) +
          '</td>' +
          '<td class="py-2.5 px-3 sm:px-4 text-right font-mono text-xs sm:text-sm font-bold text-espresso bg-sageLight/45">' +
            formatMoney(scaledCost) +
          '</td>' +
        '</tr>'
      );
    }).join('');

    var presetsHtml = presets.map(function (preset) {
      var cls = cfg.targetPortions === preset
        ? 'bg-sage text-white'
        : 'bg-white border border-warmBorder text-warmMuted hover:text-espresso';
      return '<button type="button" onclick="updateScaleTarget(\'' + log.id + '\', ' + preset + ')" class="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold transition ' + cls + '">' + preset + '</button>';
    }).join('');

    return (
      '<div class="bg-white rounded-2xl border border-warmBorder overflow-hidden card-shadow">' +
        '<div class="p-5 sm:p-6 border-b border-warmBorder flex flex-col lg:flex-row lg:items-center justify-between gap-4">' +
          '<div>' +
            '<div class="flex flex-wrap items-center gap-2 mb-1">' +
              '<span class="text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-espresso text-white">Baseline: ' + log.originalPortions + ' Portions</span>' +
              (log.eventDate ? '<span class="text-xs font-mono text-warmMuted">Logged ' + formatFriendlyDate(log.eventDate) + '</span>' : '') +
              '<span class="text-xs font-mono text-warmMuted">&bull; Spent ' + formatMoney(origTotalSpend) + ' (' + formatMoney(origTotalSpend / log.originalPortions) + '/portion)</span>' +
            '</div>' +
            '<h3 class="font-serif text-xl font-bold text-espresso">' + escapeHtml(log.title) + '</h3>' +
            (log.notes ? '<p class="text-xs sm:text-sm text-warmMuted mt-1">' + escapeHtml(log.notes) + '</p>' : '') +
          '</div>' +
          '<div class="flex items-center gap-2 self-start lg:self-center">' +
            '<button type="button" onclick="copyScaledShoppingList(\'' + log.id + '\')" class="px-3.5 py-2 rounded-xl bg-terracotta hover:bg-terracottaDark text-white text-xs font-semibold transition shadow-sm flex items-center gap-1.5">' +
              '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>' +
              'Copy Scaled Shopping List' +
            '</button>' +
            '<button type="button" onclick="deleteScaleLog(\'' + log.id + '\')" title="Delete log" class="p-2 rounded-xl text-warmMuted hover:text-red-600 hover:bg-red-50 transition">' +
              '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="bg-alabaster px-5 sm:px-6 py-4 border-b border-warmBorder flex flex-col md:flex-row md:items-center justify-between gap-4">' +
          '<div class="flex flex-wrap items-center gap-3">' +
            '<label class="text-xs font-bold uppercase tracking-wider text-sage">Scale For Next Event:</label>' +
            '<div class="flex items-center gap-1.5">' +
              '<input type="number" min="1" step="1" value="' + cfg.targetPortions + '" oninput="updateScaleTarget(\'' + log.id + '\', this.value)" class="w-24 px-3 py-1.5 rounded-xl bg-white border-2 border-sage font-mono text-sm font-bold text-espresso focus:outline-none" />' +
              '<span class="text-xs font-semibold text-warmMuted">portions</span>' +
            '</div>' +
            '<div class="flex items-center gap-1">' + presetsHtml + '</div>' +
          '</div>' +
          '<div class="flex flex-wrap items-center gap-4">' +
            '<label class="inline-flex items-center gap-2 text-xs font-semibold text-espresso cursor-pointer">' +
              '<input type="checkbox" ' + (cfg.applyAdjustments ? 'checked' : '') + ' onchange="toggleScaleAdjustment(\'' + log.id + '\', this.checked)" class="rounded accent-sage w-4 h-4" />' +
              'Apply post-event tweaks (+10% onions, etc.)' +
            '</label>' +
            '<div class="px-3.5 py-1.5 rounded-xl bg-sageLight border border-sage/25 font-mono text-xs font-bold text-sage">' +
              'Est. Budget: ' + formatMoney(scaledTotalSpend) + ' (' + formatMoney(scaledTotalSpend / cfg.targetPortions) + '/ea)' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="overflow-x-auto">' +
          '<table class="w-full text-left border-collapse text-sm">' +
            '<thead>' +
              '<tr class="bg-white border-b border-warmBorder text-[11px] font-bold uppercase tracking-wider text-warmMuted">' +
                '<th class="py-3 px-3 sm:px-4">Purchased Item &amp; Kitchen Feedback</th>' +
                '<th class="py-3 px-3">Bought for ' + log.originalPortions + '</th>' +
                '<th class="py-3 px-3">Adjustment</th>' +
                '<th class="py-3 px-3 text-sage bg-sageLight/45">Buy for ' + cfg.targetPortions + '</th>' +
                '<th class="py-3 px-3 sm:px-4 text-right text-sage bg-sageLight/45">Est. Cost</th>' +
              '</tr>' +
            '</thead>' +
            '<tbody class="divide-y divide-warmBorder">' + rowsHtml + '</tbody>' +
          '</table>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}
