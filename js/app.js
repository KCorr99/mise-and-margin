// onUndo is optional. With it, the message shows an Undo button and stays longer.
function showToast(msg, onUndo) {
	var toast = document.getElementById('toast');
	var toastMessage = document.getElementById('toastMessage');
	var undoBtn = document.getElementById('toastUndoBtn');
	if (!toast || !toastMessage || !undoBtn) return;
	toastMessage.textContent = msg;
	undoBtn.classList.toggle('hidden', !onUndo);
	undoBtn.onclick = onUndo || null;
	toast.classList.toggle('pointer-events-none', !onUndo);
	toast.classList.remove('translate-y-20', 'opacity-0');
	clearTimeout(window._toastTimer);
	window._toastTimer = setTimeout(
		function () {
			toast.classList.add('translate-y-20', 'opacity-0', 'pointer-events-none');
			undoBtn.classList.add('hidden');
		},
		onUndo ? 5000 : 2600,
	);
}

// -----------------------------------------------------------------------
// 4. NAVIGATION & CURRENCY SYNC
// -----------------------------------------------------------------------
function switchTab(tabName) {
	state.activeTab = tabName;
	var allTabs = ['calculator', 'pantry', 'menu', 'orders', 'scaleLog'];
	for (var i = 0; i < allTabs.length; i++) {
		var t = allTabs[i];
		var view = document.getElementById('view-' + t);
		var btn = document.getElementById('tab-' + t);
		var dockBtn = document.getElementById('dock-' + t);

		if (t === tabName) {
			if (view) view.classList.remove('hidden');
			if (btn) {
				btn.classList.add(
					'bg-white',
					'text-espresso',
					'shadow-sm',
					'border',
					'border-warmBorder/80',
					'font-semibold',
				);
				btn.classList.remove('text-warmMuted', 'font-medium');
			}
			if (dockBtn) {
				dockBtn.classList.add('text-sage', 'bg-sageLight/70', 'font-semibold');
				dockBtn.classList.remove('text-warmMuted');
			}
		} else {
			if (view) view.classList.add('hidden');
			if (btn) {
				btn.classList.remove(
					'bg-white',
					'text-espresso',
					'shadow-sm',
					'border',
					'border-warmBorder/80',
					'font-semibold',
				);
				btn.classList.add('text-warmMuted', 'font-medium');
			}
			if (dockBtn) {
				dockBtn.classList.remove(
					'text-sage',
					'bg-sageLight/70',
					'font-semibold',
				);
				dockBtn.classList.add('text-warmMuted');
			}
		}
	}

	if (tabName === 'pantry') renderPantryTable();
	if (tabName === 'menu') renderSavedMenu();
	if (tabName === 'calculator') renderCalculator();
	if (tabName === 'orders') renderOrdersSection();
	if (tabName === 'scaleLog') renderScaleLogs();
	saveState();
}

function setupCurrencySelectors() {
	var mobileSel = document.getElementById('currencySelectMobile');
	var desktopSel = document.getElementById('currencySelectDesktop');
	if (mobileSel) mobileSel.value = state.currency;
	if (desktopSel) desktopSel.value = state.currency;

	var onChange = function (e) {
		state.currency = e.target.value;
		if (mobileSel) mobileSel.value = state.currency;
		if (desktopSel) desktopSel.value = state.currency;
		saveState();
		renderAll();
	};

	if (mobileSel) mobileSel.addEventListener('change', onChange);
	if (desktopSel) desktopSel.addEventListener('change', onChange);
}

function updateCurrencyPrefixes() {
	var sym =
		(CURRENCIES[state.currency] && CURRENCIES[state.currency].symbol) || '$';
	var els = document.querySelectorAll('.currency-symbol-prefix');
	for (var i = 0; i < els.length; i++) {
		els[i].textContent = sym;
	}
}

// -----------------------------------------------------------------------
// 10. UTILITIES & INITIALIZATION
// -----------------------------------------------------------------------
function updateBadges() {
	document.getElementById('pantryCountBadge').textContent = state.pantry.length;
	document.getElementById('menuCountBadge').textContent =
		state.savedRecipes.length;
	var activeOrdersCount = state.orders.filter(function (o) {
		return o.status !== 'Delivered';
	}).length;
	document.getElementById('ordersCountBadge').textContent = activeOrdersCount;
	document.getElementById('scaleLogCountBadge').textContent =
		state.scaleLogs.length;
	document.getElementById('recentlyDeletedCount').textContent =
		state.recentlyDeleted.length;

	var dockPantry = document.getElementById('dockPantryBadge');
	var dockOrders = document.getElementById('dockOrdersBadge');
	if (dockPantry) dockPantry.textContent = state.pantry.length;
	if (dockOrders) dockOrders.textContent = activeOrdersCount;
}

function formatFriendlyDate(isoDateStr) {
	if (!isoDateStr) return 'No date';
	var parts = isoDateStr.split('-');
	if (parts.length !== 3) return isoDateStr;
	var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
	return d.toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
	});
}

function escapeHtml(str) {
	return String(str || '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;');
}

function renderAll() {
	updateCurrencyPrefixes();
	updateBadges();
	renderCalculator();
	renderPantryTable();
	renderSavedMenu();
	renderOrdersSection();
	renderScaleLogs();
}

function initApp() {
	if (window._miseInitialized) return;
	window._miseInitialized = true;
	loadState();
	setupCurrencySelectors();
	renderAll();
	switchTab(state.activeTab || 'calculator');
}

if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initApp);
} else {
	initApp();
}
