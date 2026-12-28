// -----------------------------------------------------------------------
// 8. ORDERS & CALENDAR MODULE (CAKES, CATERING, PHOTOS, GOOGLE MAPS PIN)
// -----------------------------------------------------------------------
function setOrdersViewMode(mode) {
  ordersViewMode = mode;
  var boardBtn = document.getElementById('ordersModeBoardBtn');
  var calBtn = document.getElementById('ordersModeCalendarBtn');
  var boardView = document.getElementById('ordersBoardView');
  var calView = document.getElementById('ordersCalendarView');

  if (mode === 'calendar') {
    calBtn.className = 'px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-espresso shadow-sm transition flex items-center gap-1.5';
    boardBtn.className = 'px-3.5 py-2 rounded-lg text-xs font-semibold text-warmMuted hover:text-espresso transition flex items-center gap-1.5';
    calView.classList.remove('hidden');
    boardView.classList.add('hidden');
    renderCalendarGrid();
  } else {
    boardBtn.className = 'px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-espresso shadow-sm transition flex items-center gap-1.5';
    calBtn.className = 'px-3.5 py-2 rounded-lg text-xs font-semibold text-warmMuted hover:text-espresso transition flex items-center gap-1.5';
    boardView.classList.remove('hidden');
    calView.classList.add('hidden');
    renderOrdersCards();
  }
}

function setOrderFilter(filter) {
  orderStatusFilter = filter;
  var btns = document.querySelectorAll('.order-filter-btn');
  for (var i = 0; i < btns.length; i++) {
    var btn = btns[i];
    if (btn.dataset.filter === filter) {
      btn.className = 'order-filter-btn px-3.5 py-1.5 rounded-full text-xs font-semibold bg-sage text-white transition';
    } else {
      btn.className = 'order-filter-btn px-3.5 py-1.5 rounded-full text-xs font-semibold bg-white border border-warmBorder text-warmMuted hover:text-espresso transition';
    }
  }
  renderOrdersCards();
}

function renderOrdersSection() {
  renderOrdersKpis();
  if (ordersViewMode === 'calendar') {
    renderCalendarGrid();
  } else {
    renderOrdersCards();
  }
}

function renderOrdersKpis() {
  var strip = document.getElementById('ordersKpiStrip');
  var activeOrders = state.orders.filter(function (o) { return o.status !== 'Delivered'; });
  var bookedRevenue = activeOrders.reduce(function (acc, o) { return acc + (parseFloat(o.totalPrice) || 0); }, 0);
  var balanceDue = activeOrders.reduce(function (acc, o) {
    return acc + Math.max(0, (parseFloat(o.totalPrice) || 0) - (parseFloat(o.depositPaid) || 0));
  }, 0);
  var cakeCount = activeOrders.filter(function (o) { return o.type === 'cake'; }).length;

  strip.innerHTML =
    '<div class="bg-alabaster rounded-xl p-3 border border-warmBorder">' +
      '<div class="text-[11px] font-medium text-warmMuted">Active Bookings</div>' +
      '<div class="font-mono text-lg font-bold text-espresso mt-0.5">' + activeOrders.length + ' orders</div>' +
    '</div>' +
    '<div class="bg-alabaster rounded-xl p-3 border border-warmBorder">' +
      '<div class="text-[11px] font-medium text-warmMuted">Custom Cakes Active</div>' +
      '<div class="font-mono text-lg font-bold text-terracotta mt-0.5">' + cakeCount + ' cakes</div>' +
    '</div>' +
    '<div class="bg-alabaster rounded-xl p-3 border border-warmBorder">' +
      '<div class="text-[11px] font-medium text-warmMuted">Booked Revenue</div>' +
      '<div class="font-mono text-lg font-bold text-sage mt-0.5">' + formatMoney(bookedRevenue) + '</div>' +
    '</div>' +
    '<div class="bg-alabaster rounded-xl p-3 border border-warmBorder">' +
      '<div class="text-[11px] font-medium text-warmMuted">Remaining Balance Due</div>' +
      '<div class="font-mono text-lg font-bold text-espresso mt-0.5">' + formatMoney(balanceDue) + '</div>' +
    '</div>';
}

function getStatusBadgeClasses(status) {
  if (status === 'Inquiry') return 'bg-amber-50 text-amber-800 border-amber-200';
  if (status === 'Confirmed') return 'bg-sageLight text-sage border-sage/25';
  if (status === 'In Prep') return 'bg-terracotta/10 text-terracotta border-terracotta/25';
  if (status === 'Ready') return 'bg-sky-50 text-sky-800 border-sky-200';
  if (status === 'Delivered') return 'bg-warmSurface text-warmMuted border-warmBorder';
  return 'bg-alabaster text-espresso border-warmBorder';
}

function renderOrdersCards() {
  var grid = document.getElementById('ordersCardsGrid');
  var search = (document.getElementById('orderSearchInput').value || '').toLowerCase().trim();

  var filtered = state.orders
    .filter(function (o) {
      if (orderStatusFilter === 'upcoming') {
        return ['Inquiry', 'Confirmed', 'In Prep'].indexOf(o.status) !== -1;
      }
      if (orderStatusFilter === 'Ready') {
        return ['Ready', 'Delivered'].indexOf(o.status) !== -1;
      }
      if (orderStatusFilter !== 'all') {
        return o.status === orderStatusFilter;
      }
      return true;
    })
    .filter(function (o) {
      if (!search) return true;
      return (
        (o.clientName || '').toLowerCase().indexOf(search) !== -1 ||
        (o.title || '').toLowerCase().indexOf(search) !== -1 ||
        ((o.cakeSpecs && o.cakeSpecs.flavor) || '').toLowerCase().indexOf(search) !== -1 ||
        ((o.cateringSpecs && o.cateringSpecs.menuNotes) || '').toLowerCase().indexOf(search) !== -1
      );
    })
    .sort(function (a, b) {
      return (a.eventDate || '').localeCompare(b.eventDate || '');
    });

  if (filtered.length === 0) {
    grid.innerHTML =
      '<div class="col-span-full bg-white rounded-2xl border border-warmBorder p-10 text-center">' +
        '<p class="font-serif text-lg font-bold text-espresso">No orders match this view</p>' +
        '<p class="text-sm text-warmMuted mt-1">Click "+ New Order" to schedule a custom cake or catering event.</p>' +
      '</div>';
    return;
  }

  var statusList = ['Inquiry', 'Confirmed', 'In Prep', 'Ready', 'Delivered'];

  grid.innerHTML = filtered.map(function (ord) {
    var balance = Math.max(0, (parseFloat(ord.totalPrice) || 0) - (parseFloat(ord.depositPaid) || 0));
    var isPaidFull = balance <= 0.009;
    var typeEmoji = ord.type === 'cake' ? '🎂' : (ord.type === 'catering' ? '🍲' : '✨');

    var specsHtml = '';
    if (ord.type === 'cake' && ord.cakeSpecs) {
      var tags = (ord.cakeSpecs.dietary || []).map(function (t) {
        return '<span class="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-sageLight text-sage">' + escapeHtml(t) + '</span>';
      }).join('');
      specsHtml =
        '<div class="bg-alabaster rounded-xl p-3 border border-warmBorder space-y-1.5 text-xs">' +
          (ord.cakeSpecs.size ? '<div><span class="font-semibold text-warmMuted">Size:</span> <span class="font-medium text-espresso">' + escapeHtml(ord.cakeSpecs.size) + '</span></div>' : '') +
          (ord.cakeSpecs.flavor ? '<div><span class="font-semibold text-warmMuted">Flavor:</span> <span class="font-medium text-espresso">' + escapeHtml(ord.cakeSpecs.flavor) + '</span></div>' : '') +
          (ord.cakeSpecs.filling ? '<div><span class="font-semibold text-warmMuted">Filling/Frosting:</span> <span class="font-medium text-espresso">' + escapeHtml(ord.cakeSpecs.filling) + '</span></div>' : '') +
          (ord.cakeSpecs.inscription ? '<div><span class="font-semibold text-warmMuted">Inscription:</span> <span class="italic text-espresso">' + escapeHtml(ord.cakeSpecs.inscription) + '</span></div>' : '') +
          (tags ? '<div class="flex flex-wrap gap-1 pt-1">' + tags + '</div>' : '') +
        '</div>';
    } else if (ord.type === 'catering' && ord.cateringSpecs) {
      specsHtml =
        '<div class="bg-alabaster rounded-xl p-3 border border-warmBorder space-y-1.5 text-xs">' +
          '<div class="flex items-center justify-between">' +
            '<span><span class="font-semibold text-warmMuted">Guests:</span> <span class="font-mono font-bold text-espresso">' + (ord.cateringSpecs.guests || 0) + ' portions</span></span>' +
            '<span class="text-[11px] font-semibold text-sage">' + escapeHtml(ord.cateringSpecs.style || '') + '</span>' +
          '</div>' +
          (ord.cateringSpecs.menuNotes ? '<p class="text-espresso leading-relaxed">' + escapeHtml(ord.cateringSpecs.menuNotes) + '</p>' : '') +
        '</div>';
    } else if (ord.customDetails) {
      specsHtml =
        '<div class="bg-alabaster rounded-xl p-3 border border-warmBorder text-xs text-espresso">' +
          escapeHtml(ord.customDetails) +
        '</div>';
    }

    var photosHtml = (ord.photos && ord.photos.length > 0)
      ? '<div class="flex items-center gap-2 overflow-x-auto pt-1">' +
          ord.photos.map(function (src) {
            return '<img src="' + src + '" alt="Reference" class="w-16 h-16 rounded-xl object-cover border border-warmBorder shrink-0" />';
          }).join('') +
        '</div>'
      : '';

    var mapInfo = buildGoogleMapsInfo(ord.mapsLocation, ord.address);
    var deliveryBlockHtml = ord.fulfillment === 'Delivery'
      ? '<div class="bg-sageLight/55 rounded-xl p-2.5 border border-sage/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">' +
          '<div class="min-w-0 space-y-0.5">' +
            '<div class="font-semibold text-espresso truncate">📍 ' + escapeHtml(ord.address || 'Delivery Location Pin') + '</div>' +
            (ord.mapsLocation ? '<div class="font-mono text-[11px] text-sage truncate">' + escapeHtml(mapInfo.displayLabel) + '</div>' : '') +
          '</div>' +
          (mapInfo.url
            ? '<div class="flex items-center gap-1.5 shrink-0">' +
                '<a href="' + mapInfo.url + '" target="_blank" rel="noopener noreferrer" class="px-2.5 py-1.5 rounded-lg bg-sage text-white text-[11px] font-bold hover:bg-sage/90 transition inline-flex items-center gap-1">Open in Google Maps &#8599;</a>' +
                '<button type="button" onclick="copyDriverDirections(\'' + ord.id + '\')" title="Copy Pin & Directions for Driver" class="px-2 py-1.5 rounded-lg bg-white border border-sage/30 text-espresso text-[11px] font-semibold hover:bg-warmSurface transition">Copy Pin</button>' +
              '</div>'
            : '') +
        '</div>'
      : '';

    var statusOptions = statusList.map(function (st) {
      return '<option value="' + st + '" ' + (st === ord.status ? 'selected' : '') + '>' + st + '</option>';
    }).join('');

    var paidHtml = isPaidFull
      ? '<span class="font-mono font-bold text-sage">PAID IN FULL</span>'
      : '<span class="text-warmMuted">Due:</span> <span class="font-mono font-bold text-terracotta">' + formatMoney(balance) + '</span>';

    return (
      '<div class="bg-white rounded-2xl border border-warmBorder p-5 card-shadow flex flex-col justify-between space-y-4">' +
        '<div class="space-y-3">' +
          '<div class="flex items-center justify-between gap-2">' +
            '<div class="flex items-center gap-2 text-xs font-mono font-semibold text-espresso">' +
              '<span class="px-2.5 py-1 rounded-lg bg-alabaster border border-warmBorder">📅 ' + formatFriendlyDate(ord.eventDate) + ' &bull; ' + (ord.eventTime || '12:00') + '</span>' +
              '<span class="text-[11px] font-sans font-semibold text-warmMuted">' + ord.fulfillment + '</span>' +
            '</div>' +
            '<select onchange="quickUpdateOrderStatus(\'' + ord.id + '\', this.value)" class="text-xs font-bold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ' + getStatusBadgeClasses(ord.status) + '">' +
              statusOptions +
            '</select>' +
          '</div>' +
          '<div>' +
            '<h3 class="font-serif text-lg font-bold text-espresso leading-snug">' + typeEmoji + ' ' + escapeHtml(ord.title) + '</h3>' +
            '<div class="text-xs text-warmMuted mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">' +
              '<span class="font-semibold text-espresso">' + escapeHtml(ord.clientName) + '</span>' +
              (ord.clientPhone ? '<span class="font-mono">' + escapeHtml(ord.clientPhone) + '</span>' : '') +
            '</div>' +
          '</div>' +
          deliveryBlockHtml +
          specsHtml +
          photosHtml +
          (ord.notes ? '<p class="text-xs text-warmMuted italic">Note: ' + escapeHtml(ord.notes) + '</p>' : '') +
        '</div>' +
        '<div class="pt-3 border-t border-warmBorder space-y-3">' +
          '<div class="flex items-center justify-between text-xs bg-alabaster rounded-xl px-3 py-2 border border-warmBorder">' +
            '<div><span class="text-warmMuted">Total:</span> <span class="font-mono font-bold text-espresso">' + formatMoney(ord.totalPrice) + '</span></div>' +
            '<div><span class="text-warmMuted">Paid:</span> <span class="font-mono font-bold text-sage">' + formatMoney(ord.depositPaid) + '</span></div>' +
            '<div>' + paidHtml + '</div>' +
          '</div>' +
          '<div class="flex items-center justify-between gap-2">' +
            '<button type="button" onclick="openInvoiceModal(\'' + ord.id + '\')" class="px-3 py-1.5 rounded-lg bg-sageLight text-sage hover:bg-sage hover:text-white text-xs font-semibold transition flex items-center gap-1.5">' +
              '<svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>' +
              'Invoice / Prep Sheet' +
            '</button>' +
            '<div class="flex items-center gap-1.5">' +
              '<button type="button" onclick="openOrderModal(\'' + ord.id + '\')" class="px-3 py-1.5 rounded-lg bg-espresso text-white text-xs font-semibold hover:bg-espresso/90 transition">Edit</button>' +
              '<button type="button" onclick="deleteOrder(\'' + ord.id + '\')" title="Delete order" class="p-1.5 rounded-lg text-warmMuted hover:text-red-600 hover:bg-red-50 transition">' +
                '<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>' +
              '</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function quickUpdateOrderStatus(orderId, newStatus) {
  var ord = state.orders.find(function (o) { return o.id === orderId; });
  if (!ord) return;
  ord.status = newStatus;
  saveState();
  updateBadges();
  renderOrdersSection();
  showSavedToast('Order marked "' + newStatus + '"');
}

function deleteOrder(orderId) {
  state.orders = state.orders.filter(function (o) { return o.id !== orderId; });
  saveState();
  updateBadges();
  renderOrdersSection();
  showSavedToast('Order removed');
}

function changeCalendarMonth(delta) {
  calendarCursorDate = new Date(calendarCursorDate.getFullYear(), calendarCursorDate.getMonth() + delta, 1);
  renderCalendarGrid();
}

function jumpCalendarToday() {
  calendarCursorDate = new Date();
  selectedCalendarDateStr = new Date().toISOString().split('T')[0];
  renderCalendarGrid();
}

function selectCalendarDay(dateStr) {
  selectedCalendarDateStr = dateStr;
  renderCalendarGrid();
}

function renderCalendarGrid() {
  var year = calendarCursorDate.getFullYear();
  var month = calendarCursorDate.getMonth();
  var monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  document.getElementById('calendarMonthLabel').textContent = monthNames[month] + ' ' + year;

  var firstDayOfWeek = new Date(year, month, 1).getDay();
  var daysInMonth = new Date(year, month + 1, 0).getDate();
  var todayStr = new Date().toISOString().split('T')[0];

  var cells = [];
  for (var i = 0; i < firstDayOfWeek; i++) {
    cells.push('<div class="h-20 sm:h-24 rounded-xl bg-alabaster/40 border border-transparent"></div>');
  }

  for (var day = 1; day <= daysInMonth; day++) {
    var dateStr = year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
    var dayOrders = state.orders.filter(function (o) { return o.eventDate === dateStr; });
    var isSelected = dateStr === selectedCalendarDateStr;
    var isToday = dateStr === todayStr;

    var borderClass = isSelected
      ? 'border-2 border-terracotta bg-terracotta/5'
      : (isToday ? 'border border-sage bg-sageLight/30' : 'border border-warmBorder bg-white hover:bg-alabaster');

    var badgesHtml = dayOrders.slice(0, 2).map(function (o) {
      var pillColor = o.type === 'cake' ? 'bg-terracotta text-white' : 'bg-sage text-white';
      return '<div class="text-[10px] font-semibold truncate px-1.5 py-0.5 rounded ' + pillColor + '">' + escapeHtml((o.clientName || '').split(' ')[0]) + '</div>';
    }).join('');

    var moreHtml = dayOrders.length > 2
      ? '<div class="text-[9px] font-mono text-warmMuted">+' + (dayOrders.length - 2) + ' more</div>'
      : '';

    cells.push(
      '<button type="button" onclick="selectCalendarDay(\'' + dateStr + '\')" class="h-20 sm:h-24 p-1.5 rounded-xl text-left flex flex-col justify-between transition ' + borderClass + '">' +
        '<div class="flex items-center justify-between w-full">' +
          '<span class="font-mono text-xs font-bold ' + (isToday ? 'text-sage' : 'text-espresso') + '">' + day + '</span>' +
          (dayOrders.length > 0 ? '<span class="w-1.5 h-1.5 rounded-full bg-terracotta"></span>' : '') +
        '</div>' +
        '<div class="w-full space-y-0.5 overflow-hidden">' + badgesHtml + moreHtml + '</div>' +
      '</button>'
    );
  }

  document.getElementById('calendarDaysGrid').innerHTML = cells.join('');
  renderSelectedDayAgenda();
}

function renderSelectedDayAgenda() {
  document.getElementById('selectedDateHeading').textContent = formatFriendlyDate(selectedCalendarDateStr);
  var list = document.getElementById('selectedDayOrdersList');
  var dayOrders = state.orders.filter(function (o) { return o.eventDate === selectedCalendarDateStr; });

  if (dayOrders.length === 0) {
    list.innerHTML =
      '<div class="text-center py-8 px-3 rounded-xl bg-alabaster border border-dashed border-warmBorder">' +
        '<p class="text-xs font-medium text-warmMuted">No orders scheduled for this date.</p>' +
        '<button type="button" onclick="openOrderModalForSelectedDate()" class="mt-2 text-xs font-semibold text-terracotta hover:underline">+ Book an order for this day</button>' +
      '</div>';
    return;
  }

  list.innerHTML = dayOrders.map(function (ord) {
    var mapInfo = ord.fulfillment === 'Delivery' ? buildGoogleMapsInfo(ord.mapsLocation, ord.address) : null;
    return (
      '<div class="p-3.5 rounded-xl bg-alabaster border border-warmBorder space-y-2">' +
        '<div class="flex items-center justify-between">' +
          '<span class="font-mono text-xs font-bold text-sage">' + (ord.eventTime || '12:00') + ' &bull; ' + ord.fulfillment + '</span>' +
          '<span class="text-[10px] font-bold px-2 py-0.5 rounded-full border ' + getStatusBadgeClasses(ord.status) + '">' + ord.status + '</span>' +
        '</div>' +
        '<div class="font-serif font-bold text-sm text-espresso">' + escapeHtml(ord.title) + '</div>' +
        '<div class="text-xs text-warmMuted">Client: <span class="font-semibold text-espresso">' + escapeHtml(ord.clientName) + '</span></div>' +
        (mapInfo && mapInfo.url
          ? '<div class="pt-1 flex flex-wrap items-center gap-1.5">' +
              '<a href="' + mapInfo.url + '" target="_blank" rel="noopener noreferrer" class="px-2 py-1 rounded-md bg-sage text-white text-[11px] font-semibold hover:bg-sage/90 transition">Open in Google Maps &#8599;</a>' +
              '<button type="button" onclick="copyDriverDirections(\'' + ord.id + '\')" class="px-2 py-1 rounded-md bg-white border border-warmBorder text-espresso text-[11px] font-semibold hover:bg-warmSurface transition">Copy Pin</button>' +
            '</div>'
          : '') +
        '<div class="flex items-center justify-between pt-1">' +
          '<span class="font-mono text-xs font-bold text-espresso">' + formatMoney(ord.totalPrice) + '</span>' +
          '<button type="button" onclick="openOrderModal(\'' + ord.id + '\')" class="text-xs font-semibold text-terracotta hover:underline">Open Details &rarr;</button>' +
        '</div>' +
      '</div>'
    );
  }).join('');
}

function openOrderModalForSelectedDate() {
  openOrderModal();
  if (selectedCalendarDateStr) {
    document.getElementById('orderEventDate').value = selectedCalendarDateStr;
  }
}

function selectOrderType(type) {
  document.getElementById('orderTypeInput').value = type;
  var types = ['cake', 'catering', 'custom'];
  for (var i = 0; i < types.length; i++) {
    var t = types[i];
    var btn = document.getElementById('typeBtn-' + t);
    if (t === type) {
      btn.className = 'order-type-btn py-2.5 px-3 rounded-xl border-2 border-sage bg-sageLight text-sage text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition';
    } else {
      btn.className = 'order-type-btn py-2.5 px-3 rounded-xl border border-warmBorder bg-alabaster text-warmMuted text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition';
    }
  }

  document.getElementById('cakeSpecificFields').classList.toggle('hidden', type !== 'cake');
  document.getElementById('cateringSpecificFields').classList.toggle('hidden', type !== 'catering');
  document.getElementById('customSpecificFields').classList.toggle('hidden', type !== 'custom');
}

function toggleDeliveryFields() {
  var val = document.getElementById('orderFulfillment').value;
  document.getElementById('deliveryAddressBox').classList.toggle('hidden', val !== 'Delivery');
  if (val === 'Delivery') {
    updateMapsPinPreview();
  }
}

// Google Maps & GPS Coordinate Parser
function parseDmsToDecimal(dmsStr) {
  var dmsRegex = /(\d{1,3})[°\s]+(\d{1,2})['′\s]+(\d{1,2}(?:\.\d+)?)["″\s]*([NSEW])/gi;
  var matches = [];
  var m;
  while ((m = dmsRegex.exec(dmsStr)) !== null) {
    matches.push(m);
  }
  if (matches.length !== 2) return null;

  var coords = matches.map(function (match) {
    var deg = parseFloat(match[1]);
    var min = parseFloat(match[2]);
    var sec = parseFloat(match[3]);
    var hemi = match[4].toUpperCase();
    var dec = deg + min / 60 + sec / 3600;
    if (hemi === 'S' || hemi === 'W') dec = -dec;
    return dec;
  });

  if (Math.abs(coords[0]) <= 90 && Math.abs(coords[1]) <= 180) {
    return { lat: Number(coords[0].toFixed(6)), lng: Number(coords[1].toFixed(6)) };
  }
  return null;
}

function buildGoogleMapsInfo(rawLocationInput, landmarkFallback) {
  var raw = (rawLocationInput || '').trim();
  var landmark = (landmarkFallback || '').trim();

  if (!raw && !landmark) {
    return { url: '', displayLabel: '', coordsText: '' };
  }

  if (/^https?:\/\//i.test(raw)) {
    var atMatch = raw.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    var qMatch = raw.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
    var found = atMatch || qMatch;
    var coordsText = found ? (Number(found[1]).toFixed(5) + ', ' + Number(found[2]).toFixed(5)) : 'Google Maps Shared Pin';
    return {
      url: raw,
      displayLabel: coordsText,
      coordsText: found ? (found[1] + ', ' + found[2]) : raw
    };
  }

  var decMatch = raw.match(/^(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)$/);
  if (decMatch) {
    var lat = parseFloat(decMatch[1]);
    var lng = parseFloat(decMatch[2]);
    if (Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
      var cleanPair = lat + ', ' + lng;
      return {
        url: 'https://www.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng),
        displayLabel: 'GPS: ' + cleanPair,
        coordsText: cleanPair
      };
    }
  }

  var dms = parseDmsToDecimal(raw);
  if (dms) {
    var dmsPair = dms.lat + ', ' + dms.lng;
    return {
      url: 'https://www.google.com/maps?q=' + encodeURIComponent(dms.lat + ',' + dms.lng),
      displayLabel: 'GPS: ' + dmsPair,
      coordsText: dmsPair
    };
  }

  var queryText = raw || landmark;
  return {
    url: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(queryText),
    displayLabel: raw ? ('Map Query: ' + raw) : 'Landmark Search',
    coordsText: queryText
  };
}

function updateMapsPinPreview() {
  var rawLoc = (document.getElementById('orderMapsLocation') && document.getElementById('orderMapsLocation').value) || '';
  var landmark = (document.getElementById('orderAddress') && document.getElementById('orderAddress').value) || '';
  var previewBox = document.getElementById('mapsPinPreviewBox');
  var previewLabel = document.getElementById('mapsPinPreviewLabel');
  var verifyLink = document.getElementById('mapsPinVerifyLink');

  if (!previewBox) return;
  var info = buildGoogleMapsInfo(rawLoc, landmark);
  if (!info.url) {
    previewBox.classList.add('hidden');
    previewBox.classList.remove('flex');
    return;
  }

  previewBox.classList.remove('hidden');
  previewBox.classList.add('flex');
  previewLabel.textContent = landmark ? (info.displayLabel + ' — ' + landmark) : info.displayLabel;
  verifyLink.href = info.url;
}

function captureCurrentGpsLocation() {
  var btn = document.getElementById('captureGpsBtn');
  var input = document.getElementById('orderMapsLocation');
  if (!navigator.geolocation) {
    showToast('GPS is not supported in this browser — paste coordinates or a Maps link');
    return;
  }

  var originalHtml = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = 'Locating GPS...';

  navigator.geolocation.getCurrentPosition(
    function (pos) {
      var lat = pos.coords.latitude.toFixed(6);
      var lng = pos.coords.longitude.toFixed(6);
      input.value = lat + ', ' + lng;
      updateMapsPinPreview();
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      showToast('Captured live GPS coordinates (' + lat + ', ' + lng + ')');
    },
    function (err) {
      btn.disabled = false;
      btn.innerHTML = originalHtml;
      var reason = err.code === 1
        ? 'Location permission blocked — paste coordinates or Google Maps link directly'
        : 'Unable to lock GPS right now — paste coordinates or Google Maps link';
      showToast(reason);
    },
    { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
  );
}

function copyClientLocationRequest() {
  var clientName = (document.getElementById('orderClientName').value || '').trim() || 'there';
  var rawDate = document.getElementById('orderEventDate').value || '';
  var dateText = rawDate ? formatFriendlyDate(rawDate) : 'your upcoming order';

  var msg = 'Hi ' + clientName + ', to make delivery smooth, please tap the \'+\' or paperclip icon in WhatsApp and share your Current Location (or send your Google Maps pin) for your order on ' + dateText + '. Thank you!';
  copyTextSafely(msg, 'Copied WhatsApp location request message!');
}

function copyDriverDirections(orderId) {
  var ord = state.orders.find(function (o) { return o.id === orderId; });
  if (!ord) return;
  var mapInfo = buildGoogleMapsInfo(ord.mapsLocation, ord.address);
  var lines = [
    'DELIVERY PIN — ' + ord.title,
    'Client: ' + ord.clientName + (ord.clientPhone ? ' (' + ord.clientPhone + ')' : ''),
    'When: ' + formatFriendlyDate(ord.eventDate) + ' at ' + (ord.eventTime || ''),
    ord.address ? ('Landmark: ' + ord.address) : '',
    ord.mapsLocation ? ('Coordinates / Pin: ' + ord.mapsLocation) : '',
    mapInfo.url ? ('Google Maps: ' + mapInfo.url) : ''
  ].filter(Boolean);

  copyTextSafely(lines.join('\n'), 'Copied driver pin & Google Maps link!');
}

function copyTextSafely(text, successMessage) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(function () {
      showToast(successMessage);
    }).catch(function () {
      fallbackExecCopy(text, successMessage);
    });
  } else {
    fallbackExecCopy(text, successMessage);
  }
}

function fallbackExecCopy(text, successMessage) {
  var ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try {
    document.execCommand('copy');
    showToast(successMessage);
  } catch (_) {
    showToast('Could not copy automatically');
  }
  document.body.removeChild(ta);
}

function updateOrderModalBalance() {
  var total = parseFloat(document.getElementById('orderTotalPrice').value) || 0;
  var dep = parseFloat(document.getElementById('orderDepositPaid').value) || 0;
  var bal = Math.max(0, total - dep);
  document.getElementById('orderModalBalanceDisplay').textContent = formatMoney(bal);
}

function populateSavedMenuDropdownInOrderModal() {
  var sel = document.querySelector('#cateringSpecificFields select');
  if (!sel) return;
  sel.innerHTML = '<option value="">+ Pull from Saved Menu...</option>' +
    state.savedRecipes.map(function (r) {
      return '<option value="' + r.id + '">' + escapeHtml(r.name) + ' (' + r.servings + ' srv)</option>';
    }).join('');
}

function appendSavedMenuToOrder(selectEl) {
  var id = selectEl.value;
  if (!id) return;
  var rec = state.savedRecipes.find(function (r) { return r.id === id; });
  if (rec) {
    var box = document.getElementById('cateringMenuNotesInput');
    var addition = rec.name + ' (' + rec.servings + ' servings)';
    box.value = box.value ? (box.value + ', ' + addition) : addition;
  }
  selectEl.value = '';
}

function openOrderModal(editOrderId) {
  populateSavedMenuDropdownInOrderModal();
  var modal = document.getElementById('orderModal');
  var titleEl = document.getElementById('orderModalTitle');

  var cbs = document.querySelectorAll('.dietary-checkbox');
  for (var i = 0; i < cbs.length; i++) {
    cbs[i].checked = false;
  }

  if (editOrderId) {
    var ord = state.orders.find(function (o) { return o.id === editOrderId; });
    if (!ord) return;
    titleEl.textContent = 'Edit Client Order';
    document.getElementById('orderIdInput').value = ord.id;
    selectOrderType(ord.type || 'cake');
    document.getElementById('orderClientName').value = ord.clientName || '';
    document.getElementById('orderClientPhone').value = ord.clientPhone || '';
    document.getElementById('orderEventDate').value = ord.eventDate || getRelativeDateStr(2);
    document.getElementById('orderEventTime').value = ord.eventTime || '14:00';
    document.getElementById('orderStatus').value = ord.status || 'Confirmed';
    document.getElementById('orderTitle').value = ord.title || '';

    document.getElementById('cakeSizeInput').value = (ord.cakeSpecs && ord.cakeSpecs.size) || '';
    document.getElementById('cakeFlavorInput').value = (ord.cakeSpecs && ord.cakeSpecs.flavor) || '';
    document.getElementById('cakeFillingInput').value = (ord.cakeSpecs && ord.cakeSpecs.filling) || '';
    document.getElementById('cakeInscriptionInput').value = (ord.cakeSpecs && ord.cakeSpecs.inscription) || '';
    var dietaryList = (ord.cakeSpecs && ord.cakeSpecs.dietary) || [];
    for (var j = 0; j < cbs.length; j++) {
      if (dietaryList.indexOf(cbs[j].value) !== -1) {
        cbs[j].checked = true;
      }
    }

    document.getElementById('cateringGuestsInput').value = (ord.cateringSpecs && ord.cateringSpecs.guests) || '';
    document.getElementById('cateringStyleInput').value = (ord.cateringSpecs && ord.cateringSpecs.style) || 'Buffet / Chafing Dishes';
    document.getElementById('cateringMenuNotesInput').value = (ord.cateringSpecs && ord.cateringSpecs.menuNotes) || '';
    document.getElementById('customDetailsInput').value = ord.customDetails || '';

    modalDraftPhotos = (ord.photos || []).slice();
    document.getElementById('orderFulfillment').value = ord.fulfillment || 'Pickup';
    document.getElementById('orderMapsLocation').value = ord.mapsLocation || '';
    document.getElementById('orderAddress').value = ord.address || '';
    document.getElementById('orderTotalPrice').value = ord.totalPrice != null ? ord.totalPrice : 0;
    document.getElementById('orderDepositPaid').value = ord.depositPaid != null ? ord.depositPaid : 0;
    document.getElementById('orderGeneralNotes').value = ord.notes || '';
  } else {
    titleEl.textContent = 'Create New Order';
    document.getElementById('orderIdInput').value = '';
    selectOrderType('cake');
    document.getElementById('orderClientName').value = '';
    document.getElementById('orderClientPhone').value = '';
    document.getElementById('orderEventDate').value = getRelativeDateStr(4);
    document.getElementById('orderEventTime').value = '14:00';
    document.getElementById('orderStatus').value = 'Confirmed';
    document.getElementById('orderTitle').value = '';

    document.getElementById('cakeSizeInput').value = '';
    document.getElementById('cakeFlavorInput').value = '';
    document.getElementById('cakeFillingInput').value = '';
    document.getElementById('cakeInscriptionInput').value = '';

    document.getElementById('cateringGuestsInput').value = '50';
    document.getElementById('cateringStyleInput').value = 'Buffet / Chafing Dishes';
    document.getElementById('cateringMenuNotesInput').value = '';
    document.getElementById('customDetailsInput').value = '';

    modalDraftPhotos = [];
    document.getElementById('orderFulfillment').value = 'Pickup';
    document.getElementById('orderMapsLocation').value = '';
    document.getElementById('orderAddress').value = '';
    document.getElementById('orderTotalPrice').value = '100';
    document.getElementById('orderDepositPaid').value = '50';
    document.getElementById('orderGeneralNotes').value = '';
  }

  toggleDeliveryFields();
  updateMapsPinPreview();
  updateOrderModalBalance();
  renderOrderPhotoPreviews();

  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeOrderModal() {
  var modal = document.getElementById('orderModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function handleOrderPhotoUpload(event) {
  var files = Array.prototype.slice.call(event.target.files || []);
  files.forEach(function (file) {
    if (!file.type || file.type.indexOf('image/') !== 0) return;
    var reader = new FileReader();
    reader.onload = function (e) {
      var img = new Image();
      img.onload = function () {
        var maxDim = 480;
        var w = img.width;
        var h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        modalDraftPhotos.push(canvas.toDataURL('image/jpeg', 0.78));
        renderOrderPhotoPreviews();
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  });
  event.target.value = '';
}

function addSampleInspirationSwatch() {
  modalDraftPhotos.push(SAMPLE_CAKE_SVG_1);
  renderOrderPhotoPreviews();
}

function removeDraftPhoto(idx) {
  modalDraftPhotos.splice(idx, 1);
  renderOrderPhotoPreviews();
}

function renderOrderPhotoPreviews() {
  var container = document.getElementById('orderPhotoPreviews');
  if (modalDraftPhotos.length === 0) {
    container.innerHTML = '<div class="text-xs text-warmMuted italic">No inspiration photos attached yet.</div>';
    return;
  }
  container.innerHTML = modalDraftPhotos.map(function (src, idx) {
    return (
      '<div class="relative group w-20 h-20 rounded-xl overflow-hidden border border-warmBorder bg-white">' +
        '<img src="' + src + '" alt="Inspiration ' + (idx + 1) + '" class="w-full h-full object-cover" />' +
        '<button type="button" onclick="removeDraftPhoto(' + idx + ')" class="absolute top-1 right-1 w-5 h-5 rounded-full bg-espresso/80 text-white text-xs flex items-center justify-center opacity-90 hover:bg-red-600">&times;</button>' +
      '</div>'
    );
  }).join('');
}

function handleOrderFormSubmit(e) {
  e.preventDefault();
  var existingId = document.getElementById('orderIdInput').value;
  var type = document.getElementById('orderTypeInput').value;
  var dietary = Array.prototype.slice.call(document.querySelectorAll('.dietary-checkbox:checked')).map(function (cb) {
    return cb.value;
  });

  var orderObj = {
    id: existingId || ('ord-' + Date.now()),
    type: type,
    clientName: document.getElementById('orderClientName').value.trim(),
    clientPhone: document.getElementById('orderClientPhone').value.trim(),
    eventDate: document.getElementById('orderEventDate').value,
    eventTime: document.getElementById('orderEventTime').value,
    status: document.getElementById('orderStatus').value,
    title: document.getElementById('orderTitle').value.trim(),
    cakeSpecs: {
      size: document.getElementById('cakeSizeInput').value.trim(),
      flavor: document.getElementById('cakeFlavorInput').value.trim(),
      filling: document.getElementById('cakeFillingInput').value.trim(),
      inscription: document.getElementById('cakeInscriptionInput').value.trim(),
      dietary: dietary
    },
    cateringSpecs: {
      guests: parseInt(document.getElementById('cateringGuestsInput').value, 10) || 0,
      style: document.getElementById('cateringStyleInput').value,
      menuNotes: document.getElementById('cateringMenuNotesInput').value.trim()
    },
    customDetails: document.getElementById('customDetailsInput').value.trim(),
    photos: modalDraftPhotos.slice(),
    fulfillment: document.getElementById('orderFulfillment').value,
    mapsLocation: document.getElementById('orderMapsLocation').value.trim(),
    address: document.getElementById('orderAddress').value.trim(),
    totalPrice: parseFloat(document.getElementById('orderTotalPrice').value) || 0,
    depositPaid: parseFloat(document.getElementById('orderDepositPaid').value) || 0,
    notes: document.getElementById('orderGeneralNotes').value.trim()
  };

  var idx = state.orders.findIndex(function (o) { return o.id === orderObj.id; });
  if (idx >= 0) {
    state.orders[idx] = orderObj;
  } else {
    state.orders.unshift(orderObj);
  }

  selectedCalendarDateStr = orderObj.eventDate;
  saveState();
  updateBadges();
  closeOrderModal();
  renderOrdersSection();
  showSavedToast(existingId ? 'Updated client order' : 'New order booked!');
}

function openInvoiceModal(orderId) {
  var ord = state.orders.find(function (o) { return o.id === orderId; });
  if (!ord) return;
  currentInvoiceOrder = ord;
  var balance = Math.max(0, (parseFloat(ord.totalPrice) || 0) - (parseFloat(ord.depositPaid) || 0));
  var mapInfo = ord.fulfillment === 'Delivery' ? buildGoogleMapsInfo(ord.mapsLocation, ord.address) : null;

  var detailLines = '';
  if (ord.type === 'cake') {
    detailLines =
      '<div class="space-y-1 text-xs">' +
        '<div><strong>Cake Size / Tiers:</strong> ' + escapeHtml((ord.cakeSpecs && ord.cakeSpecs.size) || 'Standard') + '</div>' +
        '<div><strong>Flavor:</strong> ' + escapeHtml((ord.cakeSpecs && ord.cakeSpecs.flavor) || '-') + '</div>' +
        '<div><strong>Filling &amp; Frosting:</strong> ' + escapeHtml((ord.cakeSpecs && ord.cakeSpecs.filling) || '-') + '</div>' +
        '<div><strong>Inscription:</strong> ' + escapeHtml((ord.cakeSpecs && ord.cakeSpecs.inscription) || 'None') + '</div>' +
        ((ord.cakeSpecs && ord.cakeSpecs.dietary && ord.cakeSpecs.dietary.length) ? '<div><strong>Dietary:</strong> ' + ord.cakeSpecs.dietary.join(', ') + '</div>' : '') +
      '</div>';
  } else if (ord.type === 'catering') {
    detailLines =
      '<div class="space-y-1 text-xs">' +
        '<div><strong>Guest Count:</strong> ' + ((ord.cateringSpecs && ord.cateringSpecs.guests) || 0) + ' portions</div>' +
        '<div><strong>Serving Style:</strong> ' + escapeHtml((ord.cateringSpecs && ord.cateringSpecs.style) || '-') + '</div>' +
        '<div><strong>Menu &amp; Sides:</strong> ' + escapeHtml((ord.cateringSpecs && ord.cateringSpecs.menuNotes) || '-') + '</div>' +
      '</div>';
  } else {
    detailLines = '<div class="text-xs">' + escapeHtml(ord.customDetails || '-') + '</div>';
  }

  document.getElementById('invoicePrintArea').innerHTML =
    '<div class="flex items-start justify-between border-b border-warmBorder pb-4">' +
      '<div>' +
        '<h2 class="font-serif text-xl font-bold text-espresso">Mise &amp; Margin Catering</h2>' +
        '<p class="text-xs text-warmMuted">Order Summary &amp; Kitchen Prep Sheet</p>' +
      '</div>' +
      '<div class="text-right font-mono text-xs">' +
        '<div class="font-bold text-espresso">#' + ord.id.slice(-6).toUpperCase() + '</div>' +
        '<div class="text-warmMuted">' + formatFriendlyDate(ord.eventDate) + ' @ ' + (ord.eventTime || '') + '</div>' +
      '</div>' +
    '</div>' +
    '<div class="grid grid-cols-2 gap-4 text-xs bg-alabaster p-3.5 rounded-xl border border-warmBorder">' +
      '<div>' +
        '<div class="text-warmMuted font-semibold uppercase text-[10px]">Client</div>' +
        '<div class="font-bold text-espresso text-sm mt-0.5">' + escapeHtml(ord.clientName) + '</div>' +
        '<div class="font-mono text-warmMuted">' + escapeHtml(ord.clientPhone || '') + '</div>' +
      '</div>' +
      '<div>' +
        '<div class="text-warmMuted font-semibold uppercase text-[10px]">Fulfillment</div>' +
        '<div class="font-bold text-espresso text-sm mt-0.5">' + ord.fulfillment + '</div>' +
        '<div class="text-warmMuted">' + escapeHtml(ord.address || 'Kitchen Pickup') + '</div>' +
        (ord.fulfillment === 'Delivery' && ord.mapsLocation ? '<div class="font-mono text-[11px] text-sage mt-0.5">' + escapeHtml(ord.mapsLocation) + '</div>' : '') +
        (mapInfo && mapInfo.url ? '<a href="' + mapInfo.url + '" target="_blank" rel="noopener noreferrer" class="inline-block mt-1 text-[11px] font-bold text-terracotta underline">Open Google Maps Pin &#8599;</a>' : '') +
      '</div>' +
    '</div>' +
    '<div class="space-y-2">' +
      '<div class="font-serif font-bold text-base text-espresso">' + escapeHtml(ord.title) + '</div>' +
      detailLines +
      (ord.notes ? '<div class="text-xs text-warmMuted pt-1"><strong>Prep Notes:</strong> ' + escapeHtml(ord.notes) + '</div>' : '') +
    '</div>' +
    '<div class="border-t border-warmBorder pt-3 space-y-1.5 font-mono text-xs">' +
      '<div class="flex justify-between"><span>Total Order Amount:</span><span class="font-bold">' + formatMoney(ord.totalPrice) + '</span></div>' +
      '<div class="flex justify-between text-sage"><span>Deposit Paid:</span><span>-' + formatMoney(ord.depositPaid) + '</span></div>' +
      '<div class="flex justify-between text-base font-bold text-espresso pt-1 border-t border-warmBorder">' +
        '<span>Balance Due:</span><span>' + formatMoney(balance) + '</span>' +
      '</div>' +
    '</div>';

  var modal = document.getElementById('invoiceModal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeInvoiceModal() {
  var modal = document.getElementById('invoiceModal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function copyInvoiceText() {
  if (!currentInvoiceOrder) return;
  var ord = currentInvoiceOrder;
  var bal = Math.max(0, (parseFloat(ord.totalPrice) || 0) - (parseFloat(ord.depositPaid) || 0));
  var mapInfo = ord.fulfillment === 'Delivery' ? buildGoogleMapsInfo(ord.mapsLocation, ord.address) : null;
  var specLine = ord.type === 'cake'
    ? ('Cake Specs: ' + ((ord.cakeSpecs && ord.cakeSpecs.size) || '') + ' | ' + ((ord.cakeSpecs && ord.cakeSpecs.flavor) || '') + ' | ' + ((ord.cakeSpecs && ord.cakeSpecs.filling) || '') + ' | Inscription: ' + ((ord.cakeSpecs && ord.cakeSpecs.inscription) || 'None'))
    : (ord.type === 'catering'
      ? ('Catering (' + ((ord.cateringSpecs && ord.cateringSpecs.guests) || 0) + ' guests): ' + ((ord.cateringSpecs && ord.cateringSpecs.menuNotes) || ''))
      : ('Details: ' + (ord.customDetails || '')));

  var lines = [
    'ORDER SUMMARY — ' + ord.title,
    'Client: ' + ord.clientName + ' (' + (ord.clientPhone || 'N/A') + ')',
    'Date & Time: ' + formatFriendlyDate(ord.eventDate) + ' at ' + (ord.eventTime || ''),
    'Fulfillment: ' + ord.fulfillment + (ord.address ? ' - ' + ord.address : ''),
    (ord.fulfillment === 'Delivery' && ord.mapsLocation) ? ('Coordinates / Pin: ' + ord.mapsLocation) : '',
    (mapInfo && mapInfo.url) ? ('Google Maps Link: ' + mapInfo.url) : '',
    specLine,
    'Total: ' + formatMoney(ord.totalPrice) + ' | Deposit Paid: ' + formatMoney(ord.depositPaid) + ' | Balance Due: ' + formatMoney(bal)
  ].filter(Boolean);

  copyTextSafely(lines.join('\n'), 'Copied client order summary & Maps link!');
}
