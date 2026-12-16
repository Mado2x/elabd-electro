// ==========================================
// المحرك التشغيلي الشامل لمعرض أولاد العبد
// ==========================================

const // ==========================================
// المحرك التشغيلي الشامل لمعرض أولاد العبد
// ==========================================

const STORAGE_KEY_DETAILED_SUPPLIERS = 'elabd_clean_suppliers_v6';
const STORAGE_KEY_SELLING_PRICES = 'elabd_clean_prices_v6';
const STORAGE_KEY_PRICE_RULES = 'elabd_clean_price_rules_v6';
const STORAGE_KEY_SALES = 'elabd_clean_sales_v6';
const STORAGE_KEY_CONTRACTS = 'elabd_clean_contracts_v6';
const STORAGE_KEY_EXPENSES = 'elabd_clean_expenses_v6';
const STORAGE_KEY_CURRENT_TAB = 'elabd_clean_tab_v6';
const STORAGE_KEY_SHIFTS_ARCHIVE = 'elabd_shifts_archive_v6';
const STORAGE_KEY_PROMO_TEMPLATE = 'elabd_promo_template_v6';

const STORAGE_KEY_OWNER_PASS = 'elabd_owner_password_v6';
const STORAGE_KEY_CASH_HIDDEN = 'elabd_cash_hidden_v6';
const STORAGE_KEY_ACTIVE_SHIFT = 'elabd_active_shift_v6';
const STORAGE_KEY_STAFF_USERS = 'elabd_staff_users_v6';
const STORAGE_KEY_CURRENT_USER = 'elabd_current_user_v6';

let currentSupplierShipmentCart = [];
let currentSaleInvoiceCart = [];
let selectedSupplierId = null;
let currentCollectingContractId = null;
let currentCollectingInstallmentNum = null;
let currentCollectingFullAmount = 0;
let currentCollectingRemainingAmount = 0;
let currentContractForWhatsApp = null;
let activeCustomerPhoneForProfile = null;
let activeInvoiceIdInProfile = null;
let currentEditingInvoiceId = null;
let currentStrictSelectedDevice = null;
let currentViewedSaleIdForPrint = null;
let html5QrCodeScannerInstance = null;
let currentTargetInputIdForScanner = null;
let lastInquiredDeviceObject = null;
let toastTimeoutInstance = null;

let selectedBulkCustomersSet = new Set();
let bulkWhatsAppQueueList = [];
let bulkWhatsAppCurrentIndex = 0;

// =================== الحسابات والصلاحيات ===================
function getStaffUsers() {
  const defaults = {
    emad: { username: 'emad', name: 'عماد', password: String(localStorage.getItem(STORAGE_KEY_OWNER_PASS) || '1234'), role: 'admin' },
    mohab: { username: 'mohab', name: 'مهاب', password: '2026', role: 'staff' }
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STAFF_USERS);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      emad: { ...defaults.emad, ...(parsed.emad || {}), role: 'admin' },
      mohab: { ...defaults.mohab, ...(parsed.mohab || {}), role: 'staff' }
    };
  } catch (_) {
    return defaults;
  }
}

function saveStaffUsers(users) {
  localStorage.setItem(STORAGE_KEY_STAFF_USERS, JSON.stringify(users));
  if (users.emad && users.emad.password) {
    localStorage.setItem(STORAGE_KEY_OWNER_PASS, String(users.emad.password));
  }
}

function getCurrentUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function updateUserSessionUI() {
  const user = getCurrentUser();
  const overlay = document.getElementById('authLoginOverlay');
  const badge = document.getElementById('currentUserBadge');
  if (!user) {
    if (overlay) overlay.classList.remove('hidden');
    if (badge) badge.innerText = 'غير مسجل';
    return;
  }
  if (overlay) overlay.classList.add('hidden');
  if (badge) {
    badge.innerHTML = user.role === 'admin'
      ? `<i class="fa-solid fa-shield-halved text-amber-500 ml-1"></i> ${user.name} (أدمن)`
      : `<i class="fa-solid fa-user text-cyan-400 ml-1"></i> ${user.name} (مدير المعرض)`;
  }
}

function handleUserLogin() {
  const uInput = document.getElementById('loginUsernameInput');
  const pInput = document.getElementById('loginPasswordInput');
  const username = (uInput?.value || '').trim().toLowerCase();
  const password = (pInput?.value || '').trim();
  const users = getStaffUsers();
  const account = users[username];
  if (!account || String(account.password) !== password) {
    showToast('اسم المستخدم أو كلمة المرور غير صحيحة', 'error');
    return;
  }
  localStorage.setItem(STORAGE_KEY_CURRENT_USER, JSON.stringify({
    username: account.username,
    name: account.name,
    role: account.role
  }));
  if (pInput) pInput.value = '';
  updateUserSessionUI();
  showToast(`مرحباً ${account.name}`, 'success');
}

function logoutCurrentUser() {
  localStorage.removeItem(STORAGE_KEY_CURRENT_USER);
  updateUserSessionUI();
}

function requireOwnerAuth(actionCallback) {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    updateUserSessionUI();
    return;
  }
  if (currentUser.role !== 'admin') {
    showToast('هذا الإجراء مخصص لحساب الأدمن (عماد) فقط', 'error');
    return;
  }
  if (typeof actionCallback === 'function') actionCallback();
}

function changeOwnerPasswordModal() {
  requireOwnerAuth(() => {
    const users = getStaffUsers();
    if (!window.Swal) return;
    Swal.fire({
      title: 'إدارة كلمات مرور الحسابات 🔑',
      html: `
        <div class="text-right space-y-2.5 text-xs">
          <label class="block font-bold">كلمة مرور عماد (أدمن):</label>
          <input id="swalEmadPass" type="password" class="swal2-input m-0 w-full text-xs" value="${users.emad.password}">
          <label class="block font-bold pt-1">كلمة مرور مهاب (مدير المعرض):</label>
          <input id="swalMohabPass" type="password" class="swal2-input m-0 w-full text-xs" value="${users.mohab.password}">
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'حفظ',
      cancelButtonText: 'إلغاء',
      confirmButtonColor: '#16a34a',
      preConfirm: () => ({
        emadPass: document.getElementById('swalEmadPass').value.trim(),
        mohabPass: document.getElementById('swalMohabPass').value.trim()
      })
    }).then((res) => {
      if (!res.isConfirmed || !res.value) return;
      if (res.value.emadPass.length < 3 || res.value.mohabPass.length < 3) {
        showToast('يجب أن تكون كل كلمة مرور 3 أحرف/أرقام على الأقل', 'error');
        return;
      }
      users.emad.password = res.value.emadPass;
      users.mohab.password = res.value.mohabPass;
      saveStaffUsers(users);
      showToast('تم تحديث كلمات المرور بنجاح ✅', 'success');
    });
  });
}

function resetAllSystemDataProtected() {
  requireOwnerAuth(() => {
    const executeWipe = () => {
      if (typeof exportCurrentDatabaseToExcel === 'function') exportCurrentDatabaseToExcel(false);
      const savedUsers = localStorage.getItem(STORAGE_KEY_STAFF_USERS);
      const savedCurrentUser = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
      const savedPass = localStorage.getItem(STORAGE_KEY_OWNER_PASS);
      const savedTheme = localStorage.getItem('elabd_theme_mode');
      localStorage.clear();
      if (savedUsers) localStorage.setItem(STORAGE_KEY_STAFF_USERS, savedUsers);
      if (savedCurrentUser) localStorage.setItem(STORAGE_KEY_CURRENT_USER, savedCurrentUser);
      if (savedPass) localStorage.setItem(STORAGE_KEY_OWNER_PASS, savedPass);
      if (savedTheme) localStorage.setItem('elabd_theme_mode', savedTheme);
      showToast('تم تصفير جميع البيانات بنجاح...', 'success');
      setTimeout(() => location.reload(), 1200);
    };
    if (window.Swal) {
      Swal.fire({
        title: 'تحذير: تصفير قاعدة البيانات بالكامل! ⚠️',
        text: 'سيتم حذف جميع البيانات نهائياً (مع تنزيل نسخة Excel احتياطية). هل أنت متأكد؟',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'نعم، صفّر النظام الآن 🗑️',
        cancelButtonText: 'تراجع',
        confirmButtonColor: '#dc2626'
      }).then((res) => { if (res.isConfirmed) executeWipe(); });
    } else if (confirm('هل أنت متأكد من تصفير جميع بيانات البرنامج؟')) {
      executeWipe();
    }
  });
}

// =================== إخفاء وإظهار الصندوق ===================
function toggleCashBoxPrivacy() {
  const isHidden = localStorage.getItem(STORAGE_KEY_CASH_HIDDEN) === 'true';
  localStorage.setItem(STORAGE_KEY_CASH_HIDDEN, (!isHidden).toString());
  applyCashBoxPrivacyState();
}

function applyCashBoxPrivacyState() {
  const isHidden = localStorage.getItem(STORAGE_KEY_CASH_HIDDEN) === 'true';
  document.querySelectorAll('.cash-sensitive-val').forEach(el => {
    if (isHidden) el.innerText = '••••••';
    else if (el.dataset.realVal) el.innerText = el.dataset.realVal;
  });
  const icon = document.getElementById('cashEyeIcon');
  const text = document.getElementById('cashEyeText');
  if (icon && text) {
    icon.className = isHidden ? 'fa-solid fa-eye text-cyan-400' : 'fa-solid fa-eye-slash';
    text.innerText = isHidden ? 'إظهار' : 'إخفاء';
  }
}

// =================== المظهر والإشعارات ===================
function initThemeMode() { applyTheme(localStorage.getItem('elabd_theme_mode') || 'dark'); }
function toggleThemeMode() {
  const targetTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(targetTheme);
  localStorage.setItem('elabd_theme_mode', targetTheme);
}
function applyTheme(theme) {
  const html = document.documentElement;
  const statusText = document.getElementById('themeStatusText');
  const switchIcon = document.getElementById('themeSwitchIcon');
  const mobileBtn = document.getElementById('mobileThemeToggleBtn');
  if (theme === 'dark') {
    html.classList.add('dark'); html.classList.remove('light');
    if (statusText) statusText.innerHTML = '<i class="fa-solid fa-moon text-indigo-400"></i> الوضع الليلي';
    if (switchIcon) switchIcon.innerText = '☀️';
    if (mobileBtn) mobileBtn.innerText = '🌙';
  } else {
    html.classList.remove('dark'); html.classList.add('light');
    if (statusText) statusText.innerHTML = '<i class="fa-solid fa-sun text-amber-500"></i> الوضع النهاري';
    if (switchIcon) switchIcon.innerText = '🌙';
    if (mobileBtn) mobileBtn.innerText = '☀️';
  }
}

window.alert = function(msg) {
  msg = String(msg ?? '');
  const isError = msg.includes('يرجى') || msg.includes('عفواً') || msg.includes('أكبر') || msg.includes('تعذر') || msg.includes('خطأ') || msg.includes('غير صحيح') || msg.includes('أقل من');
  if (window.Swal) {
    Swal.fire({
      title: isError ? 'تنبيه' : 'تمت العملية',
      text: msg,
      icon: isError ? 'warning' : 'success',
      confirmButtonText: 'تمام',
      confirmButtonColor: '#2563eb'
    });
  } else {
    showToast(msg, isError ? 'error' : 'success');
  }
};

function showToast(message, type = 'success', title = '') {
  const box = document.getElementById('toastNotificationBox');
  const iconBox = document.getElementById('toastIconBox');
  const titleEl = document.getElementById('toastTitle');
  const msgEl = document.getElementById('toastMessage');
  if (!box) return;
  msgEl.innerText = message;
  titleEl.innerText = title || (type === 'success' ? 'عملية ناجحة' : 'تنبيه');
  if (type === 'success') {
    box.className = "fixed top-5 left-1/2 -translate-x-1/2 z-[100] transition-all duration-300 transform translate-y-0 opacity-100 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md max-w-sm w-[90%] md:w-auto bg-slate-900/95 border-emerald-500/40 text-emerald-400";
    iconBox.className = "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-emerald-500/20 text-emerald-400 text-sm";
    iconBox.innerHTML = '<i class="fa-solid fa-check"></i>';
  } else {
    box.className = "fixed top-5 left-1/2 -translate-x-1/2 z-[100] transition-all duration-300 transform translate-y-0 opacity-100 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md max-w-sm w-[90%] md:w-auto bg-slate-900/95 border-rose-500/40 text-rose-400";
    iconBox.className = "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-rose-500/20 text-rose-400 text-sm";
    iconBox.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
  }
  if (toastTimeoutInstance) clearTimeout(toastTimeoutInstance);
  toastTimeoutInstance = setTimeout(() => {
    box.classList.remove('translate-y-0', 'opacity-100');
    box.classList.add('-translate-y-24', 'opacity-0');
  }, 2500);
}

// =================== قواعد البيانات والمخزن ===================
function getFormattedDateTimeNow() {
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let hours = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'م' : 'ص';
  hours = hours % 12 || 12;
  return { date: dateStr, time: `${hours}:${minutes} ${ampm}`, full: `${dateStr} (${hours}:${minutes} ${ampm})` };
}

function getDetailedSuppliers() { try { const d = localStorage.getItem(STORAGE_KEY_DETAILED_SUPPLIERS); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setDetailedSuppliers(d) { localStorage.setItem(STORAGE_KEY_DETAILED_SUPPLIERS, JSON.stringify(d)); invalidateInventoryCache(); }
function getSellingPrices() { try { const d = localStorage.getItem(STORAGE_KEY_SELLING_PRICES); if (d) return JSON.parse(d); } catch (e) {} return {}; }
function setSellingPrices(d) { localStorage.setItem(STORAGE_KEY_SELLING_PRICES, JSON.stringify(d)); invalidateInventoryCache(); }
function getPriceRules() { try { const d = localStorage.getItem(STORAGE_KEY_PRICE_RULES); if (d) return JSON.parse(d); } catch (e) {} return {}; }
function setPriceRules(d) { localStorage.setItem(STORAGE_KEY_PRICE_RULES, JSON.stringify(d)); invalidateInventoryCache(); }
function getStoredContracts() { try { const d = localStorage.getItem(STORAGE_KEY_CONTRACTS); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setStoredContracts(d) { localStorage.setItem(STORAGE_KEY_CONTRACTS, JSON.stringify(d)); }
function getStoredSales() { try { const d = localStorage.getItem(STORAGE_KEY_SALES); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setStoredSales(d) { localStorage.setItem(STORAGE_KEY_SALES, JSON.stringify(d)); invalidateInventoryCache(); }
function getStoredExpenses() { try { const d = localStorage.getItem(STORAGE_KEY_EXPENSES); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setStoredExpenses(d) { localStorage.setItem(STORAGE_KEY_EXPENSES, JSON.stringify(d)); }
function getStoredShiftsArchive() { try { const d = localStorage.getItem(STORAGE_KEY_SHIFTS_ARCHIVE); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setStoredShiftsArchive(d) { localStorage.setItem(STORAGE_KEY_SHIFTS_ARCHIVE, JSON.stringify(d)); }

function calculateAllSuppliersTotalRemaining() {
  let totalRemaining = 0;
  getDetailedSuppliers().forEach(sup => { (sup.items || []).forEach(it => { totalRemaining += Math.max(0, (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0)); }); });
  return totalRemaining;
}
function calculateTotalExpenses() { return getStoredExpenses().reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0); }

let cachedInventoryResult = null;
let cachedInventoryKey = '';
let showAllInventoryRows = false;
function invalidateInventoryCache() { cachedInventoryResult = null; cachedInventoryKey = ''; }
function toggleShowAllInventory() {
  showAllInventoryRows = !showAllInventoryRows;
  const btn = document.getElementById('toggleAllInventoryBtn');
  if (btn) btn.innerText = showAllInventoryRows ? 'عرض أول 50 صنفاً' : 'عرض كل الأصناف';
  renderInventoryTable();
}

function buildDynamicInventory() {
  const rawSup = localStorage.getItem(STORAGE_KEY_DETAILED_SUPPLIERS) || '';
  const rawSales = localStorage.getItem(STORAGE_KEY_SALES) || '';
  const rawPrices = localStorage.getItem(STORAGE_KEY_SELLING_PRICES) || '';
  const rawRules = localStorage.getItem(STORAGE_KEY_PRICE_RULES) || '';
  const currentKey = `${rawSup.length}:${rawSales.length}:${rawPrices.length}:${rawRules.length}:${rawSup.slice(0, 64)}:${rawSales.slice(0, 64)}`;
  if (cachedInventoryResult && cachedInventoryKey === currentKey) return cachedInventoryResult;

  const suppliers = getDetailedSuppliers();
  const sales = getStoredSales();
  const sellingPrices = getSellingPrices();
  const priceRules = getPriceRules();
  const inventoryMap = {};

  suppliers.forEach(sup => {
    (sup.items || []).forEach(it => {
      const buyPrice = parseFloat(it.unitPrice) || 0;
      const rule = priceRules[it.name] || { marginPct: 20, standardMinPrice: 0 };
      const marginPct = Number.isFinite(Number(rule.marginPct)) ? Number(rule.marginPct) : 20;
      const defaultCash = Math.round(buyPrice * (1 + marginPct / 100));
      const minAllowed = Math.max(buyPrice, Number(rule.standardMinPrice) || defaultCash);

      if (!inventoryMap[it.id]) {
        inventoryMap[it.id] = {
          itemId: it.id,
          barcode: it.barcode || ('BAR-' + it.id),
          name: it.name,
          supplierId: sup.id,
          supplierName: sup.name,
          supplyDate: it.date || '',
          buyPrice,
          marginPct,
          standardMinPrice: minAllowed,
          initialQty: parseInt(it.qty) || 0,
          currentQty: parseInt(it.qty) || 0,
          cashPrice: sellingPrices[it.name] || defaultCash
        };
      } else {
        inventoryMap[it.id].initialQty += parseInt(it.qty) || 0;
        inventoryMap[it.id].currentQty += parseInt(it.qty) || 0;
      }
    });
  });

  const inventoryItems = Object.values(inventoryMap);
  const normalizeItemName = val => String(val || '').trim().toLowerCase();
  const findInventoryItem = soldItem => {
    if (soldItem && soldItem.itemId && inventoryMap[soldItem.itemId]) return inventoryMap[soldItem.itemId];
    if (soldItem && soldItem.barcode) {
      const byBarcode = inventoryItems.filter(x => String(x.barcode || '') === String(soldItem.barcode));
      if (byBarcode.length === 1) return byBarcode[0];
    }
    const name = normalizeItemName(soldItem && soldItem.name);
    if (!name) return null;
    const byExactName = inventoryItems.filter(x => normalizeItemName(x.name) === name);
    return byExactName.length === 1 ? byExactName[0] : null;
  };

  sales.forEach(sale => {
    const saleItems = (Array.isArray(sale.items) && sale.items.length) ? sale.items : parseItemsFromRecord(sale);
    saleItems.forEach(soldItm => {
      const itemEntry = findInventoryItem(soldItm);
      if (itemEntry) itemEntry.currentQty -= Math.max(0, parseInt(soldItm.qty, 10) || 1);
    });
  });

  cachedInventoryResult = Object.values(inventoryMap);
  cachedInventoryKey = currentKey;
  return cachedInventoryResult;
}

function parseItemsFromRecord(record) {
  if (record.items && Array.isArray(record.items) && record.items.length > 0) return record.items;
  const str = record.deviceName || '';
  const parts = str.split('+').map(p => p.trim()).filter(Boolean);
  const totalCash = parseFloat(record.cashPrice || record.totalPrice || 0) || 0;
  const totalCount = parseInt(record.quantity || 1, 10) || 1;
  const fallbackUnit = Math.round(totalCash / totalCount);

  return parts.map(clean => {
    const matchQty = clean.match(/\(عدد\s*(\d+)\)/);
    const qty = matchQty ? parseInt(matchQty[1], 10) : 1;
    const name = clean.replace(/\(عدد\s*\d+\)/, '').trim();
    return {
      name: name || clean,
      qty,
      unitPrice: fallbackUnit,
      total: fallbackUnit * qty,
      serial: record.serialNumber || 'SN-AUTO'
    };
  });
}

// =================== الورديات ===================
function createFreshShiftObject() {
  const dt = getFormattedDateTimeNow();
  const archive = getStoredShiftsArchive();
  return {
    id: 'SHIFT-' + (archive.length + 1) + '-' + Date.now().toString().slice(-3),
    status: 'open', openedAt: dt.full, date: dt.date,
    directSalesCash: 0, installmentsCash: 0, expensesDeducted: 0, supplierPayments: 0, logs: []
  };
}
function getActiveShift() { try { const d = localStorage.getItem(STORAGE_KEY_ACTIVE_SHIFT); return d ? JSON.parse(d) : null; } catch (e) { return null; } }
function updateShiftButtonUI() {
  const activeShift = getActiveShift();
  const btn = document.getElementById('shiftToggleStatusBtn');
  if (!btn) return;
  if (activeShift && activeShift.status === 'open') {
    const netNow = (activeShift.directSalesCash || 0) + (activeShift.installmentsCash || 0) - (activeShift.expensesDeducted || 0);
    btn.className = "w-full py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow";
    btn.innerHTML = `<i class="fa-solid fa-lock"></i> إغلاق الوردية النشطة (${netNow.toLocaleString()} ج)`;
  } else {
    btn.className = "w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow";
    btn.innerHTML = `<i class="fa-solid fa-play"></i> تفعيل وردية جديدة (0 ج)`;
  }
}
function toggleShiftActivationState() {
  const activeShift = getActiveShift();
  if (!activeShift || activeShift.status !== 'open') {
    const newShift = createFreshShiftObject();
    localStorage.setItem(STORAGE_KEY_ACTIVE_SHIFT, JSON.stringify(newShift));
    updateShiftButtonUI();
    showToast(`تم تفعيل وردية جديدة (${newShift.id}) ✅`, 'success');
  } else {
    openDailyShiftModal();
  }
}
function logActionToActiveShift(categoryKey, actionLabel, description, amount = 0) {
  let activeShift = getActiveShift();
  if (!activeShift || activeShift.status !== 'open') activeShift = createFreshShiftObject();
  const val = parseFloat(amount) || 0;
  if (categoryKey === 'sale') activeShift.directSalesCash = (activeShift.directSalesCash || 0) + val;
  if (categoryKey === 'installment') activeShift.installmentsCash = (activeShift.installmentsCash || 0) + val;
  if (categoryKey === 'expense') activeShift.expensesDeducted = (activeShift.expensesDeducted || 0) + val;
  if (categoryKey === 'supplier') activeShift.supplierPayments = (activeShift.supplierPayments || 0) + val;
  activeShift.logs.push({ time: getFormattedDateTimeNow().time, type: actionLabel, desc: description, amount: val });
  localStorage.setItem(STORAGE_KEY_ACTIVE_SHIFT, JSON.stringify(activeShift));
  updateShiftButtonUI();
}

// =================== بدء التشغيل والتنقل ===================
window.addEventListener('DOMContentLoaded', () => {
  initThemeMode();
  updateShiftButtonUI();
  updateUserSessionUI();
  const dt = getFormattedDateTimeNow();
  const saleDateInput = document.getElementById('saleDateInput'); if (saleDateInput && !saleDateInput.value) saleDateInput.value = dt.date;
  const startDateInput = document.getElementById('instStartDate'); if (startDateInput) startDateInput.value = dt.date;
  const expenseDate = document.getElementById('expenseDateInput'); if (expenseDate) expenseDate.value = dt.date;
  const reportMonthInput = document.getElementById('selectedReportMonthInput'); if (reportMonthInput && !reportMonthInput.value) reportMonthInput.value = dt.date.substring(0, 7);
  const yearSelect = document.getElementById('annualReportYearSelect'); if (yearSelect) yearSelect.value = dt.date.substring(0, 4);
  toggleInstallmentFields();
  switchView(localStorage.getItem(STORAGE_KEY_CURRENT_TAB) || 'dashboard');
});

function toggleSidebar() {
  const sb = document.getElementById('sidebar'); const ov = document.getElementById('sidebarOverlay');
  if (!sb) return;
  const isClosed = sb.classList.contains('translate-x-full');
  sb.classList.toggle('translate-x-full', !isClosed); sb.classList.toggle('translate-x-0', isClosed);
  if (ov) ov.classList.toggle('hidden', !isClosed);
}

function switchView(viewName) {
  if (window.innerWidth < 768) {
    const sb = document.getElementById('sidebar');
    if (sb && !sb.classList.contains('translate-x-full')) toggleSidebar();
  }
  localStorage.setItem(STORAGE_KEY_CURRENT_TAB, viewName);
  ['dashboard', 'reports', 'suppliers', 'installments', 'inventory', 'sales', 'expenses', 'customers', 'shifts-archive'].forEach(v => {
    const section = document.getElementById(`view-${v}`); if (section) section.classList.add('hidden');
    const navBtn = document.getElementById(`nav-${v}`); if (navBtn) navBtn.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition';
  });
  const targetSection = document.getElementById(`view-${viewName}`); if (targetSection) targetSection.classList.remove('hidden');
  const activeBtn = document.getElementById(`nav-${viewName}`); if (activeBtn) activeBtn.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-600/20 dark:text-cyan-400 border border-blue-200 dark:border-blue-500/30 font-bold transition';
  if (viewName === 'dashboard') renderDashboard();
  if (viewName === 'reports') renderAnnualReportsView();
  if (viewName === 'suppliers') renderSuppliersTable();
  if (viewName === 'installments') renderInstallmentsTable();
  if (viewName === 'inventory') renderInventoryTable();
  if (viewName === 'sales') renderSalesTable();
  if (viewName === 'expenses') renderExpensesTable();
  if (viewName === 'customers') renderCustomersDirectory();
  if (viewName === 'shifts-archive') renderShiftsArchive();
}

function openModal(id) { const el = document.getElementById(id); if (el) { el.classList.remove('hidden'); if (id === 'newSaleModal') clearSaleModalFields(); } }
function closeModal(id) { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }

// =================== الرئيسية وتقارير المبيعات حسب الصنف ===================
function renderDashboard() {
  const sales = getStoredSales();
  const contracts = getStoredContracts();
  const inventory = buildDynamicInventory();
  const selectedMonthVal = document.getElementById('selectedReportMonthInput')?.value || new Date().toISOString().substring(0, 7);

  let cashCollectedVal = 0;
  let installmentsRemainingVal = 0;
  let grossProfitVal = 0;
  let filteredMonthPiecesCount = 0;
  const salesCountMap = {};

  const invByName = {};
  inventory.forEach(d => { invByName[String(d.name || '').trim().toLowerCase()] = d; });

  sales.forEach(s => {
    cashCollectedVal += (parseFloat(s.paidImmediately) || 0);
    const saleItems = parseItemsFromRecord(s);
    const saleDateStr = s.rawDate || (s.date ? String(s.date).split(' ')[0] : '');

    saleItems.forEach(it => {
      const qtySold = Math.max(1, parseInt(it.qty, 10) || 1);
      const itemName = String(it.name || '').trim();
      const invItem = invByName[itemName.toLowerCase()] || inventory.find(d => d.itemId === it.itemId);
      const itemTotal = parseFloat(it.total) || (qtySold * (parseFloat(it.unitPrice) || (invItem ? invItem.cashPrice : 0)));

      if (invItem) {
        grossProfitVal += Math.max(0, itemTotal - ((parseFloat(invItem.buyPrice) || 0) * qtySold));
      }
      if (saleDateStr && saleDateStr.startsWith(selectedMonthVal) && itemName) {
        filteredMonthPiecesCount += qtySold;
        salesCountMap[itemName] = (salesCountMap[itemName] || 0) + qtySold;
      }
    });
  });

  contracts.forEach(cnt => {
    installmentsRemainingVal += (parseFloat(cnt.remainingAmount) || 0);
    (cnt.installments || []).forEach(inst => { if (inst.paidActual > 0) cashCollectedVal += parseFloat(inst.paidActual); });
  });

  let totalPaidToSuppliers = 0;
  getDetailedSuppliers().forEach(sup => { (sup.items || []).forEach(it => { totalPaidToSuppliers += (parseFloat(it.paid) || 0); }); });
  const totalExpensesVal = calculateTotalExpenses();
  const netProfitVal = Math.max(0, grossProfitVal - totalExpensesVal);
  const suppliersDebtTotal = calculateAllSuppliersTotalRemaining();
  const netCashFlowVal = cashCollectedVal - (totalPaidToSuppliers + totalExpensesVal);

  const setSensitiveVal = (id, textVal, classNameStr = null) => {
    const el = document.getElementById(id); if (!el) return;
    el.dataset.realVal = textVal; el.innerText = textVal;
    if (classNameStr) el.className = classNameStr;
  };
  setSensitiveVal('dashTotalSalesVal', `${netCashFlowVal.toLocaleString()} ج.م`, netCashFlowVal >= 0 ? "text-3xl md:text-4xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight cash-sensitive-val" : "text-3xl md:text-4xl font-black text-rose-600 dark:text-rose-400 tracking-tight cash-sensitive-val");
  setSensitiveVal('dashCashCollectedVal', `${cashCollectedVal.toLocaleString()} ج.م`);
  setSensitiveVal('dashInstallmentsRemainingVal', `${installmentsRemainingVal.toLocaleString()} ج.م`);
  setSensitiveVal('dashSuppliersDebtsVal', `${suppliersDebtTotal.toLocaleString()} ج.م`);
  setSensitiveVal('dashTotalExpensesVal', `${totalExpensesVal.toLocaleString()} ج.م`);
  setSensitiveVal('dashNetProfitVal', `${netProfitVal.toLocaleString()} ج.م`);
  applyCashBoxPrivacyState();
  renderTopSellingProductsReport(salesCountMap, filteredMonthPiecesCount);

  const dueTableBody = document.getElementById('dueInstallmentsTableBody');
  if (!dueTableBody) return;
  dueTableBody.innerHTML = '';
  let dueCount = 0;
  contracts.forEach(cnt => {
    (cnt.installments || []).forEach(inst => {
      if (inst.status !== 'مدفوع بالكامل' && inst.dueDate && inst.dueDate.startsWith(selectedMonthVal)) {
        dueCount++;
        const remainingOnInst = inst.amount - (inst.paidActual || 0);
        dueTableBody.innerHTML += `<tr><td class="p-2.5 font-bold text-slate-900 dark:text-white">${cnt.customerName}<br><span class="text-[10px] text-slate-400">${cnt.customerPhone}</span></td><td class="p-2.5">${cnt.deviceName}</td><td class="p-2.5 font-bold text-rose-500">${inst.dueDate}</td><td class="p-2.5 font-black text-amber-500">${remainingOnInst.toLocaleString()} ج.م</td><td class="p-2.5 text-center space-x-1 space-x-reverse"><button onclick="openCollectInstallmentModal('${cnt.id}', ${inst.number})" class="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold">تحصيل 💰</button><button onclick="openChooseWhatsAppModal('${cnt.id}')" class="px-2 py-1 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 rounded-lg text-[10px] font-bold"><i class="fa-brands fa-whatsapp"></i></button></td></tr>`;
      }
    });
  });
  if (dueCount === 0) dueTableBody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">لا توجد أقساط مستحقة للتحصيل 👏</td></tr>`;
  const badgeElem = document.getElementById('dueCountBadge'); if (badgeElem) badgeElem.innerText = `${dueCount} عميل مستحق`;
}

function renderTopSellingProductsReport(salesCountMap, totalPiecesCount) {
  const container = document.getElementById('topSellingReportContainer'); if (!container) return;
  container.innerHTML = '';
  const sorted = Object.keys(salesCountMap).map(n => ({ name: n, count: salesCountMap[n] })).sort((a, b) => b.count - a.count);
  if (sorted.length === 0) { container.innerHTML = `<p class="text-xs text-slate-500 text-center py-4">لم يتم تسجيل أي عمليات بيع هذا الشهر بعد.</p>`; return; }
  sorted.forEach((prod, idx) => {
    const percentage = totalPiecesCount > 0 ? Math.round((prod.count / totalPiecesCount) * 100) : 0;
    container.innerHTML += `<div class="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl"><div class="flex justify-between items-center mb-1.5"><div class="flex items-center gap-2"><span class="w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-amber-500/20 text-amber-500' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}">${idx + 1}</span><span class="text-xs font-bold text-slate-900 dark:text-white">${prod.name}</span></div><div class="text-left"><b class="text-xs text-blue-600 dark:text-cyan-400 font-bold">${prod.count} قطع</b><span class="text-[10px] text-slate-400 mr-1">(${percentage}%)</span></div></div><div class="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div class="h-full rounded-full ${idx === 0 ? 'bg-amber-500' : 'bg-blue-600'}" style="width: ${percentage}%"></div></div></div>`;
  });
}

function renderAnnualReportsView() {
  const year = document.getElementById('annualReportYearSelect')?.value || '2026';
  const searchTxt = (document.getElementById('annualReportSearchInput')?.value || '').trim().toLowerCase();
  const productMap = {};
  const monthlyTotals = Array(13).fill(0);
  const monthlyRevenueTotals = Array(13).fill(0);
  let totalRev = 0, totalPcs = 0;

  getStoredSales().forEach(sale => {
    const saleDateStr = sale.rawDate || (sale.date ? String(sale.date).split(' ')[0] : '');
    if (!saleDateStr || !saleDateStr.startsWith(year)) return;
    const m = parseInt(saleDateStr.split('-')[1], 10);
    if (isNaN(m) || m < 1 || m > 12) return;

    const saleItems = parseItemsFromRecord(sale);
    saleItems.forEach(it => {
      const itemName = String(it.name || '').trim() || 'جهاز';
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const tot = parseFloat(it.total) || (qty * (parseFloat(it.unitPrice) || 0));

      if (!productMap[itemName]) {
        productMap[itemName] = { name: itemName, monthly: Array(13).fill(0), totalQty: 0, totalRevenue: 0 };
      }
      productMap[itemName].monthly[m] += qty;
      productMap[itemName].totalQty += qty;
      productMap[itemName].totalRevenue += tot;

      monthlyTotals[m] += qty;
      monthlyRevenueTotals[m] += tot;
      totalRev += tot;
      totalPcs += qty;
    });
  });

  document.getElementById('annualTotalRevenueVal').innerText = `${totalRev.toLocaleString()} ج.م`;
  document.getElementById('annualTotalPiecesVal').innerText = `${totalPcs.toLocaleString()} قطعة`;

  const allProducts = Object.values(productMap);
  const topProd = allProducts.slice().sort((a, b) => b.totalQty - a.totalQty)[0];
  if (document.getElementById('annualTopProductVal')) {
    document.getElementById('annualTopProductVal').innerText = topProd ? `${topProd.name} (${topProd.totalQty})` : '--';
  }
  let bestMonthIdx = 0;
  for (let i = 1; i <= 12; i++) {
    if (monthlyRevenueTotals[i] > monthlyRevenueTotals[bestMonthIdx]) bestMonthIdx = i;
  }
  if (document.getElementById('annualBestMonthVal')) {
    document.getElementById('annualBestMonthVal').innerText = bestMonthIdx ? `شهر ${bestMonthIdx}` : '--';
  }

  const filtered = allProducts.filter(p => !searchTxt || p.name.toLowerCase().includes(searchTxt));
  const tbody = document.getElementById('annualReportTableBody');
  tbody.innerHTML = filtered.length
    ? filtered.map(p => `<tr><td class="p-2.5 text-right font-bold sticky right-0 bg-white dark:bg-[#0c1222]">${p.name}</td>${Array.from({ length: 12 }, (_, i) => i + 1).map(m => `<td class="p-2 font-bold">${p.monthly[m] || '-'}</td>`).join('')}<td class="p-2.5 font-bold text-blue-600">${p.totalQty}</td><td class="p-2.5 font-bold text-emerald-600">${p.totalRevenue.toLocaleString()} ج</td></tr>`).join('')
    : `<tr><td colspan="15" class="p-6 text-center text-slate-500">لا توجد مبيعات مسجلة في سنة ${year}.</td></tr>`;
}

function exportAnnualReportToExcel() {
  const year = document.getElementById('annualReportYearSelect')?.value || '2026';
  const map = {};
  getStoredSales().forEach(sale => {
    const saleDateStr = sale.rawDate || (sale.date ? String(sale.date).split(' ')[0] : '');
    if (!saleDateStr || !saleDateStr.startsWith(year)) return;
    const m = parseInt(saleDateStr.split('-')[1], 10);
    parseItemsFromRecord(sale).forEach(it => {
      const name = String(it.name || '').trim() || 'جهاز';
      const qty = Math.max(1, parseInt(it.qty, 10) || 1);
      const tot = parseFloat(it.total) || (qty * (parseFloat(it.unitPrice) || 0));
      if (!map[name]) map[name] = { "اسم الجهاز": name, "إجمالي القطع": 0, "إجمالي المبيعات": 0 };
      map[name][`ش ${m}`] = (map[name][`ش ${m}`] || 0) + qty;
      map[name]["إجمالي القطع"] += qty;
      map[name]["إجمالي المبيعات"] += tot;
    });
  });
  const ws = XLSX.utils.json_to_sheet(Object.values(map));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `تقرير_${year}`);
  XLSX.writeFile(wb, `تقرير_مبيعات_أولاد_العبد_${year}.xlsx`);
}

// =================== فواتير البيع (إضافة / تعديل / حذف + إرجاع للمخزن) ===================
function renderSalesTable() {
  const sales = getStoredSales(); const tbody = document.getElementById('salesInvoicesTableBody'); if (!tbody) return;
  tbody.innerHTML = '';
  if (sales.length === 0) { tbody.innerHTML = '<tr><td colspan="8" class="p-6 text-center text-slate-500">لا توجد فواتير مبيعات مسجلة بعد.</td></tr>'; return; }
  sales.forEach(s => {
    tbody.innerHTML += `<tr>
      <td class="p-2.5 font-bold cursor-pointer" onclick="viewSingleInvoiceDetails('${s.id}')">#${s.id}</td>
      <td class="p-2.5 font-mono text-xs">${s.date}</td>
      <td class="p-2.5 font-bold">${s.customerName}<br><span class="text-[10px] text-slate-400">${s.customerPhone}</span></td>
      <td class="p-2.5 cursor-pointer" onclick="viewSingleInvoiceDetails('${s.id}')">${s.deviceName}</td>
      <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${s.type === 'كاش' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}">${s.type}</span></td>
      <td class="p-2.5 font-bold">${(parseFloat(s.totalPrice) || 0).toLocaleString()} ج.م</td>
      <td class="p-2.5 font-bold text-emerald-600">${(parseFloat(s.paidImmediately) || 0).toLocaleString()} ج.م</td>
      <td class="p-2.5 text-center space-x-1 space-x-reverse whitespace-nowrap">
        <button onclick="viewSingleInvoiceDetails('${s.id}')" class="px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs font-bold">عرض 📄</button>
        <button onclick="openEditInvoiceModal('${s.id}')" class="px-2 py-1 bg-amber-100 text-amber-700 rounded-lg text-xs font-bold">تعديل ✏️</button>
        <button onclick="deleteSaleInvoice('${s.id}')" class="px-2 py-1 bg-rose-100 text-rose-700 rounded-lg text-xs font-bold">حذف 🗑️</button>
      </td>
    </tr>`;
  });
}

function deleteSaleInvoice(saleId) {
  requireOwnerAuth(() => {
    const confirmDelete = () => {
      const sales = getStoredSales();
      const targetSale = sales.find(s => s.id === saleId);
      if (!targetSale) return;

      const updatedSales = sales.filter(s => s.id !== saleId);
      setStoredSales(updatedSales);

      if (targetSale.contractId) {
        const updatedContracts = getStoredContracts().filter(c => c.id !== targetSale.contractId);
        setStoredContracts(updatedContracts);
      }

      invalidateInventoryCache();
      renderDashboard();
      renderSalesTable();
      renderInstallmentsTable();
      renderInventoryTable();
      renderCustomersDirectory();
      renderAnnualReportsView();
      showToast(`تم حذف الفاتورة (#${saleId}) وإرجاع الأصناف للمخزن ✅`, 'success');
    };

    if (window.Swal) {
      Swal.fire({
        title: `حذف الفاتورة #${saleId}؟`,
        text: 'سيتم حذف الفاتورة وعقد التقسيط المرتبط بها وإرجاع الأصناف المباعة إلى المخزن.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'نعم، احذف وأرجع للمخزن',
        cancelButtonText: 'إلغاء',
        confirmButtonColor: '#dc2626'
      }).then(res => { if (res.isConfirmed) confirmDelete(); });
    } else if (confirm('هل تريد حذف الفاتورة وإرجاع الأصناف للمخزن؟')) {
      confirmDelete();
    }
  });
}

function handleDeviceSearchInput(term) {
  const dropdown = document.getElementById('deviceSearchResultsList'); if (!dropdown) return;
  const query = (term || '').trim().toLowerCase();
  const matches = buildDynamicInventory().filter(dev => !query || dev.name.toLowerCase().includes(query) || (dev.barcode && dev.barcode.toLowerCase().includes(query)));
  if (matches.length === 0) { dropdown.innerHTML = `<div class="p-3 text-center text-slate-500 text-xs">لا يوجد صنف مطابق في المخزن.</div>`; dropdown.classList.remove('hidden'); return; }
  const rowsHtml = matches.slice(0, 25).map(item => `<div onclick="applyDeviceFromStock('${item.itemId}')" class="p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-200 dark:border-slate-800 flex justify-between items-center"><div><b class="text-xs block">${item.name}</b><span class="text-[10px] text-slate-400">المورد: ${item.supplierName} | الحد الاستاندر: ${item.standardMinPrice.toLocaleString()} ج</span></div><div class="text-left"><span class="text-xs font-bold text-emerald-600 block">${item.cashPrice.toLocaleString()} ج</span><span class="text-[10px] font-bold ${item.currentQty <= 0 ? 'text-rose-500' : 'text-blue-600'}">${item.currentQty <= 0 ? 'نفذت الكمية' : 'المتاح: ' + item.currentQty}</span></div></div>`);
  dropdown.innerHTML = rowsHtml.join(''); dropdown.classList.remove('hidden');
}

function applyDeviceFromStock(itemId) {
  const item = buildDynamicInventory().find(i => i.itemId === itemId); if (!item) return;
  currentStrictSelectedDevice = item;
  document.getElementById('saleDeviceInput').value = item.name;
  document.getElementById('deviceSearchResultsList').classList.add('hidden');
  document.getElementById('saleItemPriceInput').value = item.cashPrice;
  const qtyInput = document.getElementById('saleItemQtyInput'); qtyInput.max = item.currentQty; qtyInput.value = 1;
  document.getElementById('selectedDeviceBadge').innerHTML = `<span class="text-emerald-600 font-bold">✔ تم اختيار: (${item.name})</span> - الرصيد: <b>${item.currentQty}</b> | حد الفصال: <b>${item.standardMinPrice.toLocaleString()} ج</b>`;
}

document.addEventListener('click', function(e) {
  const dropdown = document.getElementById('deviceSearchResultsList');
  const input = document.getElementById('saleDeviceInput');
  if (dropdown && !dropdown.contains(e.target) && e.target !== input) dropdown.classList.add('hidden');
});

function addItemToSaleCart() {
  const devName = document.getElementById('saleDeviceInput')?.value.trim() || '';
  const inventory = buildDynamicInventory();
  const matched = inventory.find(i => i.name.toLowerCase() === devName.toLowerCase()) || currentStrictSelectedDevice;
  if (!matched || matched.name !== devName) { alert('عفواً! يرجى اختيار الصنف من قائمة المخزن لضمان خصم الرصيد.'); return; }

  const rawPrice = parseFloat(document.getElementById('saleItemPriceInput')?.value);
  const unitPrice = Number.isFinite(rawPrice) && rawPrice > 0 ? rawPrice : matched.cashPrice;

  if (matched.standardMinPrice > 0 && unitPrice < matched.standardMinPrice) {
    alert(`لا يمكن البيع بأقل من السعر الاستاندر المحدد للصنف (${matched.standardMinPrice.toLocaleString()} ج.م).`);
    return;
  }

  const qty = parseInt(document.getElementById('saleItemQtyInput')?.value) || 1;
  if (qty <= 0 || qty > matched.currentQty) { alert(`الكمية غير متاحة. الرصيد المتوفر: ${matched.currentQty}`); return; }
  const serial = document.getElementById('saleItemSerialInput')?.value.trim() || 'SN-AUTO';
  currentSaleInvoiceCart.push({ itemId: matched.itemId, barcode: matched.barcode, name: matched.name, rawName: matched.name, qty, unitPrice, total: qty * unitPrice, serial });
  document.getElementById('saleDeviceInput').value = ''; currentStrictSelectedDevice = null;
  document.getElementById('saleItemPriceInput').value = ''; document.getElementById('saleItemSerialInput').value = '';
  document.getElementById('selectedDeviceBadge').innerHTML = '';
  renderSaleCartTbody();
}

function clearSaleModalFields() {
  currentSaleInvoiceCart = []; currentStrictSelectedDevice = null;
  const dt = getFormattedDateTimeNow();
  const saleDateInput = document.getElementById('saleDateInput'); if (saleDateInput) saleDateInput.value = dt.date;
  ['saleCustomerName', 'saleCustomerPhone', 'saleCustomerNationalId', 'saleGuarantorName', 'saleGuarantorPhone', 'saleGuarantorNationalId', 'saleDeviceInput', 'saleItemPriceInput', 'saleItemSerialInput'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  document.getElementById('instDownPayment').value = '0'; document.getElementById('instMonths').value = '10'; document.getElementById('instInterestRate').value = '35';
  if (document.getElementById('instStartDate')) document.getElementById('instStartDate').value = dt.date;
  document.getElementById('selectedDeviceBadge').innerHTML = ''; document.getElementById('saleTypeSelect').value = 'cash';
  toggleInstallmentFields(); renderSaleCartTbody();
}

function renderSaleCartTbody() {
  const tbody = document.getElementById('saleCartTbody'); if (!tbody) return;
  tbody.innerHTML = ''; let grandTotal = 0;
  currentSaleInvoiceCart.forEach((item, idx) => {
    grandTotal += item.total;
    tbody.innerHTML += `<tr><td class="p-2 font-bold">${item.name}</td><td class="p-2 font-mono text-xs">${item.serial}</td><td class="p-2 text-center font-bold">${item.qty}</td><td class="p-2">${item.unitPrice.toLocaleString()} ج</td><td class="p-2 font-bold">${item.total.toLocaleString()} ج</td><td class="p-2 text-center"><button onclick="removeSaleCartItem(${idx})" class="text-rose-500"><i class="fa-solid fa-xmark"></i></button></td></tr>`;
  });
  if (currentSaleInvoiceCart.length === 0) tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400">السلة فارغة.</td></tr>';
  document.getElementById('saleCartGrandTotalDisplay').innerText = `${grandTotal.toLocaleString()} ج.م`;
  calculateInstallmentMath();
}

function removeSaleCartItem(idx) { currentSaleInvoiceCart.splice(idx, 1); renderSaleCartTbody(); }
function toggleInstallmentFields() {
  const isInstallment = document.getElementById('saleTypeSelect')?.value === 'installment';
  document.getElementById('installmentFieldsBox')?.classList.toggle('hidden', !isInstallment);
  document.getElementById('guarantorAndNationalIdBox')?.classList.toggle('hidden', !isInstallment);
  if (isInstallment) calculateInstallmentMath();
}

function calculateInstallmentMath() {
  let cashTotal = 0; currentSaleInvoiceCart.forEach(it => cashTotal += it.total);
  const downPayment = parseFloat(document.getElementById('instDownPayment')?.value) || 0;
  const months = parseInt(document.getElementById('instMonths')?.value) || 10;
  const interestRate = parseFloat(document.getElementById('instInterestRate')?.value) || 0;
  const remainingBase = Math.max(0, cashTotal - downPayment);
  const interestAmount = Math.round(remainingBase * (interestRate / 100));
  const totalRemainingWithInterest = remainingBase + interestAmount;
  const grandTotalContract = downPayment + totalRemainingWithInterest;
  const monthlyAmount = months > 0 ? Math.round(totalRemainingWithInterest / months) : 0;
  document.getElementById('instCalculatedInterestVal').innerText = `${interestAmount.toLocaleString()} ج.م`;
  document.getElementById('instCalculatedTotal').innerText = `${grandTotalContract.toLocaleString()} ج.م`;
  document.getElementById('instCalculatedMonthly').innerText = `${monthlyAmount.toLocaleString()} ج / شهر`;
  return { cashPrice: cashTotal, downPayment, months, interestRate, interestAmount, grandTotalContract, monthlyAmount, totalRemainingWithInterest };
}

function handleSaveSaleInvoice() {
  if (currentSaleInvoiceCart.length === 0) { alert('يرجى إضافة جهاز واحد على الأقل للسلة.'); return; }
  const customerName = document.getElementById('saleCustomerName')?.value.trim() || '';
  const customerPhone = document.getElementById('saleCustomerPhone')?.value.trim() || '';
  if (!customerName || !customerPhone) { alert('يرجى كتابة اسم العميل ورقم الهاتف.'); return; }
  const saleType = document.getElementById('saleTypeSelect')?.value || 'cash';
  const dt = getFormattedDateTimeNow();
  const chosenSaleDate = document.getElementById('saleDateInput')?.value || dt.date;
  const fullDateDisplay = `${chosenSaleDate} (${dt.time})`;
  const sales = getStoredSales();
  const newInvoiceId = 'INV-' + (sales.length + 1) + '-' + Date.now().toString().slice(-3);
  const deviceNamesCombined = currentSaleInvoiceCart.map(i => `${i.name} (عدد ${i.qty})`).join(' + ');
  const serialsCombined = currentSaleInvoiceCart.map(i => i.serial).join(', ');
  let totalQty = 0, totalCashPrice = 0;
  currentSaleInvoiceCart.forEach(i => { totalQty += i.qty; totalCashPrice += i.total; });

  if (saleType === 'cash') {
    sales.unshift({
      id: newInvoiceId, date: fullDateDisplay, rawDate: chosenSaleDate, time: dt.time,
      customerName, customerPhone, deviceName: deviceNamesCombined, rawDeviceName: currentSaleInvoiceCart[0].name,
      serialNumber: serialsCombined, type: 'كاش', quantity: totalQty, unitPrice: totalCashPrice / totalQty,
      totalPrice: totalCashPrice, paidImmediately: totalCashPrice, contractId: null, items: [...currentSaleInvoiceCart]
    });
    setStoredSales(sales);
    logActionToActiveShift('sale', 'بيع كاش', `${customerName} (${deviceNamesCombined})`, totalCashPrice);
  } else {
    const math = calculateInstallmentMath();
    const contracts = getStoredContracts();
    const existingClient = contracts.find(c => (c.customerPhone || '').toString().trim() === customerPhone.trim());
    const clientCodeToUse = existingClient?.clientCode || (contracts.length > 0 ? Math.max(...contracts.map(c => c.clientCode || 0)) + 1 : 1);
    const contractId = 'CNT-' + (contracts.length + 1) + '-' + Date.now().toString().slice(-3);
    const startDateStr = document.getElementById('instStartDate')?.value || chosenSaleDate;
    const installmentsList = [];
    const [sy, sm, sd] = startDateStr.split('-').map(Number);
    for (let i = 0; i < math.months; i++) {
      const dueObj = new Date(sy, (sm - 1) + i, sd);
      const dueStr = `${dueObj.getFullYear()}-${String(dueObj.getMonth() + 1).padStart(2, '0')}-${String(dueObj.getDate()).padStart(2, '0')}`;
      installmentsList.push({ number: i + 1, dueDate: dueStr, amount: math.monthlyAmount, status: 'قادم', paidDate: null, paidActual: 0 });
    }
    contracts.unshift({
      clientCode: clientCodeToUse, id: contractId, invoiceDate: fullDateDisplay, rawDate: chosenSaleDate, time: dt.time,
      customerName, customerPhone,
      nationalId: document.getElementById('saleCustomerNationalId')?.value.trim() || '--',
      guarantorName: document.getElementById('saleGuarantorName')?.value.trim() || '--',
      guarantorPhone: document.getElementById('saleGuarantorPhone')?.value.trim() || '--',
      guarantorNationalId: document.getElementById('saleGuarantorNationalId')?.value.trim() || '--',
      items: [...currentSaleInvoiceCart], deviceName: deviceNamesCombined, rawDeviceName: currentSaleInvoiceCart[0].name,
      serialNumber: serialsCombined, quantity: totalQty, cashPrice: math.cashPrice, downPayment: math.downPayment,
      months: math.months, interestRate: math.interestRate, interestAmount: math.interestAmount,
      totalWithInterest: math.grandTotalContract, monthlyAmount: math.monthlyAmount, paidAmount: math.downPayment,
      remainingAmount: math.totalRemainingWithInterest, startDate: startDateStr, installments: installmentsList
    });
    setStoredContracts(contracts);
    sales.unshift({
      id: newInvoiceId, date: fullDateDisplay, rawDate: chosenSaleDate, time: dt.time,
      customerName, customerPhone, deviceName: deviceNamesCombined, rawDeviceName: currentSaleInvoiceCart[0].name,
      serialNumber: serialsCombined, type: 'تقسيط', quantity: totalQty, unitPrice: math.cashPrice / totalQty,
      totalPrice: math.grandTotalContract, paidImmediately: math.downPayment, contractId, items: [...currentSaleInvoiceCart]
    });
    setStoredSales(sales);
    logActionToActiveShift('sale', 'بيع تقسيط (مقدم)', `${customerName} (${deviceNamesCombined})`, math.downPayment);
  }
  closeModal('newSaleModal'); clearSaleModalFields();
  renderDashboard(); renderInventoryTable(); renderInstallmentsTable(); renderSalesTable(); renderCustomersDirectory(); renderAnnualReportsView();
  showToast(`تم حفظ الفاتورة (${newInvoiceId}) بنجاح`, 'success');
}

function viewSingleInvoiceDetails(saleId) {
  currentViewedSaleIdForPrint = saleId;
  const sale = getStoredSales().find(s => s.id === saleId); if (!sale) return;
  document.getElementById('vsimInvoiceId').innerText = `#${sale.id}`;
  document.getElementById('vsimClientMeta').innerText = `العميل: ${sale.customerName} | الهاتف: ${sale.customerPhone} | النوع: ${sale.type}`;
  document.getElementById('vsimGrandTotal').innerText = `${(sale.totalPrice || 0).toLocaleString()} ج.م`;
  document.getElementById('vsimItemsTbody').innerHTML = parseItemsFromRecord(sale).map(it => `<tr><td class="p-2 text-center font-bold">${it.qty}</td><td class="p-2 font-bold">${it.name}</td><td class="p-2 font-mono text-[11px]">${it.serial || sale.serialNumber || '--'}</td><td class="p-2">${(it.unitPrice || 0).toLocaleString()} ج.م</td><td class="p-2 font-bold text-emerald-600">${(it.total || (it.qty * it.unitPrice) || 0).toLocaleString()} ج.م</td></tr>`).join('');
  openModal('viewSingleInvoiceModal');
}

function openEditInvoiceModal(identifier) {
  requireOwnerAuth(() => {
    const sales = getStoredSales(); const contracts = getStoredContracts();
    const targetSale = sales.find(s => s.id === identifier || s.contractId === identifier);
    const targetContract = contracts.find(c => c.id === identifier || (targetSale && c.id === targetSale.contractId));
    if (!targetSale && !targetContract) return;
    currentEditingInvoiceId = targetSale ? targetSale.id : targetContract.id;
    document.getElementById('editInvoiceIdLabel').innerText = `#${currentEditingInvoiceId}`;
    document.getElementById('editCustomerNameInput').value = targetSale ? targetSale.customerName : targetContract.customerName;
    document.getElementById('editCustomerPhoneInput').value = targetSale ? targetSale.customerPhone : targetContract.customerPhone;
    document.getElementById('editSerialInput').value = targetSale ? targetSale.serialNumber : targetContract.serialNumber;
    document.getElementById('editDeviceRawNameInput').value = targetContract ? targetContract.rawDeviceName : (targetSale.rawDeviceName || '');
    const qty = targetSale ? (targetSale.quantity || 1) : (targetContract.quantity || 1);
    const unitPrice = targetSale?.unitPrice || ((targetContract ? targetContract.cashPrice : targetSale.totalPrice) / qty);
    document.getElementById('editQuantityInput').value = qty; document.getElementById('editUnitPriceInput').value = unitPrice;
    const instBox = document.getElementById('editInstallmentBox');
    if (targetContract) {
      instBox.classList.remove('hidden');
      document.getElementById('editDownPaymentInput').value = targetContract.downPayment || 0;
      document.getElementById('editInterestRateInput').value = targetContract.interestRate || 35;
      document.getElementById('editMonthsInput').value = targetContract.months || 10;
    } else instBox.classList.add('hidden');
    calculateEditInvoiceMath(); openModal('editSaleInvoiceModal');
  });
}

function calculateEditInvoiceMath() {
  const qty = parseInt(document.getElementById('editQuantityInput')?.value) || 1;
  const unitPrice = parseFloat(document.getElementById('editUnitPriceInput')?.value) || 0;
  const cashTotal = qty * unitPrice;
  document.getElementById('editCashTotalInput').value = cashTotal;
  if (!document.getElementById('editInstallmentBox')?.classList.contains('hidden')) {
    const downPayment = parseFloat(document.getElementById('editDownPaymentInput')?.value) || 0;
    const interestRate = parseFloat(document.getElementById('editInterestRateInput')?.value) || 0;
    const months = parseInt(document.getElementById('editMonthsInput')?.value) || 10;
    const remainingBase = Math.max(0, cashTotal - downPayment);
    const interestAmount = Math.round(remainingBase * (interestRate / 100));
    document.getElementById('editCalculatedInterest').innerText = `${interestAmount.toLocaleString()} ج`;
    document.getElementById('editCalculatedTotal').innerText = `${(downPayment + remainingBase + interestAmount).toLocaleString()} ج`;
    document.getElementById('editCalculatedMonthly').innerText = `${(months > 0 ? Math.round((remainingBase + interestAmount) / months) : 0).toLocaleString()} ج`;
  }
}

function handleSaveInvoiceEdits() {
  const sales = getStoredSales(); const contracts = getStoredContracts();
  const targetSale = sales.find(s => s.id === currentEditingInvoiceId || s.contractId === currentEditingInvoiceId);
  const targetContract = contracts.find(c => c.id === currentEditingInvoiceId || (targetSale && c.id === targetSale.contractId));
  const newCustName = document.getElementById('editCustomerNameInput').value.trim();
  const newCustPhone = document.getElementById('editCustomerPhoneInput').value.trim();
  const newQty = parseInt(document.getElementById('editQuantityInput').value) || 1;
  const newUnitPrice = parseFloat(document.getElementById('editUnitPriceInput').value) || 0;
  const newCashTotal = newQty * newUnitPrice;
  const rawDevice = document.getElementById('editDeviceRawNameInput').value.trim();
  const newSerial = document.getElementById('editSerialInput')?.value.trim() || 'SN-AUTO';

  const updatedItems = [{ name: rawDevice, rawName: rawDevice, qty: newQty, unitPrice: newUnitPrice, total: newCashTotal, serial: newSerial }];

  if (targetContract) {
    const downPayment = parseFloat(document.getElementById('editDownPaymentInput').value) || 0;
    const interestRate = parseFloat(document.getElementById('editInterestRateInput').value) || 0;
    const months = parseInt(document.getElementById('editMonthsInput').value) || 10;
    const remainingBase = Math.max(0, newCashTotal - downPayment);
    const interestAmount = Math.round(remainingBase * (interestRate / 100));
    const grandTotalContract = downPayment + remainingBase + interestAmount;
    Object.assign(targetContract, {
      customerName: newCustName, customerPhone: newCustPhone, quantity: newQty, serialNumber: newSerial,
      deviceName: `${rawDevice} (عدد ${newQty})`, rawDeviceName: rawDevice, items: updatedItems,
      cashPrice: newCashTotal, downPayment, interestRate, interestAmount, months,
      totalWithInterest: grandTotalContract, monthlyAmount: months > 0 ? Math.round((remainingBase + interestAmount) / months) : 0,
      remainingAmount: Math.max(0, grandTotalContract - targetContract.paidAmount)
    });
  }
  if (targetSale) {
    Object.assign(targetSale, {
      customerName: newCustName, customerPhone: newCustPhone, quantity: newQty, unitPrice: newUnitPrice, serialNumber: newSerial,
      deviceName: `${rawDevice} (عدد ${newQty})`, rawDeviceName: rawDevice, items: updatedItems,
      totalPrice: targetSale.type === 'كاش' ? newCashTotal : (targetContract ? targetContract.totalWithInterest : targetSale.totalPrice),
      paidImmediately: targetSale.type === 'كاش' ? newCashTotal : (targetContract ? targetContract.downPayment : targetSale.paidImmediately)
    });
  }
  setStoredContracts(contracts); setStoredSales(sales);
  closeModal('editSaleInvoiceModal'); renderDashboard(); renderInstallmentsTable(); renderSalesTable(); renderInventoryTable(); renderAnnualReportsView();
  showToast('تم حفظ التعديلات وتحديث المخزن بنجاح.', 'success');
}

// =================== المخزن ونسبة الربح / حد الفصال ===================
function renderInventoryTable() {
  const inventory = buildDynamicInventory(); const tbody = document.getElementById('inventoryTableBody'); if (!tbody) return;
  const q = (document.getElementById('inventorySearchInput')?.value || '').trim().toLowerCase();
  const filtered = q ? inventory.filter(item => String(item.name || '').toLowerCase().includes(q) || String(item.barcode || '').toLowerCase().includes(q) || String(item.supplierName || '').toLowerCase().includes(q)) : inventory;
  if (filtered.length === 0) { tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-slate-500">${inventory.length === 0 ? 'المخزن فارغ حالياً.' : 'لا توجد أصناف مطابقة للبحث.'}</td></tr>`; return; }
  const listToRender = (!q && !showAllInventoryRows) ? filtered.slice(0, 50) : filtered;
  tbody.innerHTML = listToRender.map(item => {
    const qtyBadge = item.currentQty <= 0 ? `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 font-bold text-[10px]">نفذ تماماً (0) 🛑</span>` : (item.currentQty <= 3 ? `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 font-extrabold text-[11px]">⚠️ نواقص (${item.currentQty})</span>` : `<span class="font-black text-emerald-600 text-base">${item.currentQty}</span>`);
    const safeName = String(item.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return `<tr>
      <td class="p-2.5 font-bold">${item.name}</td>
      <td class="p-2.5 font-mono text-xs">${item.barcode || '--'}</td>
      <td class="p-2.5 text-purple-600 font-semibold">${item.supplierName}</td>
      <td class="p-2.5 text-center">${qtyBadge}</td>
      <td class="p-2.5">${item.buyPrice.toLocaleString()} ج</td>
      <td class="p-2.5 font-bold text-emerald-600 space-y-1">
        <input type="number" id="cash_price_input_${item.itemId}" value="${item.cashPrice}" class="w-24 bg-slate-50 dark:bg-[#090d16] border border-slate-300 dark:border-slate-700 rounded-lg p-1 text-xs font-bold text-center">
        <div class="text-[10px] text-amber-600 dark:text-amber-400">حد الفصال: ${item.standardMinPrice.toLocaleString()} ج</div>
      </td>
      <td class="p-2.5 text-center"><button onclick="updateItemSellingPrice('${safeName}', '${item.itemId}')" class="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold">تسعير 🔒</button></td>
    </tr>`;
  }).join('');
}

function updateItemSellingPrice(itemName, itemId) {
  requireOwnerAuth(() => {
    const item = buildDynamicInventory().find(i => i.itemId === itemId);
    const currentCashVal = parseFloat(document.getElementById(`cash_price_input_${itemId}`)?.value) || (item ? item.cashPrice : 0);
    const defaultMargin = item ? item.marginPct : 20;
    const defaultMin = item ? item.standardMinPrice : currentCashVal;

    if (!window.Swal) {
      if (isNaN(currentCashVal) || currentCashVal <= 0) { alert('يرجى إدخال سعر بيع كاش صحيح.'); return; }
      const sellingPrices = getSellingPrices(); sellingPrices[itemName] = currentCashVal; setSellingPrices(sellingPrices);
      renderInventoryTable(); showToast(`تم تحديث سعر (${itemName})`, 'success');
      return;
    }

    Swal.fire({
      title: `تسعير الصنف: ${itemName}`,
      html: `
        <div class="text-right space-y-2.5 text-xs">
          <label class="block font-bold">سعر البيع الكاش المعتمد (ج.م):</label>
          <input id="swalCashPrice" type="number" class="swal2-input m-0 w-full text-xs" value="${currentCashVal}">
          <label class="block font-bold pt-1">نسبة الربح التلقائية (%):</label>
          <input id="swalMarginPct" type="number" class="swal2-input m-0 w-full text-xs" value="${defaultMargin}">
          <label class="block font-bold pt-1">السعر الاستاندر (حد أدنى للفصال - ج.م):</label>
          <input id="swalMinPrice" type="number" class="swal2-input m-0 w-full text-xs" value="${defaultMin}">
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'حفظ التسعير',
      cancelButtonText: 'إلغاء',
      confirmButtonColor: '#2563eb',
      preConfirm: () => ({
        cashPrice: parseFloat(document.getElementById('swalCashPrice').value),
        marginPct: parseFloat(document.getElementById('swalMarginPct').value),
        standardMinPrice: parseFloat(document.getElementById('swalMinPrice').value)
      })
    }).then(res => {
      if (!res.isConfirmed || !res.value) return;
      const { cashPrice, marginPct, standardMinPrice } = res.value;
      if (isNaN(cashPrice) || cashPrice <= 0) { alert('يرجى إدخال سعر بيع كاش صحيح.'); return; }

      const sellingPrices = getSellingPrices();
      sellingPrices[itemName] = cashPrice;
      setSellingPrices(sellingPrices);

      const rules = getPriceRules();
      rules[itemName] = {
        marginPct: Number.isFinite(marginPct) ? marginPct : 20,
        standardMinPrice: Number.isFinite(standardMinPrice) && standardMinPrice > 0 ? standardMinPrice : cashPrice
      };
      setPriceRules(rules);

      renderInventoryTable();
      showToast(`تم تحديث تسعير (${itemName}) بنجاح ✅`, 'success');
    });
  });
}

// =================== باقي الدوال التشغيلية ===================
function renderInstallmentsTable() {
  const contracts = getStoredContracts(); const tbody = document.getElementById('installmentsContractsTableBody'); if (!tbody) return;
  const search = (document.getElementById('searchInstallmentInput')?.value || '').trim().toLowerCase();
  tbody.innerHTML = '';
  const clientsMap = {};
  contracts.forEach((cnt, idx) => {
    const phone = (cnt.customerPhone || '').toString().trim(); if (!phone) return;
    if (!clientsMap[phone]) {
      clientsMap[phone] = { clientCode: cnt.clientCode || (idx + 1), customerName: cnt.customerName || 'عميل غير مسجل', customerPhone: phone, nationalId: cnt.nationalId || '--', guarantorName: cnt.guarantorName || '--', guarantorPhone: cnt.guarantorPhone || '--', invoices: [], totalGrand: 0, totalPaid: 0, totalRemaining: 0 };
    }
    clientsMap[phone].invoices.push(cnt);
    clientsMap[phone].totalGrand += (parseFloat(cnt.totalWithInterest) || 0);
    clientsMap[phone].totalPaid += (parseFloat(cnt.paidAmount) || 0);
    clientsMap[phone].totalRemaining += (parseFloat(cnt.remainingAmount) || 0);
  });
  const clientsList = Object.values(clientsMap).filter(cl => (cl.clientCode || '').toString().toLowerCase().includes(search) || (cl.customerName || '').toLowerCase().includes(search) || (cl.customerPhone || '').includes(search) || (cl.nationalId || '').toString().includes(search) || (cl.guarantorName || '').toLowerCase().includes(search));
  if (clientsList.length === 0) { tbody.innerHTML = '<tr><td colspan="9" class="p-6 text-center text-slate-500">لا يوجد عملاء أو أقساط مسجلة بعد.</td></tr>'; return; }
  clientsList.forEach(cl => {
    tbody.innerHTML += `<tr class="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition"><td class="p-2.5 text-center font-black text-blue-600 dark:text-cyan-400 font-mono text-sm">#${cl.clientCode}</td><td class="p-2.5 font-bold text-slate-900 dark:text-white cursor-pointer" onclick="openCustomerProfileModal('${cl.customerPhone}')">${cl.customerName}<span class="text-[10px] text-slate-400 font-normal block">بطاقة: ${cl.nationalId}</span></td><td class="p-2.5"><b>${cl.guarantorName}</b><span class="text-[10px] text-slate-400 block">${cl.guarantorPhone}</span></td><td class="p-2.5 text-center"><span class="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold">${cl.invoices.length} فواتير</span></td><td class="p-2.5 font-bold">${cl.totalGrand.toLocaleString()} ج.م</td><td class="p-2.5 font-bold text-emerald-600">${cl.totalPaid.toLocaleString()} ج.م</td><td class="p-2.5 font-bold text-rose-600">${cl.totalRemaining.toLocaleString()} ج.م</td><td class="p-2.5 text-center"><a href="tel:${cl.customerPhone}" class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-blue-600"><i class="fa-solid fa-phone text-xs"></i></a></td><td class="p-2.5 text-center"><button onclick="openCustomerProfileModal('${cl.customerPhone}')" class="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-bold">فتح الملف</button></td></tr>`;
  });
}

function openCustomerProfileModal(phone, preferredInvoiceId = null) {
  activeCustomerPhoneForProfile = phone;
  const contracts = getStoredContracts().filter(c => (c.customerPhone || '').toString().trim() === phone.trim());
  if (contracts.length === 0) return;
  const firstCnt = contracts[0];
  document.getElementById('cpModalClientCode').innerText = `كود: #${firstCnt.clientCode || 1}`;
  document.getElementById('cpModalCustomerName').innerText = firstCnt.customerName || '--';
  const ph = document.getElementById('cpModalCustomerPhoneLink'); ph.innerText = firstCnt.customerPhone || '--'; ph.href = `tel:${firstCnt.customerPhone}`;
  document.getElementById('cpModalNationalId').innerText = firstCnt.nationalId || '--';
  document.getElementById('cpModalGuarantorDetails').innerHTML = `الاسم: <b>${firstCnt.guarantorName || '--'}</b> | الهاتف: <b>${firstCnt.guarantorPhone || '--'}</b> | الرقم القومي: <b>${firstCnt.guarantorNationalId || '--'}</b>`;
  let grandTotal = 0, grandPaid = 0, grandRemaining = 0;
  contracts.forEach(c => { grandTotal += (parseFloat(c.totalWithInterest) || 0); grandPaid += (parseFloat(c.paidAmount) || 0); grandRemaining += (parseFloat(c.remainingAmount) || 0); });
  document.getElementById('cpModalGrandTotal').innerText = `${grandTotal.toLocaleString()} ج.م`;
  document.getElementById('cpModalGrandPaid').innerText = `${grandPaid.toLocaleString()} ج.م`;
  document.getElementById('cpModalGrandRemaining').innerText = `${grandRemaining.toLocaleString()} ج.م`;

  activeInvoiceIdInProfile = preferredInvoiceId || contracts[0].id;
  const tabsContainer = document.getElementById('cpModalInvoicesTabs'); tabsContainer.innerHTML = '';
  contracts.forEach((cnt, idx) => {
    const isActive = cnt.id === activeInvoiceIdInProfile;
    const parsed = parseItemsFromRecord(cnt);
    tabsContainer.innerHTML += `<button onclick="selectInvoiceTabInProfile('${cnt.id}')" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${isActive ? 'bg-blue-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800'}">فاتورة #${idx + 1} (${parsed.length} أصناف)</button>`;
  });
  renderActiveInvoiceDetailsInProfile();
  openModal('customerProfileModal');
}

function selectInvoiceTabInProfile(invoiceId) { activeInvoiceIdInProfile = invoiceId; openCustomerProfileModal(activeCustomerPhoneForProfile, invoiceId); }
function openNewSaleForThisCustomer() {
  if (!activeCustomerPhoneForProfile) return;
  const cl = getStoredContracts().find(c => (c.customerPhone || '').toString().trim() === activeCustomerPhoneForProfile.trim());
  if (!cl) return;
  closeModal('customerProfileModal'); openModal('newSaleModal');
  document.getElementById('saleCustomerName').value = cl.customerName || '';
  document.getElementById('saleCustomerPhone').value = cl.customerPhone || '';
  document.getElementById('saleCustomerNationalId').value = cl.nationalId || '';
  document.getElementById('saleGuarantorName').value = cl.guarantorName || '';
  document.getElementById('saleGuarantorPhone').value = cl.guarantorPhone || '';
  document.getElementById('saleGuarantorNationalId').value = cl.guarantorNationalId || '';
}

function renderActiveInvoiceDetailsInProfile() {
  const cnt = getStoredContracts().find(c => c.id === activeInvoiceIdInProfile);
  const container = document.getElementById('cpModalSelectedInvoiceContainer');
  if (!container || !cnt) return;
  const purchasedItems = parseItemsFromRecord(cnt);
  const itemsTableRows = purchasedItems.map(item => `<tr><td class="p-2 text-center font-black text-blue-600">${item.qty}</td><td class="p-2 font-bold">${item.name}</td><td class="p-2 font-mono text-[11px]">${item.serial || cnt.serialNumber || '--'}</td><td class="p-2">${(item.unitPrice || 0).toLocaleString()} ج</td><td class="p-2 font-bold text-emerald-600">${(item.total || (item.qty * item.unitPrice) || 0).toLocaleString()} ج</td></tr>`).join('');
  container.innerHTML = `<div class="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-3.5"><div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-950/60"><table class="w-full text-right text-xs"><thead class="bg-slate-100 dark:bg-slate-950"><tr><th class="p-2 text-center">العدد</th><th class="p-2">الصنف</th><th class="p-2">السيريال</th><th class="p-2">سعر الوحدة</th><th class="p-2">الإجمالي</th></tr></thead><tbody class="divide-y divide-slate-200 dark:divide-slate-800">${itemsTableRows}</tbody></table></div><div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 bg-white dark:bg-slate-950/40 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs"><div><span>تاريخ البيع: <b>${cnt.rawDate || cnt.invoiceDate || '--'}</b></span> | <span>أول قسط: <b>${cnt.startDate || '--'}</b></span> | <span>المتبقي: <b class="text-rose-600 font-black">${(cnt.remainingAmount || 0).toLocaleString()} ج</b></span></div><div class="flex gap-2"><button onclick="openEditInvoiceModal('${cnt.id}')" class="px-3 py-1.5 bg-amber-500/10 text-amber-600 border border-amber-500/30 rounded-xl text-xs font-bold">تعديل</button><button onclick="openChooseWhatsAppModal('${cnt.id}')" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold"><i class="fa-brands fa-whatsapp"></i> تذكير</button></div></div><div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl max-h-56 custom-scrollbar"><table class="w-full text-right text-xs"><thead class="bg-slate-100 dark:bg-slate-950 sticky top-0"><tr><th class="p-2">رقم القسط</th><th class="p-2">الاستحقاق</th><th class="p-2">المبلغ</th><th class="p-2">المسدد</th><th class="p-2 text-rose-500">المتبقي</th><th class="p-2">الحالة</th><th class="p-2 text-center">إجراء</th></tr></thead><tbody class="divide-y divide-slate-200 dark:divide-slate-800">${(cnt.installments || []).map(inst => { const paidSoFar = inst.paidActual || 0; const remaining = Math.max(0, inst.amount - paidSoFar); const isDone = inst.status === 'مدفوع بالكامل'; return `<tr><td class="p-2 font-bold">#${inst.number}</td><td class="p-2">${inst.dueDate}</td><td class="p-2 font-bold">${inst.amount.toLocaleString()} ج</td><td class="p-2 text-emerald-600 font-bold">${paidSoFar.toLocaleString()} ج</td><td class="p-2 text-rose-500 font-bold">${remaining.toLocaleString()} ج</td><td class="p-2"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">${inst.status}</span></td><td class="p-2 text-center">${!isDone ? `<button onclick="openCollectInstallmentModal('${cnt.id}', ${inst.number})" class="px-2.5 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold">تحصيل 💰</button>` : `<button onclick="printInstallmentReceiptById('${cnt.id}', ${inst.number}, ${paidSoFar})" class="px-2 py-0.5 bg-slate-200 dark:bg-slate-800 rounded text-[10px]">إيصال 🖨️</button>`}</td></tr>`; }).join('')}</tbody></table></div></div>`;
}

function openCollectInstallmentModal(contractId, installmentNumber) {
  currentCollectingContractId = contractId; currentCollectingInstallmentNum = installmentNumber;
  const cnt = getStoredContracts().find(c => c.id === contractId); if (!cnt) return;
  const inst = cnt.installments.find(i => i.number === installmentNumber); if (!inst) return;
  currentCollectingFullAmount = inst.amount;
  currentCollectingRemainingAmount = Math.max(0, inst.amount - (inst.paidActual || 0));
  document.getElementById('colModalCustomerName').innerText = cnt.customerName;
  document.getElementById('colModalInstallmentDesc').innerText = `فاتورة (${cnt.deviceName}) - القسط رقم (#${installmentNumber})`;
  document.getElementById('colModalFullAmount').innerText = `${currentCollectingFullAmount.toLocaleString()} ج.م`;
  document.getElementById('colModalRequiredAmount').innerText = `${currentCollectingRemainingAmount.toLocaleString()} ج.م`;
  document.getElementById('colModalPaidInput').value = currentCollectingRemainingAmount;
  updateCollectModalPreview(); openModal('collectInstallmentModal');
}

function updateCollectModalPreview() {
  const paidVal = parseFloat(document.getElementById('colModalPaidInput')?.value) || 0;
  const diff = currentCollectingRemainingAmount - paidVal;
  const choiceBox = document.getElementById('colModalActionChoiceBox');
  const previewText = document.getElementById('colModalPreviewText');
  if (diff > 0) {
    choiceBox?.classList.remove('hidden');
    if (previewText) previewText.innerHTML = `سيتم سداد <b>${paidVal.toLocaleString()} ج.م</b> ويبقى عجز <b>${diff.toLocaleString()} ج.م</b>.`;
  } else {
    choiceBox?.classList.add('hidden');
    if (previewText) previewText.innerHTML = `سيتم إغلاق القسط كـ <b>مدفوع بالكامل ✔</b>.`;
  }
}

function confirmCollectInstallment() {
  const paidVal = parseFloat(document.getElementById('colModalPaidInput')?.value);
  if (isNaN(paidVal) || paidVal <= 0) { alert('يرجى كتابة المبلغ المسدد بصورة صحيحة.'); return; }
  const contracts = getStoredContracts();
  const cnt = contracts.find(c => c.id === currentCollectingContractId); if (!cnt) return;
  const instIndex = cnt.installments.findIndex(i => i.number === currentCollectingInstallmentNum); if (instIndex === -1) return;
  const inst = cnt.installments[instIndex];
  const dt = getFormattedDateTimeNow();
  const diff = currentCollectingRemainingAmount - paidVal;
  inst.paidActual = (inst.paidActual || 0) + paidVal;
  if (diff === 0) { inst.status = 'مدفوع بالكامل'; inst.paidDate = dt.date; }
  else if (diff > 0) {
    const actionType = document.querySelector('input[name="partialActionType"]:checked')?.value || 'keep_open';
    if (actionType === 'keep_open') { inst.status = 'مدفوع جزئياً'; inst.paidDate = dt.date; }
    else { inst.status = 'مدفوع بالكامل'; inst.paidDate = dt.date; if (cnt.installments[instIndex + 1]) cnt.installments[instIndex + 1].amount += diff; }
  } else { inst.status = 'مدفوع بالكامل'; inst.paidDate = dt.date; if (cnt.installments[instIndex + 1]) cnt.installments[instIndex + 1].amount = Math.max(0, cnt.installments[instIndex + 1].amount - Math.abs(diff)); }
  cnt.paidAmount = (cnt.paidAmount || 0) + paidVal;
  cnt.remainingAmount = Math.max(0, cnt.totalWithInterest - cnt.paidAmount);
  setStoredContracts(contracts);
  logActionToActiveShift('installment', 'تحصيل قسط', `${cnt.customerName} (قسط #${currentCollectingInstallmentNum})`, paidVal);
  closeModal('collectInstallmentModal'); renderDashboard(); renderInstallmentsTable();
  if (activeCustomerPhoneForProfile) renderActiveInvoiceDetailsInProfile();
  showToast(`تم تحصيل ${paidVal.toLocaleString()} ج.م بنجاح`, 'success');
}

function printInstallmentReceiptById(contractId, instNum, paidAmount) {
  const cnt = getStoredContracts().find(c => c.id === contractId);
  if (cnt) printInstallmentReceipt(cnt, instNum, paidAmount, cnt.remainingAmount);
}

function printInstallmentReceipt(contract, instNum, paidAmount, remainingOnContract) {
  const dt = getFormattedDateTimeNow();
  windowPrintReceiptHTML(`<div style="text-align:center;font-size:13px;direction:rtl;"><h2>معرض أولاد العبد</h2><p>إيصال استلام قسط #${instNum}</p><hr><p>العميل: ${contract.customerName}</p><p>التاريخ: ${dt.full}</p><p>المستلم: <b>${paidAmount.toLocaleString()} ج.م</b></p><p>المتبقي: <b>${remainingOnContract.toLocaleString()} ج.م</b></p></div>`);
}

function renderSuppliersTable() {
  const suppliers = getDetailedSuppliers(); const listContainer = document.getElementById('suppliersMasterList'); if (!listContainer) return;
  listContainer.innerHTML = ''; document.getElementById('suppliersCountBadge').innerText = `${suppliers.length} مورد`;
  if (suppliers.length === 0) { listContainer.innerHTML = '<p class="text-xs text-slate-500 text-center py-4">لا يوجد موردين بعد.</p>'; document.getElementById('supplierDetailContainer').innerHTML = ''; return; }
  if (!selectedSupplierId || !suppliers.find(s => s.id === selectedSupplierId)) selectedSupplierId = suppliers[0].id;
  suppliers.forEach(sup => {
    let totalBill = 0, totalPaid = 0; (sup.items || []).forEach(it => { totalBill += (parseFloat(it.total) || 0); totalPaid += (parseFloat(it.paid) || 0); });
    const remaining = Math.max(0, totalBill - totalPaid);
    listContainer.innerHTML += `<div onclick="selectSupplierProfile('${sup.id}')" class="p-3 rounded-2xl cursor-pointer border transition ${sup.id === selectedSupplierId ? 'bg-purple-100 dark:bg-purple-950/40 border-purple-500' : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800'}"><div class="flex justify-between items-start"><h4 class="font-bold text-xs truncate">${sup.name}</h4><span class="text-[9px] px-1.5 py-0.5 rounded font-bold ${remaining > 0 ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}">${remaining > 0 ? remaining.toLocaleString() + ' ج' : 'خالص ✔'}</span></div><p class="text-[10px] text-slate-400 mt-1">${sup.phone}</p></div>`;
  });
  renderSelectedSupplierDetails();
}
function selectSupplierProfile(supId) { selectedSupplierId = supId; renderSuppliersTable(); }
function renderSelectedSupplierDetails() {
  const sup = getDetailedSuppliers().find(s => s.id === selectedSupplierId); const container = document.getElementById('supplierDetailContainer'); if (!container || !sup) return;
  let grandTotal = 0, grandPaid = 0;
  const rowsHtml = (sup.items || []).map(it => { grandTotal += (parseFloat(it.total) || 0); grandPaid += (parseFloat(it.paid) || 0); return `<tr><td class="p-2.5 font-mono text-xs">${it.date || '--'}</td><td class="p-2.5 font-bold">${it.name}</td><td class="p-2.5 text-center font-bold">${it.qty}</td><td class="p-2.5">${(parseFloat(it.unitPrice) || 0).toLocaleString()} ج</td><td class="p-2.5 font-bold">${(parseFloat(it.total) || 0).toLocaleString()} ج</td><td class="p-2.5 text-emerald-600 font-bold">${(parseFloat(it.paid) || 0).toLocaleString()} ج</td><td class="p-2.5 text-rose-500 font-bold">${Math.max(0, (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0)).toLocaleString()} ج</td><td class="p-2.5 text-center"><button onclick="deleteSupplierItem('${sup.id}', '${it.id}')" class="text-rose-500"><i class="fa-solid fa-trash-can"></i></button></td></tr>`; }).join('');
  container.innerHTML = `<div class="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-wrap justify-between items-center gap-2"><div><h3 class="text-base font-black">${sup.name}</h3><p class="text-xs text-slate-500">هاتف: ${sup.phone} | متبقي له: <b class="text-rose-500">${Math.max(0, grandTotal - grandPaid).toLocaleString()} ج</b></p></div><div class="flex gap-2"><button onclick="openAddShipmentModal('${sup.id}')" class="px-3 py-1.5 bg-purple-600 text-white rounded-xl text-xs font-bold">تنزيل توريد</button><button onclick="paySupplierPrompt('${sup.id}')" class="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold">سداد دفعة</button></div></div><div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl"><table class="w-full text-right text-xs"><thead class="bg-slate-100 dark:bg-slate-900"><tr><th class="p-2.5">التاريخ</th><th class="p-2.5">الصنف</th><th class="p-2.5 text-center">العدد</th><th class="p-2.5">سعر الشراء</th><th class="p-2.5">الإجمالي</th><th class="p-2.5">المدفوع</th><th class="p-2.5">المتبقي</th><th class="p-2.5 text-center">حذف</th></tr></thead><tbody class="divide-y divide-slate-200 dark:divide-slate-800">${rowsHtml || '<tr><td colspan="8" class="p-6 text-center text-slate-400">لا توجد أصناف موردة بعد.</td></tr>'}</tbody></table></div>`;
}
function handleCreateSupplierProfile() {
  const name = document.getElementById('newSupNameInput').value.trim(); const phone = document.getElementById('newSupPhoneInput').value.trim(); const address = document.getElementById('newSupAddressInput').value.trim();
  if (!name || !phone) { alert('يرجى كتابة الاسم ورقم الهاتف.'); return; }
  const suppliers = getDetailedSuppliers(); const newSup = { id: 'SUP-' + (suppliers.length + 1), name, phone, address, items: [] };
  suppliers.push(newSup); setDetailedSuppliers(suppliers); selectedSupplierId = newSup.id;
  closeModal('addNewSupplierProfileModal'); renderSuppliersTable(); alert(`تمت إضافة المورد (${name}) بنجاح.`);
}
function openAddShipmentModal(supId) { selectedSupplierId = supId; document.getElementById('shipmentSupplierName').innerText = getDetailedSuppliers().find(s => s.id === supId)?.name || '--'; currentSupplierShipmentCart = []; renderSupplierCartTbody(); document.getElementById('supplierCartDateInput').value = getFormattedDateTimeNow().date; document.getElementById('supplierCartPaidInput').value = '0'; openModal('addSupplierShipmentModal'); }
function addItemToSupplierCart() {
  const name = document.getElementById('shipItemNameInput').value.trim(); const barcode = document.getElementById('shipItemBarcodeInput').value.trim(); const qty = parseInt(document.getElementById('shipItemQtyInput').value) || 1; const unitPrice = parseFloat(document.getElementById('shipItemPriceInput').value) || 0;
  if (!name || unitPrice <= 0 || qty <= 0) { alert('يرجى إدخال اسم الصنف والكمية وسعر الشراء.'); return; }
  currentSupplierShipmentCart.push({ id: 'ITM-' + Date.now() + '-' + Math.floor(Math.random() * 1000), name, barcode: barcode || ('BAR-' + Date.now().toString().slice(-6)), qty, unitPrice, total: qty * unitPrice });
  document.getElementById('shipItemNameInput').value = ''; document.getElementById('shipItemBarcodeInput').value = ''; document.getElementById('shipItemQtyInput').value = '1'; document.getElementById('shipItemPriceInput').value = '';
  renderSupplierCartTbody();
}
function renderSupplierCartTbody() {
  const tbody = document.getElementById('supplierCartTbody'); if (!tbody) return; tbody.innerHTML = ''; let grandTotal = 0;
  currentSupplierShipmentCart.forEach((item, idx) => { grandTotal += item.total; tbody.innerHTML += `<tr><td class="p-2 font-bold">${item.name}</td><td class="p-2 font-mono text-xs">${item.barcode}</td><td class="p-2 text-center font-bold">${item.qty}</td><td class="p-2">${item.unitPrice.toLocaleString()} ج</td><td class="p-2 font-bold">${item.total.toLocaleString()} ج</td><td class="p-2 text-center"><button onclick="removeSupplierCartItem(${idx})" class="text-rose-500"><i class="fa-solid fa-xmark"></i></button></td></tr>`; });
  if (currentSupplierShipmentCart.length === 0) tbody.innerHTML = '<tr><td colspan="6" class="p-3 text-center text-slate-400">الفاتورة فارغة.</td></tr>';
  document.getElementById('supplierCartGrandTotal').innerText = `${grandTotal.toLocaleString()} ج.م`;
}
function removeSupplierCartItem(idx) { currentSupplierShipmentCart.splice(idx, 1); renderSupplierCartTbody(); }
function handleSaveMultiItemSupplierInvoice() {
  if (currentSupplierShipmentCart.length === 0) { alert('يرجى إضافة صنف واحد على الأقل.'); return; }
  const suppliers = getDetailedSuppliers(); const sup = suppliers.find(s => s.id === selectedSupplierId); if (!sup) return;
  const date = document.getElementById('supplierCartDateInput').value || getFormattedDateTimeNow().date;
  const paidNow = parseFloat(document.getElementById('supplierCartPaidInput').value) || 0;
  let paidToDistribute = paidNow;
  const itemsSummary = currentSupplierShipmentCart.map(i => `${i.name} (${i.qty})`).join(' + ');
  currentSupplierShipmentCart.forEach(it => {
    const itemPaid = paidToDistribute > 0 ? Math.min(it.total, paidToDistribute) : 0;
    paidToDistribute -= itemPaid;
    sup.items = sup.items || [];
    sup.items.push({ id: it.id, date, name: it.name, barcode: it.barcode, qty: it.qty, unitPrice: it.unitPrice, total: it.total, paid: itemPaid, remaining: it.total - itemPaid });
  });
  setDetailedSuppliers(suppliers);
  logActionToActiveShift('supplier', 'توريد مخزن', `من المورد: ${sup.name} [${itemsSummary}]`, paidNow);
  closeModal('addSupplierShipmentModal'); currentSupplierShipmentCart = [];
  renderSuppliersTable(); renderInventoryTable(); renderDashboard();
  alert('تم اعتماد فاتورة التوريد وإدخال البضاعة للمخزن بنجاح.');
}
function deleteSupplierItem(supId, itemId) {
  requireOwnerAuth(() => {
    const suppliers = getDetailedSuppliers(); const sup = suppliers.find(s => s.id === supId);
    if (sup) { sup.items = sup.items.filter(it => it.id !== itemId); setDetailedSuppliers(suppliers); renderSuppliersTable(); renderInventoryTable(); renderDashboard(); showToast('تم حذف الصنف بنجاح', 'success'); }
  });
}
function paySupplierPrompt(supId) {
  const suppliers = getDetailedSuppliers(); const sup = suppliers.find(s => s.id === supId); if (!sup) return;
  const amt = prompt(`أدخل المبلغ المسدد للمورد (${sup.name}):`);
  if (amt && !isNaN(amt) && parseFloat(amt) > 0) {
    let toPay = parseFloat(amt); const originalAmt = toPay;
    for (let it of (sup.items || [])) {
      if (toPay <= 0) break;
      const rem = (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0);
      if (rem > 0) { const p = Math.min(rem, toPay); it.paid = (parseFloat(it.paid) || 0) + p; it.remaining = Math.max(0, (parseFloat(it.total) || 0) - it.paid); toPay -= p; }
    }
    setDetailedSuppliers(suppliers); logActionToActiveShift('supplier', 'سداد لمورد', `دفعة للمورد: ${sup.name}`, originalAmt);
    renderSuppliersTable(); renderDashboard(); alert('تم تسجيل السداد للمورد بنجاح.');
  }
}

function exportInventoryToExcel() {
  const ws = XLSX.utils.json_to_sheet(buildDynamicInventory().map(i => ({ "اسم الجهاز": i.name, "الباركود": i.barcode, "المورد": i.supplierName, "الكمية الحالية": i.currentQty, "سعر الشراء (ج.م)": i.buyPrice, "سعر الكاش (ج.م)": i.cashPrice, "حد الفصال (ج.م)": i.standardMinPrice, "إجمالي قيمة المخزون": i.currentQty * i.buyPrice })));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "جرد المخزن");
  XLSX.writeFile(wb, `جرد_مخزن_أولاد_العبد_${getFormattedDateTimeNow().date}.xlsx`);
}

function renderExpensesTable() {
  const expenses = getStoredExpenses(); const tbody = document.getElementById('expensesTableBody'); if (!tbody) return;
  tbody.innerHTML = expenses.length ? expenses.map(exp => `<tr><td class="p-2.5 font-mono text-xs">${exp.date}</td><td class="p-2.5 font-bold">${exp.title}</td><td class="p-2.5">${exp.category}</td><td class="p-2.5 text-rose-600 font-black">${(parseFloat(exp.amount) || 0).toLocaleString()} ج.م</td><td class="p-2.5 text-slate-400">${exp.notes || '--'}</td><td class="p-2.5 text-center"><button onclick="deleteExpense('${exp.id}')" class="text-rose-500"><i class="fa-solid fa-trash-can"></i></button></td></tr>`).join('') : '<tr><td colspan="6" class="p-6 text-center text-slate-500">لا توجد مصاريف مسجلة.</td></tr>';
}
function handleSaveExpense() {
  const title = document.getElementById('expenseTitleInput').value.trim(); const amount = parseFloat(document.getElementById('expenseAmountInput').value); const category = document.getElementById('expenseCategorySelect').value; const dt = getFormattedDateTimeNow(); const dateInput = document.getElementById('expenseDateInput').value; const notes = document.getElementById('expenseNotesInput').value.trim();
  if (!title || isNaN(amount) || amount <= 0) { alert('يرجى كتابة بند المصروف والمبلغ بشكل صحيح.'); return; }
  const expenses = getStoredExpenses();
  expenses.unshift({ id: 'EXP-' + Date.now(), title, amount, category, date: dateInput ? `${dateInput} (${dt.time})` : dt.full, notes });
  setStoredExpenses(expenses); logActionToActiveShift('expense', 'مصروف / نولون', `${title} (${category})`, amount);
  closeModal('addExpenseModal'); document.getElementById('expenseTitleInput').value = ''; document.getElementById('expenseAmountInput').value = ''; document.getElementById('expenseNotesInput').value = '';
  renderExpensesTable(); renderDashboard(); showToast(`تم تسجيل وخصم المصروف (${amount.toLocaleString()} ج.م) بنجاح`, 'success');
}
function deleteExpense(id) {
  requireOwnerAuth(() => {
    setStoredExpenses(getStoredExpenses().filter(e => e.id !== id));
    renderExpensesTable(); renderDashboard(); showToast('تم حذف المصروف بنجاح', 'success');
  });
}

function getAllUniqueCustomers() {
  const map = {}; let seq = 1;
  getStoredSales().forEach(s => { const ph = (s.customerPhone || '').toString().trim(); if (!ph) return; if (!map[ph]) map[ph] = { code: seq++, name: s.customerName || 'عميل', phone: ph, types: new Set(), totalSpent: 0 }; map[ph].types.add(s.type || 'كاش'); map[ph].totalSpent += (parseFloat(s.totalPrice) || 0); });
  getStoredContracts().forEach(c => { const ph = (c.customerPhone || '').toString().trim(); if (!ph) return; if (!map[ph]) map[ph] = { code: c.clientCode || seq++, name: c.customerName || 'عميل', phone: ph, types: new Set(), totalSpent: 0 }; map[ph].types.add('تقسيط'); });
  return Object.values(map);
}
function renderCustomersDirectory() {
  const tbody = document.getElementById('customersDirectoryTableBody'); if (!tbody) return;
  const q = (document.getElementById('customersSearchInput')?.value || '').trim().toLowerCase();
  const list = getAllUniqueCustomers().filter(c => c.name.toLowerCase().includes(q) || c.phone.includes(q));
  tbody.innerHTML = list.length ? list.map(c => `<tr><td class="p-2.5 text-center"><input type="checkbox" ${selectedBulkCustomersSet.has(c.phone) ? 'checked' : ''} onchange="toggleCustomerBulkSelection('${c.phone}', this.checked)" class="w-4 h-4 accent-emerald-600 rounded cursor-pointer"></td><td class="p-2.5 font-mono font-bold text-blue-600">#${c.code}</td><td class="p-2.5 font-bold">${c.name}</td><td class="p-2.5 font-mono" dir="ltr">${c.phone}</td><td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">${Array.from(c.types).join(' + ')}</span></td><td class="p-2.5 font-bold text-emerald-600">${c.totalSpent.toLocaleString()} ج.م</td><td class="p-2.5 text-center"><button onclick="sendSinglePromoWhatsApp('${c.phone}', '${c.name.replace(/'/g, "\\'")}')" class="px-2.5 py-1 bg-emerald-600 text-white rounded-xl text-xs font-bold"><i class="fa-brands fa-whatsapp"></i> إرسال</button></td></tr>`).join('') : '<tr><td colspan="7" class="p-6 text-center text-slate-500">لا يوجد عملاء مسجلون.</td></tr>';
  updateBulkSelectionBadge();
}
function toggleCustomerBulkSelection(phone, checked) { if (checked) selectedBulkCustomersSet.add(phone); else selectedBulkCustomersSet.delete(phone); updateBulkSelectionBadge(); }
function selectAllVisibleCustomers(checked) {
  const q = (document.getElementById('customersSearchInput')?.value || '').trim().toLowerCase();
  getAllUniqueCustomers().filter(c => c.name.toLowerCase().includes(q) || c.phone.includes(q)).forEach(c => { if (checked) selectedBulkCustomersSet.add(c.phone); else selectedBulkCustomersSet.delete(c.phone); });
  renderCustomersDirectory();
}
function updateBulkSelectionBadge() { const badge = document.getElementById('selectedCustomersCountBadge'); if (badge) badge.innerText = selectedBulkCustomersSet.size; }
function getPromoMessageTemplate() { return localStorage.getItem(STORAGE_KEY_PROMO_TEMPLATE) || `أهلاً بك يا فندم في *معرض أولاد العبد للأجهزة الكهربائية* 🌟\n\nيسعدنا إبلاغك بأحدث عروضنا وأقوى أنظمة الكاش والتقسيط المريحة على جميع الأجهزة المنزلية والكهربائية.\n\nللحجز أو الاستفسار تواصل معنا الآن 📲`; }
function openBroadcastPromoModal() { document.getElementById('promoCustomMessageInput').value = getPromoMessageTemplate(); openModal('broadcastPromoModal'); }
function saveAndApplyPromoMessage() { localStorage.setItem(STORAGE_KEY_PROMO_TEMPLATE, document.getElementById('promoCustomMessageInput').value.trim() || getPromoMessageTemplate()); closeModal('broadcastPromoModal'); showToast('تم حفظ نص العرض الترويجي بنجاح', 'success'); }
function buildWhatsAppUrl(phone, text) { let clean = (phone || '').toString().replace(/\D/g, ''); if (clean.startsWith('01') && clean.length === 11) clean = '2' + clean; return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`; }
function sendSinglePromoWhatsApp(phone, name) { window.open(buildWhatsAppUrl(phone, `أهلاً ${name} 🌸\n\n${getPromoMessageTemplate()}`), '_blank'); }
function startBulkWhatsAppCampaign() {
  const all = getAllUniqueCustomers(); bulkWhatsAppQueueList = all.filter(c => selectedBulkCustomersSet.has(c.phone));
  if (bulkWhatsAppQueueList.length === 0) { alert('يرجى تحديد عميل واحد على الأقل من القائمة.'); return; }
  bulkWhatsAppCurrentIndex = 0; updateBulkQueueModalUI(); openModal('bulkWhatsAppQueueModal');
}
function updateBulkQueueModalUI() {
  if (bulkWhatsAppCurrentIndex >= bulkWhatsAppQueueList.length) { closeModal('bulkWhatsAppQueueModal'); showToast('تم إتمام الحملة الترويجية بنجاح 🎉', 'success'); return; }
  const cur = bulkWhatsAppQueueList[bulkWhatsAppCurrentIndex]; const total = bulkWhatsAppQueueList.length;
  document.getElementById('bulkWaProgressText').innerText = `${bulkWhatsAppCurrentIndex + 1} من ${total}`;
  document.getElementById('bulkWaProgressBar').style.width = `${Math.round(((bulkWhatsAppCurrentIndex + 1) / total) * 100)}%`;
  document.getElementById('bulkWaCurrentName').innerText = cur.name; document.getElementById('bulkWaCurrentPhone').innerText = cur.phone;
  document.getElementById('bulkWaPreviewMsg').innerText = `أهلاً ${cur.name} 🌸\n\n${getPromoMessageTemplate()}`;
}
function sendCurrentAndAdvanceBulkQueue() { const cur = bulkWhatsAppQueueList[bulkWhatsAppCurrentIndex]; window.open(buildWhatsAppUrl(cur.phone, `أهلاً ${cur.name} 🌸\n\n${getPromoMessageTemplate()}`), '_blank'); bulkWhatsAppCurrentIndex++; updateBulkQueueModalUI(); }
function skipCurrentInBulkQueue() { bulkWhatsAppCurrentIndex++; updateBulkQueueModalUI(); }

function openChooseWhatsAppModal(contractId) { currentContractForWhatsApp = getStoredContracts().find(c => c.id === contractId); if (!currentContractForWhatsApp) return; document.getElementById('waModalCustomerName').innerText = currentContractForWhatsApp.customerName; openModal('chooseWhatsAppTemplateModal'); }
function executeSendWhatsAppTemplate(templateType) {
  const cnt = currentContractForWhatsApp; if (!cnt) return;
  const inst = (cnt.installments || []).find(i => i.status !== 'مدفوع بالكامل');
  const amt = inst ? (inst.amount - (inst.paidActual || 0)) : cnt.monthlyAmount;
  const due = inst ? inst.dueDate : 'القادم';
  const msg = templateType === 'friendly' ? `أهلاً ${cnt.customerName} 🌸\nتذكير ودي بقسط (${cnt.deviceName}) بقيمة *${amt.toLocaleString()} ج.م* المستحق في *${due}*.\nمعرض أولاد العبد.` : (templateType === 'formal' ? `إشعار رسمي للعميل: *${cnt.customerName}*\nيرجى سداد القسط المستحق وقدره *${amt.toLocaleString()} ج.م* بتاريخ *${due}*.\nمعرض أولاد العبد.` : `إنذار نهائي للعميل: *${cnt.customerName}* والضامن: *${cnt.guarantorName}*\nالمبلغ المستحق *${amt.toLocaleString()} ج.م* المتبقي *${(cnt.remainingAmount||0).toLocaleString()} ج.م*.\nمعرض أولاد العبد.`);
  closeModal('chooseWhatsAppTemplateModal'); window.open(buildWhatsAppUrl(cnt.customerPhone, msg), '_blank');
}

function openDailyShiftModal() {
  let activeShift = getActiveShift(); if (!activeShift || activeShift.status !== 'open') activeShift = createFreshShiftObject();
  const salesCash = activeShift.directSalesCash || 0; const instCash = activeShift.installmentsCash || 0; const expenses = activeShift.expensesDeducted || 0; const netDrawer = salesCash + instCash - expenses;
  document.getElementById('shiftTodaySalesCash').innerText = `${salesCash.toLocaleString()} ج`;
  document.getElementById('shiftTodayInstCash').innerText = `${instCash.toLocaleString()} ج`;
  document.getElementById('shiftTodayExpenses').innerText = `${expenses.toLocaleString()} ج`;
  document.getElementById('shiftNetDrawerCash').innerText = `${netDrawer.toLocaleString()} ج.م`;
  const logs = activeShift.logs || []; document.getElementById('activeShiftLogsCount').innerText = logs.length;
  document.getElementById('activeShiftLogsPreview').innerHTML = logs.length ? logs.slice().reverse().map(l => `<div class="flex justify-between items-center text-[11px] bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800"><div><span class="font-bold text-cyan-600">[${l.time}]</span> <b class="mr-1">${l.type}</b>: ${l.desc}</div><b class="${l.type.includes('مصروف') ? 'text-rose-500' : 'text-emerald-600'}">${(l.amount || 0).toLocaleString()} ج</b></div>`).join('') : `<p class="text-center text-slate-400 py-3 text-xs">لا توجد حركات مسجلة في الوردية الحالية.</p>`;
  openModal('dailyShiftModal');
}
function closeDailyShiftAndArchive() {
  const activeShift = getActiveShift(); if (!activeShift || !(activeShift.logs || []).length) { localStorage.removeItem(STORAGE_KEY_ACTIVE_SHIFT); updateShiftButtonUI(); closeModal('dailyShiftModal'); showToast('تم إغلاق الوردية الفارغة.', 'success'); return; }
  const dt = getFormattedDateTimeNow(); const archive = getStoredShiftsArchive();
  archive.unshift({ ...activeShift, status: 'closed', closedAt: dt.full, netDrawer: (activeShift.directSalesCash || 0) + (activeShift.installmentsCash || 0) - (activeShift.expensesDeducted || 0) });
  setStoredShiftsArchive(archive); localStorage.removeItem(STORAGE_KEY_ACTIVE_SHIFT); updateShiftButtonUI();
  closeModal('dailyShiftModal'); renderShiftsArchive(); showToast(`تم إغلاق وحفظ الوردية (${activeShift.id}) بالأرشيف ✅`, 'success');
}
function renderShiftsArchive() {
  const archive = getStoredShiftsArchive(); const tbody = document.getElementById('shiftsArchiveTableBody'); if (!tbody) return;
  let totalNet = 0, totalExp = 0;
  archive.forEach(s => { totalNet += (s.netDrawer || 0); totalExp += (s.expensesDeducted || 0); });
  document.getElementById('archiveTotalNetCash').innerText = `${totalNet.toLocaleString()} ج.م`;
  document.getElementById('archiveTotalShiftsCount').innerText = `${archive.length} وردية`;
  document.getElementById('archiveTotalExpensesDeducted').innerText = `${totalExp.toLocaleString()} ج.م`;
  tbody.innerHTML = archive.length ? archive.map(s => `<tr><td class="p-2.5 font-mono font-bold text-blue-600">${s.id}</td><td class="p-2.5 text-xs">فتح: ${s.openedAt}<br>قفل: ${s.closedAt || '--'}</td><td class="p-2.5 font-bold text-emerald-600">${(s.directSalesCash || 0).toLocaleString()} ج</td><td class="p-2.5 font-bold text-emerald-600">${(s.installmentsCash || 0).toLocaleString()} ج</td><td class="p-2.5 font-bold text-rose-500">${(s.expensesDeducted || 0).toLocaleString()} ج</td><td class="p-2.5 font-black text-blue-700">${(s.netDrawer || 0).toLocaleString()} ج</td><td class="p-2.5 text-center space-x-1 space-x-reverse"><button onclick="viewShiftLogsModal('${s.id}')" class="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-[10px] font-bold">الحركات (${(s.logs || []).length})</button><button onclick="deleteArchivedShift('${s.id}')" class="px-2 py-1 bg-rose-100 text-rose-600 rounded-lg text-[10px] font-bold"><i class="fa-solid fa-trash-can"></i></button></td></tr>`).join('') : '<tr><td colspan="7" class="p-6 text-center text-slate-500">لا توجد ورديات مقفلة في الأرشيف بعد.</td></tr>';
}
function viewShiftLogsModal(shiftId) {
  const shift = getStoredShiftsArchive().find(s => s.id === shiftId); if (!shift) return;
  document.getElementById('vslShiftIdLabel').innerText = shift.id;
  document.getElementById('vslShiftMetaLabel').innerText = `من: ${shift.openedAt} — إلى: ${shift.closedAt || '--'}`;
  document.getElementById('vslShiftLogsTbody').innerHTML = (shift.logs || []).length ? shift.logs.map(l => `<tr><td class="p-2 font-mono text-[11px]">${l.time}</td><td class="p-2 font-bold">${l.type}</td><td class="p-2">${l.desc}</td><td class="p-2 font-bold">${(l.amount || 0).toLocaleString()} ج</td></tr>`).join('') : '<tr><td colspan="4" class="p-4 text-center text-slate-400">لا توجد حركات مسجلة.</td></tr>';
  openModal('viewShiftLogsModal');
}
function deleteArchivedShift(shiftId) {
  requireOwnerAuth(() => {
    setStoredShiftsArchive(getStoredShiftsArchive().filter(s => s.id !== shiftId));
    renderShiftsArchive(); showToast('تم حذف الوردية من الأرشيف', 'success');
  });
}
function exportShiftsArchiveToExcel() {
  const archive = getStoredShiftsArchive(); if (!archive.length) { alert('لا توجد ورديات مقفلة لتصديرها.'); return; }
  const ws = XLSX.utils.json_to_sheet(archive.map(s => ({ "رقم الوردية": s.id, "فتح الوردية": s.openedAt, "قفل الوردية": s.closedAt || '', "كاش البيع المباشر": s.directSalesCash || 0, "تحصيل الأقساط": s.installmentsCash || 0, "المصاريف": s.expensesDeducted || 0, "الصافي الفعلي": s.netDrawer || 0 })));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "أرشيف_الورديات");
  XLSX.writeFile(wb, `أرشيف_ورديات_أولاد_العبد_${getFormattedDateTimeNow().date}.xlsx`);
}
function printDailyShiftReport() {
  const activeShift = getActiveShift() || createFreshShiftObject();
  const salesCash = activeShift.directSalesCash || 0; const instCash = activeShift.installmentsCash || 0; const expenses = activeShift.expensesDeducted || 0;
  windowPrintReceiptHTML(`<div style="text-align:center;font-size:13px;direction:rtl;"><h2>معرض أولاد العبد</h2><p>تقرير جرد وردية (${activeShift.id})</p><p>${getFormattedDateTimeNow().full}</p><hr><p>كاش البيع المباشر: <b>${salesCash.toLocaleString()} ج.م</b></p><p>أقساط محصلة: <b>${instCash.toLocaleString()} ج.م</b></p><p>مصاريف: <b>${expenses.toLocaleString()} ج.م</b></p><hr><p>الصافي الفعلي بالدرج: <b>${(salesCash + instCash - expenses).toLocaleString()} ج.م</b></p></div>`);
}
function printCurrentViewedSaleInvoice() {
  const sale = getStoredSales().find(s => s.id === currentViewedSaleIdForPrint); if (!sale) return;
  const rows = parseItemsFromRecord(sale).map(it => `<tr><td>${it.qty}</td><td>${it.name}</td><td>${(it.unitPrice || 0).toLocaleString()}</td><td>${(it.total || 0).toLocaleString()}</td></tr>`).join('');
  windowPrintReceiptHTML(`<div style="text-align:center;font-size:12px;direction:rtl;"><h2>معرض أولاد العبد</h2><p>فاتورة #${sale.id} (${sale.type})</p><p>العميل: ${sale.customerName} | ${sale.customerPhone}</p><p>${sale.date}</p><hr><table style="width:100%;font-size:11px;text-align:right;"><thead><tr><th>العدد</th><th>الصنف</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${rows}</tbody></table><hr><p>الإجمالي: <b>${(sale.totalPrice || 0).toLocaleString()} ج.م</b></p></div>`);
}
function windowPrintReceiptHTML(htmlContent) { const area = document.getElementById('printableReceiptArea'); area.innerHTML = htmlContent; area.classList.remove('hidden'); window.print(); area.classList.add('hidden'); }

function openBarcodeScanner(targetInputId) {
  currentTargetInputIdForScanner = targetInputId; openModal('barcodeScannerModal');
  if (!window.Html5Qrcode) { document.getElementById('scannerInstructionText').innerText = 'مكتبة الكاميرا غير محملة.'; return; }
  if (html5QrCodeScannerInstance) closeBarcodeScanner();
  html5QrCodeScannerInstance = new Html5Qrcode("barcode-scanner-box");
  html5QrCodeScannerInstance.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 220, height: 120 } }, (decodedText) => {
    const code = decodedText.trim(); closeBarcodeScanner();
    if (currentTargetInputIdForScanner === 'home_inquiry') handleHomeBarcodeInquiry(code);
    else { const inp = document.getElementById(currentTargetInputIdForScanner); if (inp) inp.value = code; }
  }).catch(() => { document.getElementById('scannerInstructionText').innerText = 'تعذر الوصول للكاميرا.'; });
}
function closeBarcodeScanner() {
  if (html5QrCodeScannerInstance) { html5QrCodeScannerInstance.stop().then(() => { html5QrCodeScannerInstance.clear(); html5QrCodeScannerInstance = null; }).catch(() => {}); }
  closeModal('barcodeScannerModal');
}
function handleHomeBarcodeInquiry(code) {
  const found = buildDynamicInventory().find(i => i.barcode === code || i.itemId === code);
  lastInquiredDeviceObject = found || null;
  document.getElementById('deviceInquiryResultContent').innerHTML = found ? `<div class="space-y-2 text-xs"><p>الصنف: <b>${found.name}</b></p><p>الرصيد: <b>${found.currentQty}</b></p><p>سعر الكاش: <b>${found.cashPrice.toLocaleString()} ج.م</b></p><p>حد الفصال: <b>${found.standardMinPrice.toLocaleString()} ج.م</b></p></div>` : `<p class="text-xs text-rose-500 text-center py-4">لم يتم العثور على صنف بالباركود (${code}).</p>`;
  openModal('deviceInquiryModal');
}
function proceedToSellInquiredDevice() {
  closeModal('deviceInquiryModal'); openModal('newSaleModal');
  if (lastInquiredDeviceObject) applyDeviceFromStock(lastInquiredDeviceObject.itemId);
}
 = 'elabd_clean_suppliers_v6';
const STORAGE_KEY_SELLING_PRICES = 'elabd_clean_prices_v6';
const STORAGE_KEY_SALES = 'elabd_clean_sales_v6';
const STORAGE_KEY_CONTRACTS = 'elabd_clean_contracts_v6';
const STORAGE_KEY_EXPENSES = 'elabd_clean_expenses_v6';
const STORAGE_KEY_CURRENT_TAB = 'elabd_clean_tab_v6';
const STORAGE_KEY_SHIFTS_ARCHIVE = 'elabd_shifts_archive_v6';
const STORAGE_KEY_PROMO_TEMPLATE = 'elabd_promo_template_v6';

const STORAGE_KEY_OWNER_PASS = 'elabd_owner_password_v6';
const STORAGE_KEY_CASH_HIDDEN = 'elabd_cash_hidden_v6';
const STORAGE_KEY_ACTIVE_SHIFT = 'elabd_active_shift_v6';
const STORAGE_KEY_STAFF_USERS = 'elabd_staff_users_v6';
const STORAGE_KEY_CURRENT_USER = 'elabd_current_user_v6';

let currentSupplierShipmentCart = [];
let  currentSaleInvoiceCart = [ ] ;
let  selectedSupplierId = null ;
let  currentCollectingContractId = null ;
let  currentCollectingInstallmentNum = null ;
let  currentCollectingFullAmount = 0 ;
let  currentCollectingRemainingAmount = 0 ;
let  currentContractForWhatsApp = null ;
let  activeCustomerPhoneForProfile = null ;
let  activeInvoiceIdInProfile = null ;
let  currentEditingInvoiceId = null ;
let  currentStrictSelectedDevice = null ;
let  currentViewedSaleIdForPrint = null ;
let  html5QrCodeScannerInstance = null ;
let  currentTargetInputIdForScanner = null ;
let  lastInquiredDeviceObject = null ;
let  toastTimeoutInstance = null ;

let selectedBulkCustomersSet = new Set();
let bulkWhatsAppQueueList = [];
let bulkWhatsAppCurrentIndex = 0;

// =================== الحسابات والصلاحيات (عماد أدمن / مهاب موظف) ===================
function getStaffUsers() {
  const defaults = {
    emad: { username: 'emad', name: 'عماد', password: String(localStorage.getItem(STORAGE_KEY_OWNER_PASS) || '1234'), role: 'admin' },
    mohab: { username: 'mohab', name: 'مهاب', password: '2026', role: 'staff' }
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STAFF_USERS);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return {
      emad: { ...defaults.emad, ...(parsed.emad || {}), role: 'admin' },
      mohab: { ...defaults.mohab, ...(parsed.mohab || {}), role: 'staff' }
    };
  } catch (_) {
    return defaults;
  }
}

function saveStaffUsers(users) {
  localStorage.setItem(STORAGE_KEY_STAFF_USERS, JSON.stringify(users));
  if (users.emad && users.emad.password) {
    localStorage.setItem(STORAGE_KEY_OWNER_PASS, String(users.emad.password));
  }
}

function getCurrentUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

function isCurrentUserAdmin() {
  const user = getCurrentUser();
  return !!(user && user.role === 'admin');
}

function updateUserSessionUI() {
  const user = getCurrentUser();
  const overlay = document.getElementById('authLoginOverlay');
  const badge = document.getElementById('currentUserBadge');

  if (!user) {
    if (overlay) overlay.classList.remove('hidden');
    if (badge) badge.innerText = 'غير مسجل';
    return;
  }

  if (overlay) overlay.classList.add('hidden');
  if (badge) {
    badge.innerHTML = user.role === 'admin'
      ? `<i class="fa-solid fa-shield-halved text-amber-500 ml-1"></i> ${user.name} (أدمن)`
      : `<i class="fa-solid fa-user text-cyan-400 ml-1"></i> ${user.name} (مدير المعرض)`;
  }
}

function handleUserLogin() {
  const uInput = document.getElementById('loginUsernameInput');
  const pInput = document.getElementById('loginPasswordInput');
  const username = (uInput?.value || '').trim().toLowerCase();
  const password = (pInput?.value || '').trim();

  const users = getStaffUsers();
  const account = users[username];
  if (!account || String(account.password) !== password) {
    showToast('اسم المستخدم أو كلمة المرور غير صحيحة', 'error');
    return;
  }

  localStorage.setItem(STORAGE_KEY_CURRENT_USER, JSON.stringify({
    username: account.username,
    name: account.name,
    role: account.role
  }));
  if (pInput) pInput.value = '';
  updateUserSessionUI();
  showToast(`مرحباً ${account.name} (${account.role === 'admin' ? 'أدمن' : 'مدير المعرض'})`, 'success');
}

function logoutCurrentUser() {
  localStorage.removeItem(STORAGE_KEY_CURRENT_USER);
  updateUserSessionUI();
}

function requireOwnerAuth(actionCallback) {
  const currentUser = getCurrentUser();
  if (!currentUser) {
    updateUserSessionUI();
    return;
  }
  if (currentUser.role !== 'admin') {
    showToast('هذا الإجراء مخصص لحساب الأدمن (عماد) فقط', 'error');
    return;
  }
  if (typeof actionCallback === 'function') actionCallback();
}

function changeOwnerPasswordModal() {
  requireOwnerAuth(() => {
    const users = getStaffUsers();
    if (!window.Swal) return;
    Swal.fire({
      title: 'إدارة كلمات مرور الحسابات 🔑',
      html: `
        <div class="text-right space-y-2.5 text-xs">
          <label class="block font-bold">كلمة مرور عماد (أدمن):</label>
          <input id="swalEmadPass" type="password" class="swal2-input m-0 w-full text-xs" value="${users.emad.password}">
          <label class="block font-bold pt-1">كلمة مرور مهاب (مدير المعرض):</label>
          <input id="swalMohabPass" type="password" class="swal2-input m-0 w-full text-xs" value="${users.mohab.password}">
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'حفظ',
      cancelButtonText: 'إلغاء',
      confirmButtonColor: '#16a34a',
      preConfirm: () => ({
        emadPass: document.getElementById('swalEmadPass').value.trim(),
        mohabPass: document.getElementById('swalMohabPass').value.trim()
      })
    }).then((res) => {
      if (!res.isConfirmed || !res.value) return;
      if (res.value.emadPass.length < 3 || res.value.mohabPass.length < 3) {
        showToast('يجب أن تكون كل كلمة مرور 3 أحرف/أرقام على الأقل', 'error');
        return;
      }
      users.emad.password = res.value.emadPass;
      users.mohab.password = res.value.mohabPass;
      saveStaffUsers(users);
      showToast('تم تحديث كلمات مرور عماد ومهاب بنجاح ✅', 'success');
    });
  });
}

function resetAllSystemDataProtected() {
  requireOwnerAuth(() => {
    const executeWipe = () => {
      if (typeof exportCurrentDatabaseToExcel === 'function') exportCurrentDatabaseToExcel(false);
      const savedUsers = localStorage.getItem(STORAGE_KEY_STAFF_USERS);
      const savedCurrentUser = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
      const savedPass = localStorage.getItem(STORAGE_KEY_OWNER_PASS);
      const savedTheme = localStorage.getItem('elabd_theme_mode');

      localStorage.clear();

      if (savedUsers) localStorage.setItem(STORAGE_KEY_STAFF_USERS, savedUsers);
      if (savedCurrentUser) localStorage.setItem(STORAGE_KEY_CURRENT_USER, savedCurrentUser);
      if (savedPass) localStorage.setItem(STORAGE_KEY_OWNER_PASS, savedPass);
      if (savedTheme) localStorage.setItem('elabd_theme_mode', savedTheme);

      showToast('تم تصفير جميع البيانات بنجاح، جاري إعادة التشغيل...', 'success');
      setTimeout(() => location.reload(), 1200);
    };

    if (window.Swal) {
      Swal.fire({
        title: 'تحذير: تصفير قاعدة البيانات بالكامل! ⚠️',
        text: 'سيتم حذف جميع الفواتير، الأقساط، المخزن، الموردين، والمصاريف نهائياً (مع تنزيل نسخة Excel احتياطية قبل المسح). هل أنت متأكد؟',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'نعم، صفّر النظام الآن 🗑️',
        cancelButtonText: 'تراجع',
        confirmButtonColor: '#dc2626',
        background: document.documentElement.classList.contains('dark') ? '#111726' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#1e293b',
        customClass: { popup: 'rounded-3xl border border-rose-500/40' }
      }).then((res) => { if (res.isConfirmed) executeWipe(); });
    } else if (confirm('هل أنت متأكد من تصفير جميع بيانات البرنامج؟')) {
      executeWipe();
    }
  });
}

// =================== إخفاء وإظهار أرقام الصندوق ===================
function toggleCashBoxPrivacy() {
  const isHidden = localStorage.getItem(STORAGE_KEY_CASH_HIDDEN) === 'true';
  localStorage.setItem(STORAGE_KEY_CASH_HIDDEN, (!isHidden).toString());
  applyCashBoxPrivacyState();
}

function applyCashBoxPrivacyState() {
  const isHidden = localStorage.getItem(STORAGE_KEY_CASH_HIDDEN) === 'true';
  const elements = document.querySelectorAll('.cash-sensitive-val');
  const icon = document.getElementById('cashEyeIcon');
  const text = document.getElementById('cashEyeText');

  elements.forEach(el => {
    if (isHidden) el.innerText = '••••••';
    else if (el.dataset.realVal) el.innerText = el.dataset.realVal;
  });

  if (icon && text) {
    icon.className = isHidden ? 'fa-solid fa-eye text-cyan-400' : 'fa-solid fa-eye-slash';
    text.innerText = isHidden ? 'إظهار' : 'إخفاء';
  }
}

// =================== المظهر والإشعارات ===================
function initThemeMode() { applyTheme(localStorage.getItem('elabd_theme_mode') || 'dark'); }
function toggleThemeMode() {
  const targetTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  applyTheme(targetTheme);
  localStorage.setItem('elabd_theme_mode', targetTheme);
}

function applyTheme(theme) {
  const html = document.documentElement;
  const statusText = document.getElementById('themeStatusText');
  const switchIcon = document.getElementById('themeSwitchIcon');
  const mobileBtn = document.getElementById('mobileThemeToggleBtn');
  if (theme === 'dark') {
    html.classList.add('dark'); html.classList.remove('light');
    if (statusText) statusText.innerHTML = '<i class="fa-solid fa-moon text-indigo-400"></i> الوضع الليلي';
    if (switchIcon) switchIcon.innerText = '☀️';
    if (mobileBtn) mobileBtn.innerText = '🌙';
  } else {
    html.classList.remove('dark'); html.classList.add('light');
    if (statusText) statusText.innerHTML = '<i class="fa-solid fa-sun text-amber-500"></i> الوضع النهاري';
    if (switchIcon) switchIcon.innerText = '🌙';
    if (mobileBtn) mobileBtn.innerText = '☀️';
  }
}

window.alert = function(msg) {
  msg = String(msg ?? '');
  const isError = msg.includes('يرجى') || msg.includes('عفواً') || msg.includes('أكبر') || msg.includes('تعذر') || msg.includes('خطأ') || msg.includes('غير صحيح');
  if (window.Swal) {
    Swal.fire({
      title: isError ? 'تنبيه' : 'تمت العملية', text: msg, icon: isError ? 'warning' : 'success',
      confirmButtonText: 'تمام', confirmButtonColor: '#2563eb',
      background: document.documentElement.classList.contains('dark') ? '#111726' : '#ffffff',
      color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#1e293b',
      customClass: { popup: 'rounded-3xl border border-slate-700' }
    });
  } else {
    showToast(msg, isError ? 'error' : 'success');
  }
};

function showToast(message, type = 'success', title = '') {
  const box = document.getElementById('toastNotificationBox');
  const iconBox = document.getElementById('toastIconBox');
  const titleEl = document.getElementById('toastTitle');
  const msgEl = document.getElementById('toastMessage');
  if (!box) return;
  msgEl.innerText = message;
  titleEl.innerText = title || (type === 'success' ? 'عملية ناجحة' : 'تنبيه');
  if (type === 'success') {
    box.className = "fixed top-5 left-1/2 -translate-x-1/2 z-[100] transition-all duration-300 transform translate-y-0 opacity-100 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md max-w-sm w-[90%] md:w-auto bg-slate-900/95 border-emerald-500/40 text-emerald-400";
    iconBox.className = "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-emerald-500/20 text-emerald-400 text-sm";
    iconBox.innerHTML = '<i class="fa-solid fa-check"></i>';
  } else {
    box.className = "fixed top-5 left-1/2 -translate-x-1/2 z-[100] transition-all duration-300 transform translate-y-0 opacity-100 flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md max-w-sm w-[90%] md:w-auto bg-slate-900/95 border-rose-500/40 text-rose-400";
    iconBox.className = "w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-rose-500/20 text-rose-400 text-sm";
    iconBox.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i>';
  }
  if (toastTimeoutInstance) clearTimeout(toastTimeoutInstance);
  toastTimeoutInstance = setTimeout(() => {
    box.classList.remove('translate-y-0', 'opacity-100');
    box.classList.add('-translate-y-24', 'opacity-0');
  }, 2500);
}

// =================== قواعد البيانات والمخزن ===================
function getFormattedDateTimeNow() {
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  let hours = now.getHours();
  const minutes = now.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? 'م' : 'ص';
  hours = hours % 12 || 12;
  return { date: dateStr, time: `${hours}:${minutes} ${ampm}`, full: `${dateStr} (${hours}:${minutes} ${ampm})` };
}

function getDetailedSuppliers() { try { const d = localStorage.getItem(STORAGE_KEY_DETAILED_SUPPLIERS); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setDetailedSuppliers(d) { localStorage.setItem(STORAGE_KEY_DETAILED_SUPPLIERS, JSON.stringify(d)); invalidateInventoryCache(); }
function getSellingPrices() { try { const d = localStorage.getItem(STORAGE_KEY_SELLING_PRICES); if (d) return JSON.parse(d); } catch (e) {} return {}; }
function setSellingPrices(d) { localStorage.setItem(STORAGE_KEY_SELLING_PRICES, JSON.stringify(d)); invalidateInventoryCache(); }
function getStoredContracts() { try { const d = localStorage.getItem(STORAGE_KEY_CONTRACTS); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setStoredContracts(d) { localStorage.setItem(STORAGE_KEY_CONTRACTS, JSON.stringify(d)); }
function getStoredSales() { try { const d = localStorage.getItem(STORAGE_KEY_SALES); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setStoredSales(d) { localStorage.setItem(STORAGE_KEY_SALES, JSON.stringify(d)); invalidateInventoryCache(); }
function getStoredExpenses() { try { const d = localStorage.getItem(STORAGE_KEY_EXPENSES); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setStoredExpenses(d) { localStorage.setItem(STORAGE_KEY_EXPENSES, JSON.stringify(d)); }
function getStoredShiftsArchive() { try { const d = localStorage.getItem(STORAGE_KEY_SHIFTS_ARCHIVE); if (d) return JSON.parse(d); } catch (e) {} return []; }
function setStoredShiftsArchive(d) { localStorage.setItem(STORAGE_KEY_SHIFTS_ARCHIVE, JSON.stringify(d)); }

function calculateAllSuppliersTotalRemaining() {
  let totalRemaining = 0;
  getDetailedSuppliers().forEach(sup => { (sup.items || []).forEach(it => { totalRemaining += Math.max(0, (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0)); }); });
  return totalRemaining;
}
function calculateTotalExpenses() { return getStoredExpenses().reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0); }

let cachedInventoryResult = null;
let cachedInventoryKey = '';
let showAllInventoryRows = false;
function invalidateInventoryCache() { cachedInventoryResult = null; cachedInventoryKey = ''; }
function toggleShowAllInventory() {
  showAllInventoryRows = !showAllInventoryRows;
  const btn = document.getElementById('toggleAllInventoryBtn');
  if (btn) btn.innerText = showAllInventoryRows ? 'عرض أول 50 صنفاً' : 'عرض كل الأصناف';
  renderInventoryTable();
}

function buildDynamicInventory() {
  const rawSup = localStorage.getItem(STORAGE_KEY_DETAILED_SUPPLIERS) || '';
  const rawSales = localStorage.getItem(STORAGE_KEY_SALES) || '';
  const rawPrices = localStorage.getItem(STORAGE_KEY_SELLING_PRICES) || '';
  const currentKey = `${rawSup.length}:${rawSales.length}:${rawPrices.length}:${rawSup.slice(0, 64)}:${rawSales.slice(0, 64)}:${rawPrices.slice(0, 64)}`;
  if (cachedInventoryResult && cachedInventoryKey === currentKey) return cachedInventoryResult;

  const suppliers = getDetailedSuppliers();
  const sales = getStoredSales();
  const sellingPrices = getSellingPrices();
  const inventoryMap = {};

  suppliers.forEach(sup => {
    (sup.items || []).forEach(it => {
      if (!inventoryMap[it.id]) {
        inventoryMap[it.id] = {
          itemId: it.id, barcode: it.barcode || ('BAR-' + it.id), name: it.name,
          supplierId: sup.id, supplierName: sup.name, supplyDate: it.date || '',
          buyPrice: parseFloat(it.unitPrice) || 0, initialQty: parseInt(it.qty) || 0, currentQty: parseInt(it.qty) || 0,
          cashPrice: sellingPrices[it.name] || Math.round((parseFloat(it.unitPrice) || 0) * 1.2)
        };
      } else {
        inventoryMap[it.id].initialQty += parseInt(it.qty) || 0;
        inventoryMap[it.id].currentQty += parseInt(it.qty) || 0;
      }
    });
  });

  const inventoryItems = Object.values(inventoryMap);
  const normalizeItemName = val => String(val || '').trim().toLowerCase();
  const findInventoryItem = soldItem => {
    if (soldItem && soldItem.itemId && inventoryMap[soldItem.itemId]) return inventoryMap[soldItem.itemId];
    if (soldItem && soldItem.barcode) {
      const byBarcode = inventoryItems.filter(x => String(x.barcode || '') === String(soldItem.barcode));
      if (byBarcode.length === 1) return byBarcode[0];
    }
    const name = normalizeItemName(soldItem && soldItem.name);
    if (!name) return null;
    const byExactName = inventoryItems.filter(x => normalizeItemName(x.name) === name);
    return byExactName.length === 1 ? byExactName[0] : null;
  };

  sales.forEach(sale => {
    const saleItems = (Array.isArray(sale.items) && sale.items.length) ? sale.items : parseItemsFromRecord(sale);
    saleItems.forEach(soldItm => {
      const itemEntry = findInventoryItem(soldItm);
      if (itemEntry) itemEntry.currentQty -= Math.max(0, parseInt(soldItm.qty, 10) || 1);
    });
  });

  cachedInventoryResult = Object.values(inventoryMap);
  cachedInventoryKey = currentKey;
  return cachedInventoryResult;
}

function parseItemsFromRecord(record) {
  if (record.items && Array.isArray(record.items) && record.items.length > 0) return record.items;
  const str = record.deviceName || '';
  return str.split('+').map(part => {
    const clean = part.trim();
    const matchQty = clean.match(/\(عدد\s*(\d+)\)/);
    const qty = matchQty ? parseInt(matchQty[1]) : 1;
    const name = clean.replace(/\(عدد\s*\d+\)/, '').trim();
    const totalCash = (record.cashPrice || record.totalPrice || 0);
    const totalCount = (record.quantity || 1);
    const unitPrice = Math.round(totalCash / totalCount);
    return { name: name || clean, qty, unitPrice, total: unitPrice * qty, serial: record.serialNumber || 'SN-AUTO' };
  });
}

// =================== الورديات ===================
function createFreshShiftObject() {
  const dt = getFormattedDateTimeNow();
  const archive = getStoredShiftsArchive();
  return {
    id: 'SHIFT-' + (archive.length + 1) + '-' + Date.now().toString().slice(-3),
    status: 'open', openedAt: dt.full, date: dt.date,
    directSalesCash: 0, installmentsCash: 0, expensesDeducted: 0, supplierPayments: 0, logs: []
  };
}
function getActiveShift() { try { const d = localStorage.getItem(STORAGE_KEY_ACTIVE_SHIFT); return d ? JSON.parse(d) : null; } catch (e) { return null; } }
function updateShiftButtonUI() {
  const activeShift = getActiveShift();
  const btn = document.getElementById('shiftToggleStatusBtn');
  if (!btn) return;
  if (activeShift && activeShift.status === 'open') {
    const netNow = (activeShift.directSalesCash || 0) + (activeShift.installmentsCash || 0) - (activeShift.expensesDeducted || 0);
    btn.className = "w-full py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow";
    btn.innerHTML = `<i class="fa-solid fa-lock"></i> إغلاق الوردية النشطة (${netNow.toLocaleString()} ج)`;
  } else {
    btn.className = "w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow";
    btn.innerHTML = `<i class="fa-solid fa-play"></i> تفعيل وردية جديدة (0 ج)`;
  }
}
function toggleShiftActivationState() {
  const activeShift = getActiveShift();
  if (!activeShift || activeShift.status !== 'open') {
    const newShift = createFreshShiftObject();
    localStorage.setItem(STORAGE_KEY_ACTIVE_SHIFT, JSON.stringify(newShift));
    updateShiftButtonUI();
    showToast(`تم تفعيل وردية جديدة (${newShift.id}) برصيد ابتدائي 0 ج.م ✅`, 'success');
  } else {
    openDailyShiftModal();
  }
}
function logActionToActiveShift(categoryKey, actionLabel, description, amount = 0) {
  let activeShift = getActiveShift();
  if (!activeShift || activeShift.status !== 'open') activeShift = createFreshShiftObject();
  const val = parseFloat(amount) || 0;
  if (categoryKey === 'sale') activeShift.directSalesCash = (activeShift.directSalesCash || 0) + val;
  if (categoryKey === 'installment') activeShift.installmentsCash = (activeShift.installmentsCash || 0) + val;
  if (categoryKey === 'expense') activeShift.expensesDeducted = (activeShift.expensesDeducted || 0) + val;
  if (categoryKey === 'supplier') activeShift.supplierPayments = (activeShift.supplierPayments || 0) + val;
  activeShift.logs.push({ time: getFormattedDateTimeNow().time, type: actionLabel, desc: description, amount: val });
  localStorage.setItem(STORAGE_KEY_ACTIVE_SHIFT, JSON.stringify(activeShift));
  updateShiftButtonUI();
}

// =================== بدء التشغيل والتنقل ===================
window.addEventListener('DOMContentLoaded', () => {
  initThemeMode();
  updateShiftButtonUI();
  updateUserSessionUI();
  const dt = getFormattedDateTimeNow();
  const startDateInput = document.getElementById('instStartDate'); if (startDateInput) startDateInput.value = dt.date;
  const expenseDate = document.getElementById('expenseDateInput'); if (expenseDate) expenseDate.value = dt.date;
  const reportMonthInput = document.getElementById('selectedReportMonthInput'); if (reportMonthInput && !reportMonthInput.value) reportMonthInput.value = dt.date.substring(0, 7);
  const yearSelect = document.getElementById('annualReportYearSelect'); if (yearSelect) yearSelect.value = dt.date.substring(0, 4);
  toggleInstallmentFields();
  switchView(localStorage.getItem(STORAGE_KEY_CURRENT_TAB) || 'dashboard');
});

function toggleSidebar() {
  const sb = document.getElementById('sidebar'); const ov = document.getElementById('sidebarOverlay');
  if (!sb) return;
  const isClosed = sb.classList.contains('translate-x-full');
  sb.classList.toggle('translate-x-full', !isClosed); sb.classList.toggle('translate-x-0', isClosed);
  if (ov) ov.classList.toggle('hidden', !isClosed);
}

function switchView(viewName) {
  if (window.innerWidth < 768) {
    const sb = document.getElementById('sidebar');
    if (sb && !sb.classList.contains('translate-x-full')) toggleSidebar();
  }
  localStorage.setItem(STORAGE_KEY_CURRENT_TAB, viewName);
  ['dashboard', 'reports', 'suppliers', 'installments', 'inventory', 'sales', 'expenses', 'customers', 'shifts-archive'].forEach(v => {
    const section = document.getElementById(`view-${v}`); if (section) section.classList.add('hidden');
    const navBtn = document.getElementById(`nav-${v}`); if (navBtn) navBtn.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition';
  });
  const targetSection = document.getElementById(`view-${viewName}`); if (targetSection) targetSection.classList.remove('hidden');
  const activeBtn = document.getElementById(`nav-${viewName}`); if (activeBtn) activeBtn.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-600/20 dark:text-cyan-400 border border-blue-200 dark:border-blue-500/30 font-bold transition';
  if (viewName === 'dashboard') renderDashboard();
  if (viewName === 'reports') renderAnnualReportsView();
  if (viewName === 'suppliers') renderSuppliersTable();
  if (viewName === 'installments') renderInstallmentsTable();
  if (viewName === 'inventory') renderInventoryTable();
  if (viewName === 'sales') renderSalesTable();
  if (viewName === 'expenses') renderExpensesTable();
  if (viewName === 'customers') renderCustomersDirectory();
  if (viewName === 'shifts-archive') renderShiftsArchive();
}

function openModal(id) { const el = document.getElementById(id); if (el) { el.classList.remove('hidden'); if (id === 'newSaleModal') clearSaleModalFields(); } }
function closeModal(id) { const el = document.getElementById(id); if (el) el.classList.add('hidden'); }

// =================== الرئيسية والتقارير ===================
function renderDashboard() {
  const sales = getStoredSales(); const contracts = getStoredContracts(); const inventory = buildDynamicInventory();
  const selectedMonthVal = document.getElementById('selectedReportMonthInput')?.value || new Date().toISOString().substring(0, 7);
  let cashCollectedVal = 0, installmentsRemainingVal = 0, grossProfitVal = 0, filteredMonthPiecesCount = 0;
  const salesCountMap = {};

  sales.forEach(s => {
    cashCollectedVal += (parseFloat(s.paidImmediately) || 0);
    const qtySold = parseInt(s.quantity) || 1;
    const invItem = inventory.find(d => s.deviceName && (s.deviceName.includes(d.name) || d.name === s.rawDeviceName));
    if (invItem) grossProfitVal += Math.max(0, (parseFloat(s.totalPrice) || 0) - (invItem.buyPrice * qtySold));
    if (s.date && s.date.startsWith(selectedMonthVal)) {
      const cleanName = invItem ? invItem.name : (s.deviceName ? s.deviceName.split(' (عدد')[0] : 'صنف');
      filteredMonthPiecesCount += qtySold; salesCountMap[cleanName] = (salesCountMap[cleanName] || 0) + qtySold;
    }
  });

  contracts.forEach(cnt => {
    installmentsRemainingVal += (parseFloat(cnt.remainingAmount) || 0);
    (cnt.installments || []).forEach(inst => { if (inst.paidActual > 0) cashCollectedVal += parseFloat(inst.paidActual); });
  });

  let totalPaidToSuppliers = 0;
  getDetailedSuppliers().forEach(sup => { (sup.items || []).forEach(it => { totalPaidToSuppliers += (parseFloat(it.paid) || 0); }); });
  const totalExpensesVal = calculateTotalExpenses();
  const netProfitVal = Math.max(0, grossProfitVal - totalExpensesVal);
  const suppliersDebtTotal = calculateAllSuppliersTotalRemaining();
  const netCashFlowVal = cashCollectedVal - (totalPaidToSuppliers + totalExpensesVal);

  const setSensitiveVal = (id, textVal, classNameStr = null) => {
    const el = document.getElementById(id); if (!el) return;
    el.dataset.realVal = textVal; el.innerText = textVal;
    if (classNameStr) el.className = classNameStr;
  };
  setSensitiveVal('dashTotalSalesVal', `${netCashFlowVal.toLocaleString()} ج.م`, netCashFlowVal >= 0 ? "text-3xl md:text-4xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight cash-sensitive-val" : "text-3xl md:text-4xl font-black text-rose-600 dark:text-rose-400 tracking-tight cash-sensitive-val");
  setSensitiveVal('dashCashCollectedVal', `${cashCollectedVal.toLocaleString()} ج.م`);
  setSensitiveVal('dashInstallmentsRemainingVal', `${installmentsRemainingVal.toLocaleString()} ج.م`);
  setSensitiveVal('dashSuppliersDebtsVal', `${suppliersDebtTotal.toLocaleString()} ج.م`);
  setSensitiveVal('dashTotalExpensesVal', `${totalExpensesVal.toLocaleString()} ج.م`);
  setSensitiveVal('dashNetProfitVal', `${netProfitVal.toLocaleString()} ج.م`);
  applyCashBoxPrivacyState();
  renderTopSellingProductsReport(salesCountMap, filteredMonthPiecesCount);

  const dueTableBody = document.getElementById('dueInstallmentsTableBody');
  if (!dueTableBody) return;
  dueTableBody.innerHTML = '';
  let dueCount = 0;
  contracts.forEach(cnt => {
    (cnt.installments || []).forEach(inst => {
      if (inst.status !== 'مدفوع بالكامل' && inst.dueDate && inst.dueDate.startsWith(selectedMonthVal)) {
        dueCount++;
        const remainingOnInst = inst.amount - (inst.paidActual || 0);
        dueTableBody.innerHTML += `<tr><td class="p-2.5 font-bold text-slate-900 dark:text-white">${cnt.customerName}<br><span class="text-[10px] text-slate-400">${cnt.customerPhone}</span></td><td class="p-2.5">${cnt.deviceName}</td><td class="p-2.5 font-bold text-rose-500">${inst.dueDate}</td><td class="p-2.5 font-black text-amber-500">${remainingOnInst.toLocaleString()} ج.م</td><td class="p-2.5 text-center space-x-1 space-x-reverse"><button onclick="openCollectInstallmentModal('${cnt.id}', ${inst.number})" class="px-2.5 py-1 bg-emerald-600 text-white rounded-lg text-[10px] font-bold">تحصيل 💰</button><button onclick="openChooseWhatsAppModal('${cnt.id}')" class="px-2 py-1 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 rounded-lg text-[10px] font-bold"><i class="fa-brands fa-whatsapp"></i></button></td></tr>`;
      }
    });
  });
  if (dueCount === 0) dueTableBody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">لا توجد أقساط مستحقة للتحصيل 👏</td></tr>`;
  const badgeElem = document.getElementById('dueCountBadge'); if (badgeElem) badgeElem.innerText = `${dueCount} عميل مستحق`;
}

function renderTopSellingProductsReport(salesCountMap, totalPiecesCount) {
  const container = document.getElementById('topSellingReportContainer'); if (!container) return;
  container.innerHTML = '';
  const sorted = Object.keys(salesCountMap).map(n => ({ name: n, count: salesCountMap[n] })).sort((a, b) => b.count - a.count);
  if (sorted.length === 0) { container.innerHTML = `<p class="text-xs text-slate-500 text-center py-4">لم يتم تسجيل أي عمليات بيع هذا الشهر بعد.</p>`; return; }
  sorted.forEach((prod, idx) => {
    const percentage = totalPiecesCount > 0 ? Math.round((prod.count / totalPiecesCount) * 100) : 0;
    container.innerHTML += `<div class="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl"><div class="flex justify-between items-center mb-1.5"><div class="flex items-center gap-2"><span class="w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-amber-500/20 text-amber-500' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}">${idx + 1}</span><span class="text-xs font-bold text-slate-900 dark:text-white">${prod.name}</span></div><div class="text-left"><b class="text-xs text-blue-600 dark:text-cyan-400 font-bold">${prod.count} قطع</b><span class="text-[10px] text-slate-400 mr-1">(${percentage}%)</span></div></div><div class="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div class="h-full rounded-full ${idx === 0 ? 'bg-amber-500' : 'bg-blue-600'}" style="width: ${percentage}%"></div></div></div>`;
  });
}

// =================== الأقساط وملفات العملاء ===================
function renderInstallmentsTable() {
  const contracts = getStoredContracts(); const tbody = document.getElementById('installmentsContractsTableBody'); if (!tbody) return;
  const search = (document.getElementById('searchInstallmentInput')?.value || '').trim().toLowerCase();
  tbody.innerHTML = '';
  const clientsMap = {};
  contracts.forEach((cnt, idx) => {
    const phone = (cnt.customerPhone || '').toString().trim(); if (!phone) return;
    if (!clientsMap[phone]) {
      clientsMap[phone] = { clientCode: cnt.clientCode || (idx + 1), customerName: cnt.customerName || 'عميل غير مسجل', customerPhone: phone, nationalId: cnt.nationalId || '--', guarantorName: cnt.guarantorName || '--', guarantorPhone: cnt.guarantorPhone || '--', invoices: [], totalGrand: 0, totalPaid: 0, totalRemaining: 0 };
    }
    clientsMap[phone].invoices.push(cnt);
    clientsMap[phone].totalGrand += (parseFloat(cnt.totalWithInterest) || 0);
    clientsMap[phone].totalPaid += (parseFloat(cnt.paidAmount) || 0);
    clientsMap[phone].totalRemaining += (parseFloat(cnt.remainingAmount) || 0);
  });
  const clientsList = Object.values(clientsMap).filter(cl => (cl.clientCode || '').toString().toLowerCase().includes(search) || (cl.customerName || '').toLowerCase().includes(search) || (cl.customerPhone || '').includes(search) || (cl.nationalId || '').toString().includes(search) || (cl.guarantorName || '').toLowerCase().includes(search));
  if (clientsList.length === 0) { tbody.innerHTML = '<tr><td colspan="9" class="p-6 text-center text-slate-500">لا يوجد عملاء أو أقساط مسجلة بعد.</td></tr>'; return; }
  clientsList.forEach(cl => {
    tbody.innerHTML += `<tr class="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition"><td class="p-2.5 text-center font-black text-blue-600 dark:text-cyan-400 font-mono text-sm">#${cl.clientCode}</td><td class="p-2.5 font-bold text-slate-900 dark:text-white cursor-pointer" onclick="openCustomerProfileModal('${cl.customerPhone}')">${cl.customerName}<span class="text-[10px] text-slate-400 font-normal block">بطاقة: ${cl.nationalId}</span></td><td class="p-2.5"><b>${cl.guarantorName}</b><span class="text-[10px] text-slate-400 block">${cl.guarantorPhone}</span></td><td class="p-2.5 text-center"><span class="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold">${cl.invoices.length} فواتير</span></td><td class="p-2.5 font-bold">${cl.totalGrand.toLocaleString()} ج.م</td><td class="p-2.5 font-bold text-emerald-600">${cl.totalPaid.toLocaleString()} ج.م</td><td class="p-2.5 font-bold text-rose-600">${cl.totalRemaining.toLocaleString()} ج.م</td><td class="p-2.5 text-center"><a href="tel:${cl.customerPhone}" class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-blue-600"><i class="fa-solid fa-phone text-xs"></i></a></td><td class="p-2.5 text-center"><button onclick="openCustomerProfileModal('${cl.customerPhone}')" class="px-3 py-1.5 bg-blue-600 text-white rounded-xl text-xs font-bold">فتح الملف</button></td></tr>`;
  });
}

function openCustomerProfileModal(phone, preferredInvoiceId = null) {
  activeCustomerPhoneForProfile = phone;
  const contracts = getStoredContracts().filter(c => (c.customerPhone || '').toString().trim() === phone.trim());
  if (contracts.length === 0) return;
  const firstCnt = contracts[0];
  document.getElementById('cpModalClientCode').innerText = `كود: #${firstCnt.clientCode || 1}`;
  document.getElementById('cpModalCustomerName').innerText = firstCnt.customerName || '--';
  const ph = document.getElementById('cpModalCustomerPhoneLink'); ph.innerText = firstCnt.customerPhone || '--'; ph.href = `tel:${firstCnt.customerPhone}`;
  document.getElementById('cpModalNationalId').innerText = firstCnt.nationalId || '--';
  document.getElementById('cpModalGuarantorDetails').innerHTML = `الاسم: <b>${firstCnt.guarantorName || '--'}</b> | الهاتف: <b>${firstCnt.guarantorPhone || '--'}</b> | الرقم القومي: <b>${firstCnt.guarantorNationalId || '--'}</b>`;
  let grandTotal = 0, grandPaid = 0, grandRemaining = 0;
  contracts.forEach(c => { grandTotal += (parseFloat(c.totalWithInterest) || 0); grandPaid += (parseFloat(c.paidAmount) || 0); grandRemaining += (parseFloat(c.remainingAmount) || 0); });
  document.getElementById('cpModalGrandTotal').innerText = `${grandTotal.toLocaleString()} ج.م`;
  document.getElementById('cpModalGrandPaid').innerText = `${grandPaid.toLocaleString()} ج.م`;
  document.getElementById('cpModalGrandRemaining').innerText = `${grandRemaining.toLocaleString()} ج.م`;

  activeInvoiceIdInProfile = preferredInvoiceId || contracts[0].id;
  const tabsContainer = document.getElementById('cpModalInvoicesTabs'); tabsContainer.innerHTML = '';
  contracts.forEach((cnt, idx) => {
    const isActive = cnt.id === activeInvoiceIdInProfile;
    const parsed = parseItemsFromRecord(cnt);
    tabsContainer.innerHTML += `<button onclick="selectInvoiceTabInProfile('${cnt.id}')" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap ${isActive ? 'bg-blue-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-900 text-slate-500 border border-slate-200 dark:border-slate-800'}">فاتورة #${idx + 1} (${parsed.length} أصناف)</button>`;
  });
  renderActiveInvoiceDetailsInProfile();
  openModal('customerProfileModal');
}

function selectInvoiceTabInProfile(invoiceId) { activeInvoiceIdInProfile = invoiceId; openCustomerProfileModal(activeCustomerPhoneForProfile, invoiceId); }
function openNewSaleForThisCustomer() {
  if (!activeCustomerPhoneForProfile) return;
  const cl = getStoredContracts().find(c => (c.customerPhone || '').toString().trim() === activeCustomerPhoneForProfile.trim());
  if (!cl) return;
  closeModal('customerProfileModal'); openModal('newSaleModal');
  document.getElementById('saleCustomerName').value = cl.customerName || '';
  document.getElementById('saleCustomerPhone').value = cl.customerPhone || '';
  document.getElementById('saleCustomerNationalId').value = cl.nationalId || '';
  document.getElementById('saleGuarantorName').value = cl.guarantorName || '';
  document.getElementById('saleGuarantorPhone').value = cl.guarantorPhone || '';
  document.getElementById('saleGuarantorNationalId').value = cl.guarantorNationalId || '';
}

function renderActiveInvoiceDetailsInProfile() {
  const cnt = getStoredContracts().find(c => c.id === activeInvoiceIdInProfile);
  const container = document.getElementById('cpModalSelectedInvoiceContainer');
  if (!container || !cnt) return;
  const purchasedItems = parseItemsFromRecord(cnt);
  const itemsTableRows = purchasedItems.map(item => `<tr><td class="p-2 text-center font-black text-blue-600">${item.qty}</td><td class="p-2 font-bold">${item.name}</td><td class="p-2 font-mono text-[11px]">${item.serial || cnt.serialNumber || '--'}</td><td class="p-2">${(item.unitPrice || 0).toLocaleString()} ج</td><td class="p-2 font-bold text-emerald-600">${(item.total || (item.qty * item.unitPrice) || 0).toLocaleString()} ج</td></tr>`).join('');
  container.innerHTML = `<div class="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-3.5"><div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-950/60"><table class="w-full text-right text-xs"><thead class="bg-slate-100 dark:bg-slate-950"><tr><th class="p-2 text-center">العدد</th><th class="p-2">الصنف</th><th class="p-2">السيريال</th><th class="p-2">سعر الوحدة</th><th class="p-2">الإجمالي</th></tr></thead><tbody class="divide-y divide-slate-200 dark:divide-slate-800">${itemsTableRows}</tbody></table></div><div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 bg-white dark:bg-slate-950/40 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs"><div><span>الإجمالي: <b>${(cnt.totalWithInterest || 0).toLocaleString()} ج</b></span> | <span>المحصل: <b class="text-emerald-600">${(cnt.paidAmount || 0).toLocaleString()} ج</b></span> | <span>المتبقي: <b class="text-rose-600 font-black">${(cnt.remainingAmount || 0).toLocaleString()} ج</b></span></div><div class="flex gap-2"><button onclick="openEditInvoiceModal('${cnt.id}')" class="px-3 py-1.5 bg-amber-500/10 text-amber-600 border border-amber-500/30 rounded-xl text-xs font-bold">تعديل</button><button onclick="openChooseWhatsAppModal('${cnt.id}')" class="px-3.5 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold"><i class="fa-brands fa-whatsapp"></i> تذكير</button></div></div><div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl max-h-56 custom-scrollbar"><table class="w-full text-right text-xs"><thead class="bg-slate-100 dark:bg-slate-950 sticky top-0"><tr><th class="p-2">رقم القسط</th><th class="p-2">الاستحقاق</th><th class="p-2">المبلغ</th><th class="p-2">المسدد</th><th class="p-2 text-rose-500">المتبقي</th><th class="p-2">الحالة</th><th class="p-2 text-center">إجراء</th></tr></thead><tbody class="divide-y divide-slate-200 dark:divide-slate-800">${(cnt.installments || []).map(inst => { const paidSoFar = inst.paidActual || 0; const remaining = Math.max(0, inst.amount - paidSoFar); const isDone = inst.status === 'مدفوع بالكامل'; return `<tr><td class="p-2 font-bold">#${inst.number}</td><td class="p-2">${inst.dueDate}</td><td class="p-2 font-bold">${inst.amount.toLocaleString()} ج</td><td class="p-2 text-emerald-600 font-bold">${paidSoFar.toLocaleString()} ج</td><td class="p-2 text-rose-500 font-bold">${remaining.toLocaleString()} ج</td><td class="p-2"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${isDone ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'}">${inst.status}</span></td><td class="p-2 text-center">${!isDone ? `<button onclick="openCollectInstallmentModal('${cnt.id}', ${inst.number})" class="px-2.5 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold">تحصيل 💰</button>` : `<button onclick="printInstallmentReceiptById('${cnt.id}', ${inst.number}, ${paidSoFar})" class="px-2 py-0.5 bg-slate-200 dark:bg-slate-800 rounded text-[10px]">إيصال 🖨️</button>`}</td></tr>`; }).join('')}</tbody></table></div></div>`;
}

function openCollectInstallmentModal(contractId, installmentNumber) {
  currentCollectingContractId = contractId; currentCollectingInstallmentNum = installmentNumber;
  const cnt = getStoredContracts().find(c => c.id === contractId); if (!cnt) return;
  const inst = cnt.installments.find(i => i.number === installmentNumber); if (!inst) return;
  currentCollectingFullAmount = inst.amount;
  currentCollectingRemainingAmount = Math.max(0, inst.amount - (inst.paidActual || 0));
  document.getElementById('colModalCustomerName').innerText = cnt.customerName;
  document.getElementById('colModalInstallmentDesc').innerText = `فاتورة (${cnt.deviceName}) - القسط رقم (#${installmentNumber})`;
  document.getElementById('colModalFullAmount').innerText = `${currentCollectingFullAmount.toLocaleString()} ج.م`;
  document.getElementById('colModalRequiredAmount').innerText = `${currentCollectingRemainingAmount.toLocaleString()} ج.م`;
  document.getElementById('colModalPaidInput').value = currentCollectingRemainingAmount;
  updateCollectModalPreview(); openModal('collectInstallmentModal');
}

function updateCollectModalPreview() {
  const paidVal = parseFloat(document.getElementById('colModalPaidInput')?.value) || 0;
  const diff = currentCollectingRemainingAmount - paidVal;
  const choiceBox = document.getElementById('colModalActionChoiceBox');
  const previewText = document.getElementById('colModalPreviewText');
  if (diff > 0) {
    choiceBox?.classList.remove('hidden');
    if (previewText) previewText.innerHTML = `سيتم سداد <b>${paidVal.toLocaleString()} ج.م</b> ويبقى عجز <b>${diff.toLocaleString()} ج.م</b>.`;
  } else {
    choiceBox?.classList.add('hidden');
    if (previewText) previewText.innerHTML = `سيتم إغلاق القسط كـ <b>مدفوع بالكامل ✔</b>.`;
  }
}

function confirmCollectInstallment() {
  const paidVal = parseFloat(document.getElementById('colModalPaidInput')?.value);
  if (isNaN(paidVal) || paidVal <= 0) { alert('يرجى كتابة المبلغ المسدد بصورة صحيحة.'); return; }
  const contracts = getStoredContracts();
  const cnt = contracts.find(c => c.id === currentCollectingContractId); if (!cnt) return;
  const instIndex = cnt.installments.findIndex(i => i.number === currentCollectingInstallmentNum); if (instIndex === -1) return;
  const inst = cnt.installments[instIndex];
  const dt = getFormattedDateTimeNow();
  const diff = currentCollectingRemainingAmount - paidVal;
  inst.paidActual = (inst.paidActual || 0) + paidVal;
  if (diff === 0) { inst.status = 'مدفوع بالكامل'; inst.paidDate = dt.date; }
  else if (diff > 0) {
    const actionType = document.querySelector('input[name="partialActionType"]:checked')?.value || 'keep_open';
    if (actionType === 'keep_open') { inst.status = 'مدفوع جزئياً'; inst.paidDate = dt.date; }
    else { inst.status = 'مدفوع بالكامل'; inst.paidDate = dt.date; if (cnt.installments[instIndex + 1]) cnt.installments[instIndex + 1].amount += diff; }
  } else { inst.status = 'مدفوع بالكامل'; inst.paidDate = dt.date; if (cnt.installments[instIndex + 1]) cnt.installments[instIndex + 1].amount = Math.max(0, cnt.installments[instIndex + 1].amount - Math.abs(diff)); }
  cnt.paidAmount = (cnt.paidAmount || 0) + paidVal;
  cnt.remainingAmount = Math.max(0, cnt.totalWithInterest - cnt.paidAmount);
  setStoredContracts(contracts);
  logActionToActiveShift('installment', 'تحصيل قسط', `${cnt.customerName} (قسط #${currentCollectingInstallmentNum})`, paidVal);
  closeModal('collectInstallmentModal'); renderDashboard(); renderInstallmentsTable();
  if (activeCustomerPhoneForProfile) renderActiveInvoiceDetailsInProfile();
  showToast(`تم تحصيل ${paidVal.toLocaleString()} ج.م بنجاح`, 'success');
}

function printInstallmentReceiptById(contractId, instNum, paidAmount) {
  const cnt = getStoredContracts().find(c => c.id === contractId);
  if (cnt) printInstallmentReceipt(cnt, instNum, paidAmount, cnt.remainingAmount);
}

function printInstallmentReceipt(contract, instNum, paidAmount, remainingOnContract) {
  const dt = getFormattedDateTimeNow();
  windowPrintReceiptHTML(`<div style="text-align:center;font-size:13px;direction:rtl;"><h2>معرض أولاد العبد</h2><p>إيصال استلام قسط #${instNum}</p><hr><p>العميل: ${contract.customerName}</p><p>التاريخ: ${dt.full}</p><p>المستلم: <b>${paidAmount.toLocaleString()} ج.م</b></p><p>المتبقي: <b>${remainingOnContract.toLocaleString()} ج.م</b></p></div>`);
}

// =================== فواتير البيع ===================
function renderSalesTable() {
  const sales = getStoredSales(); const tbody = document.getElementById('salesInvoicesTableBody'); if (!tbody) return;
  tbody.innerHTML = '';
  if (sales.length === 0) { tbody.innerHTML = '<tr><td colspan="8" class="p-6 text-center text-slate-500">لا توجد فواتير مبيعات مسجلة بعد.</td></tr>'; return; }
  sales.forEach(s => {
    tbody.innerHTML += `<tr><td class="p-2.5 font-bold cursor-pointer" onclick="viewSingleInvoiceDetails('${s.id}')">#${s.id}</td><td class="p-2.5 font-mono text-xs">${s.date}</td><td class="p-2.5 font-bold">${s.customerName}<br><span class="text-[10px] text-slate-400">${s.customerPhone}</span></td><td class="p-2.5 cursor-pointer" onclick="viewSingleInvoiceDetails('${s.id}')">${s.deviceName}</td><td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${s.type === 'كاش' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}">${s.type}</span></td><td class="p-2.5 font-bold">${(parseFloat(s.totalPrice) || 0).toLocaleString()} ج.م</td><td class="p-2.5 font-bold text-emerald-600">${(parseFloat(s.paidImmediately) || 0).toLocaleString()} ج.م</td><td class="p-2.5 text-center space-x-1 space-x-reverse"><button onclick="viewSingleInvoiceDetails('${s.id}')" class="px-2 py-1 bg-blue-100 text-blue-700 rounded-lg text-xs font-bold">عرض 📄</button><button onclick="openEditInvoiceModal('${s.id}')" class="px-2 py-1 bg-amber-100 text-amber-700 rounded-lg text-xs font-bold">تعديل ✏️</button></td></tr>`;
  });
}

function handleDeviceSearchInput(term) {
  const dropdown = document.getElementById('deviceSearchResultsList'); if (!dropdown) return;
  const query = (term || '').trim().toLowerCase();
  const matches = buildDynamicInventory().filter(dev => !query || dev.name.toLowerCase().includes(query) || (dev.barcode && dev.barcode.toLowerCase().includes(query)));
  if (matches.length === 0) { dropdown.innerHTML = `<div class="p-3 text-center text-slate-500 text-xs">لا يوجد صنف مطابق في المخزن.</div>`; dropdown.classList.remove('hidden'); return; }
  const rowsHtml = matches.slice(0, 25).map(item => `<div onclick="applyDeviceFromStock('${item.itemId}')" class="p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-200 dark:border-slate-800 flex justify-between items-center"><div><b class="text-xs block">${item.name}</b><span class="text-[10px] text-slate-400">المورد: ${item.supplierName}</span></div><div class="text-left"><span class="text-xs font-bold text-emerald-600 block">${item.cashPrice.toLocaleString()} ج</span><span class="text-[10px] font-bold ${item.currentQty <= 0 ? 'text-rose-500' : 'text-blue-600'}">${item.currentQty <= 0 ? 'نفذت الكمية' : 'المتاح: ' + item.currentQty}</span></div></div>`);
  dropdown.innerHTML = rowsHtml.join(''); dropdown.classList.remove('hidden');
}

function applyDeviceFromStock(itemId) {
  const item = buildDynamicInventory().find(i => i.itemId === itemId); if (!item) return;
  currentStrictSelectedDevice = item;
  document.getElementById('saleDeviceInput').value = item.name;
  document.getElementById('deviceSearchResultsList').classList.add('hidden');
  document.getElementById('saleItemPriceInput').value = item.cashPrice;
  const qtyInput = document.getElementById('saleItemQtyInput'); qtyInput.max = item.currentQty; qtyInput.value = 1;
  document.getElementById('selectedDeviceBadge').innerHTML = `<span class="text-emerald-600 font-bold">✔ تم اختيار: (${item.name})</span> - الرصيد: <b>${item.currentQty}</b> قطع.`;
}

document.addEventListener('click', function(e) {
  const dropdown = document.getElementById('deviceSearchResultsList');
  const input = document.getElementById('saleDeviceInput');
  if (dropdown && !dropdown.contains(e.target) && e.target !== input) dropdown.classList.add('hidden');
});

function addItemToSaleCart() {
  const devName = document.getElementById('saleDeviceInput')?.value.trim() || '';
  const inventory = buildDynamicInventory();
  const matched = inventory.find(i => i.name.toLowerCase() === devName.toLowerCase()) || currentStrictSelectedDevice;
  if (!matched || matched.name !== devName) { alert('عفواً! يرجى اختيار الصنف من قائمة المخزن لضمان خصم الرصيد.'); return; }
  const unitPrice = parseFloat(document.getElementById('saleItemPriceInput')?.value) || matched.cashPrice;
  const qty = parseInt(document.getElementById('saleItemQtyInput')?.value) || 1;
  if (qty <= 0 || qty > matched.currentQty) { alert(`الكمية غير متاحة. الرصيد المتوفر: ${matched.currentQty}`); return; }
  const serial = document.getElementById('saleItemSerialInput')?.value.trim() || 'SN-AUTO';
  currentSaleInvoiceCart.push({ itemId: matched.itemId, name: matched.name, rawName: matched.name, qty, unitPrice, total: qty * unitPrice, serial });
  document.getElementById('saleDeviceInput').value = ''; currentStrictSelectedDevice = null;
  document.getElementById('saleItemPriceInput').value = ''; document.getElementById('saleItemSerialInput').value = '';
  document.getElementById('selectedDeviceBadge').innerHTML = '';
  renderSaleCartTbody();
}

function clearSaleModalFields() {
  currentSaleInvoiceCart = []; currentStrictSelectedDevice = null;
  ['saleCustomerName', 'saleCustomerPhone', 'saleCustomerNationalId', 'saleGuarantorName', 'saleGuarantorPhone', 'saleGuarantorNationalId', 'saleDeviceInput', 'saleItemPriceInput', 'saleItemSerialInput'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
  document.getElementById('instDownPayment').value = '0'; document.getElementById('instMonths').value = '10'; document.getElementById('instInterestRate').value = '35';
  document.getElementById('selectedDeviceBadge').innerHTML = ''; document.getElementById('saleTypeSelect').value = 'cash';
  toggleInstallmentFields(); renderSaleCartTbody();
}

function renderSaleCartTbody() {
  const tbody = document.getElementById('saleCartTbody'); if (!tbody) return;
  tbody.innerHTML = ''; let grandTotal = 0;
  currentSaleInvoiceCart.forEach((item, idx) => {
    grandTotal += item.total;
    tbody.innerHTML += `<tr><td class="p-2 font-bold">${item.name}</td><td class="p-2 font-mono text-xs">${item.serial}</td><td class="p-2 text-center font-bold">${item.qty}</td><td class="p-2">${item.unitPrice.toLocaleString()} ج</td><td class="p-2 font-bold">${item.total.toLocaleString()} ج</td><td class="p-2 text-center"><button onclick="removeSaleCartItem(${idx})" class="text-rose-500"><i class="fa-solid fa-xmark"></i></button></td></tr>`;
  });
  if (currentSaleInvoiceCart.length === 0) tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400">السلة فارغة.</td></tr>';
  document.getElementById('saleCartGrandTotalDisplay').innerText = `${grandTotal.toLocaleString()} ج.م`;
  calculateInstallmentMath();
}

function removeSaleCartItem(idx) { currentSaleInvoiceCart.splice(idx, 1); renderSaleCartTbody(); }
function toggleInstallmentFields() {
  const isInstallment = document.getElementById('saleTypeSelect')?.value === 'installment';
  document.getElementById('installmentFieldsBox')?.classList.toggle('hidden', !isInstallment);
  document.getElementById('guarantorAndNationalIdBox')?.classList.toggle('hidden', !isInstallment);
  if (isInstallment) calculateInstallmentMath();
}

function calculateInstallmentMath() {
  let cashTotal = 0; currentSaleInvoiceCart.forEach(it => cashTotal += it.total);
  const downPayment = parseFloat(document.getElementById('instDownPayment')?.value) || 0;
  const months = parseInt(document.getElementById('instMonths')?.value) || 10;
  const interestRate = parseFloat(document.getElementById('instInterestRate')?.value) || 0;
  const remainingBase = Math.max(0, cashTotal - downPayment);
  const interestAmount = Math.round(remainingBase * (interestRate / 100));
  const totalRemainingWithInterest = remainingBase + interestAmount;
  const grandTotalContract = downPayment + totalRemainingWithInterest;
  const monthlyAmount = months > 0 ? Math.round(totalRemainingWithInterest / months) : 0;
  document.getElementById('instCalculatedInterestVal').innerText = `${interestAmount.toLocaleString()} ج.م`;
  document.getElementById('instCalculatedTotal').innerText = `${grandTotalContract.toLocaleString()} ج.م`;
  document.getElementById('instCalculatedMonthly').innerText = `${monthlyAmount.toLocaleString()} ج / شهر`;
  return { cashPrice: cashTotal, downPayment, months, interestRate, interestAmount, grandTotalContract, monthlyAmount, totalRemainingWithInterest };
}

function handleSaveSaleInvoice() {
  if (currentSaleInvoiceCart.length === 0) { alert('يرجى إضافة جهاز واحد على الأقل للسلة.'); return; }
  const customerName = document.getElementById('saleCustomerName')?.value.trim() || '';
  const customerPhone = document.getElementById('saleCustomerPhone')?.value.trim() || '';
  if (!customerName || !customerPhone) { alert('يرجى كتابة اسم العميل ورقم الهاتف.'); return; }
  const saleType = document.getElementById('saleTypeSelect')?.value || 'cash';
  const dt = getFormattedDateTimeNow(); const sales = getStoredSales();
  const newInvoiceId = 'INV-' + (sales.length + 1);
  const deviceNamesCombined = currentSaleInvoiceCart.map(i => `${i.name} (عدد ${i.qty})`).join(' + ');
  const serialsCombined = currentSaleInvoiceCart.map(i => i.serial).join(', ');
  let totalQty = 0, totalCashPrice = 0;
  currentSaleInvoiceCart.forEach(i => { totalQty += i.qty; totalCashPrice += i.total; });

  if (saleType === 'cash') {
    sales.unshift({ id: newInvoiceId, date: dt.full, rawDate: dt.date, time: dt.time, customerName, customerPhone, deviceName: deviceNamesCombined, rawDeviceName: currentSaleInvoiceCart[0].name, serialNumber: serialsCombined, type: 'كاش', quantity: totalQty, unitPrice: totalCashPrice / totalQty, totalPrice: totalCashPrice, paidImmediately: totalCashPrice, contractId: null, items: [...currentSaleInvoiceCart] });
    setStoredSales(sales);
    logActionToActiveShift('sale', 'بيع كاش', `${customerName} (${deviceNamesCombined})`, totalCashPrice);
  } else {
    const math = calculateInstallmentMath(); const contracts = getStoredContracts();
    const existingClient = contracts.find(c => (c.customerPhone || '').toString().trim() === customerPhone.trim());
    const clientCodeToUse = existingClient?.clientCode || (contracts.length > 0 ? Math.max(...contracts.map(c => c.clientCode || 0)) + 1 : 1);
    const contractId = 'CNT-' + (contracts.length + 1);
    const startDateStr = document.getElementById('instStartDate')?.value || dt.date;
    const installmentsList = []; let d = new Date(startDateStr);
    for (let i = 1; i <= math.months; i++) { installmentsList.push({ number: i, dueDate: d.toISOString().split('T')[0], amount: math.monthlyAmount, status: 'قادم', paidDate: null, paidActual: 0 }); d.setMonth(d.getMonth() + 1); }
    contracts.unshift({ clientCode: clientCodeToUse, id: contractId, invoiceDate: dt.full, rawDate: dt.date, time: dt.time, customerName, customerPhone, nationalId: document.getElementById('saleCustomerNationalId')?.value.trim() || '--', guarantorName: document.getElementById('saleGuarantorName')?.value.trim() || '--', guarantorPhone: document.getElementById('saleGuarantorPhone')?.value.trim() || '--', guarantorNationalId: document.getElementById('saleGuarantorNationalId')?.value.trim() || '--', items: [...currentSaleInvoiceCart], deviceName: deviceNamesCombined, rawDeviceName: currentSaleInvoiceCart[0].name, serialNumber: serialsCombined, quantity: totalQty, cashPrice: math.cashPrice, downPayment: math.downPayment, months: math.months, interestRate: math.interestRate, interestAmount: math.interestAmount, totalWithInterest: math.grandTotalContract, monthlyAmount: math.monthlyAmount, paidAmount: math.downPayment, remainingAmount: math.totalRemainingWithInterest, startDate: startDateStr, installments: installmentsList });
    setStoredContracts(contracts);
    sales.unshift({ id: newInvoiceId, date: dt.full, rawDate: dt.date, time: dt.time, customerName, customerPhone, deviceName: deviceNamesCombined, rawDeviceName: currentSaleInvoiceCart[0].name, serialNumber: serialsCombined, type: 'تقسيط', quantity: totalQty, unitPrice: math.cashPrice / totalQty, totalPrice: math.grandTotalContract, paidImmediately: math.downPayment, contractId, items: [...currentSaleInvoiceCart] });
    setStoredSales(sales);
    logActionToActiveShift('sale', 'بيع تقسيط (مقدم)', `${customerName} (${deviceNamesCombined})`, math.downPayment);
  }
  closeModal('newSaleModal'); clearSaleModalFields();
  renderDashboard(); renderInventoryTable(); renderInstallmentsTable(); renderSalesTable(); renderCustomersDirectory();
  showToast(`تم حفظ الفاتورة (${newInvoiceId}) بنجاح`, 'success');
}

function viewSingleInvoiceDetails(saleId) {
  currentViewedSaleIdForPrint = saleId;
  const sale = getStoredSales().find(s => s.id === saleId); if (!sale) return;
  document.getElementById('vsimInvoiceId').innerText = `#${sale.id}`;
  document.getElementById('vsimClientMeta').innerText = `العميل: ${sale.customerName} | الهاتف: ${sale.customerPhone} | النوع: ${sale.type}`;
  document.getElementById('vsimGrandTotal').innerText = `${(sale.totalPrice || 0).toLocaleString()} ج.م`;
  document.getElementById('vsimItemsTbody').innerHTML = parseItemsFromRecord(sale).map(it => `<tr><td class="p-2 text-center font-bold">${it.qty}</td><td class="p-2 font-bold">${it.name}</td><td class="p-2 font-mono text-[11px]">${it.serial || sale.serialNumber || '--'}</td><td class="p-2">${(it.unitPrice || 0).toLocaleString()} ج.م</td><td class="p-2 font-bold text-emerald-600">${(it.total || (it.qty * it.unitPrice) || 0).toLocaleString()} ج.م</td></tr>`).join('');
  openModal('viewSingleInvoiceModal');
}

function openEditInvoiceModal(identifier) {
  requireOwnerAuth(() => {
    const sales = getStoredSales(); const contracts = getStoredContracts();
    const targetSale = sales.find(s => s.id === identifier || s.contractId === identifier);
    const targetContract = contracts.find(c => c.id === identifier || (targetSale && c.id === targetSale.contractId));
    if (!targetSale && !targetContract) return;
    currentEditingInvoiceId = targetSale ? targetSale.id : targetContract.id;
    document.getElementById('editInvoiceIdLabel').innerText = `#${currentEditingInvoiceId}`;
    document.getElementById('editCustomerNameInput').value = targetSale ? targetSale.customerName : targetContract.customerName;
    document.getElementById('editCustomerPhoneInput').value = targetSale ? targetSale.customerPhone : targetContract.customerPhone;
    document.getElementById('editSerialInput').value = targetSale ? targetSale.serialNumber : targetContract.serialNumber;
    document.getElementById('editDeviceRawNameInput').value = targetContract ? targetContract.rawDeviceName : (targetSale.rawDeviceName || '');
    const qty = targetSale ? (targetSale.quantity || 1) : (targetContract.quantity || 1);
    const unitPrice = targetSale?.unitPrice || ((targetContract ? targetContract.cashPrice : targetSale.totalPrice) / qty);
    document.getElementById('editQuantityInput').value = qty; document.getElementById('editUnitPriceInput').value = unitPrice;
    const instBox = document.getElementById('editInstallmentBox');
    if (targetContract) {
      instBox.classList.remove('hidden');
      document.getElementById('editDownPaymentInput').value = targetContract.downPayment || 0;
      document.getElementById('editInterestRateInput').value = targetContract.interestRate || 35;
      document.getElementById('editMonthsInput').value = targetContract.months || 10;
    } else instBox.classList.add('hidden');
    calculateEditInvoiceMath(); openModal('editSaleInvoiceModal');
  });
}

function calculateEditInvoiceMath() {
  const qty = parseInt(document.getElementById('editQuantityInput')?.value) || 1;
  const unitPrice = parseFloat(document.getElementById('editUnitPriceInput')?.value) || 0;
  const cashTotal = qty * unitPrice;
  document.getElementById('editCashTotalInput').value = cashTotal;
  if (!document.getElementById('editInstallmentBox')?.classList.contains('hidden')) {
    const downPayment = parseFloat(document.getElementById('editDownPaymentInput')?.value) || 0;
    const interestRate = parseFloat(document.getElementById('editInterestRateInput')?.value) || 0;
    const months = parseInt(document.getElementById('editMonthsInput')?.value) || 10;
    const remainingBase = Math.max(0, cashTotal - downPayment);
    const interestAmount = Math.round(remainingBase * (interestRate / 100));
    document.getElementById('editCalculatedInterest').innerText = `${interestAmount.toLocaleString()} ج`;
    document.getElementById('editCalculatedTotal').innerText = `${(downPayment + remainingBase + interestAmount).toLocaleString()} ج`;
    document.getElementById('editCalculatedMonthly').innerText = `${(months > 0 ? Math.round((remainingBase + interestAmount) / months) : 0).toLocaleString()} ج`;
  }
}

function handleSaveInvoiceEdits() {
  const sales = getStoredSales(); const contracts = getStoredContracts();
  const targetSale = sales.find(s => s.id === currentEditingInvoiceId || s.contractId === currentEditingInvoiceId);
  const targetContract = contracts.find(c => c.id === currentEditingInvoiceId || (targetSale && c.id === targetSale.contractId));
  const newCustName = document.getElementById('editCustomerNameInput').value.trim();
  const newCustPhone = document.getElementById('editCustomerPhoneInput').value.trim();
  const newQty = parseInt(document.getElementById('editQuantityInput').value) || 1;
  const newUnitPrice = parseFloat(document.getElementById('editUnitPriceInput').value) || 0;
  const newCashTotal = newQty * newUnitPrice;
  const rawDevice = document.getElementById('editDeviceRawNameInput').value;
  if (targetContract) {
    const downPayment = parseFloat(document.getElementById('editDownPaymentInput').value) || 0;
    const interestRate = parseFloat(document.getElementById('editInterestRateInput').value) || 0;
    const months = parseInt(document.getElementById('editMonthsInput').value) || 10;
    const remainingBase = Math.max(0, newCashTotal - downPayment);
    const interestAmount = Math.round(remainingBase * (interestRate / 100));
    const grandTotalContract = downPayment + remainingBase + interestAmount;
    Object.assign(targetContract, { customerName: newCustName, customerPhone: newCustPhone, quantity: newQty, deviceName: `${rawDevice} (عدد ${newQty})`, rawDeviceName: rawDevice, cashPrice: newCashTotal, downPayment, interestRate, interestAmount, months, totalWithInterest: grandTotalContract, monthlyAmount: months > 0 ? Math.round((remainingBase + interestAmount) / months) : 0, remainingAmount: Math.max(0, grandTotalContract - targetContract.paidAmount) });
  }
  if (targetSale) {
    Object.assign(targetSale, { customerName: newCustName, customerPhone: newCustPhone, quantity: newQty, unitPrice: newUnitPrice, deviceName: `${rawDevice} (عدد ${newQty})`, rawDeviceName: rawDevice, totalPrice: targetSale.type === 'كاش' ? newCashTotal : (targetContract ? targetContract.totalWithInterest : targetSale.totalPrice), paidImmediately: targetSale.type === 'كاش' ? newCashTotal : (targetContract ? targetContract.downPayment : targetSale.paidImmediately) });
  }
  setStoredContracts(contracts); setStoredSales(sales);
  closeModal('editSaleInvoiceModal'); renderDashboard(); renderInstallmentsTable(); renderSalesTable(); renderInventoryTable();
  showToast('تم حفظ التعديلات بنجاح.', 'success');
}

// =================== الموردين والمخزن والمصاريف والواتساب ===================
function renderSuppliersTable() {
  const suppliers = getDetailedSuppliers(); const listContainer = document.getElementById('suppliersMasterList'); if (!listContainer) return;
  listContainer.innerHTML = ''; document.getElementById('suppliersCountBadge').innerText = `${suppliers.length} مورد`;
  if (suppliers.length === 0) { listContainer.innerHTML = '<p class="text-xs text-slate-500 text-center py-4">لا يوجد موردين بعد.</p>'; document.getElementById('supplierDetailContainer').innerHTML = ''; return; }
  if (!selectedSupplierId || !suppliers.find(s => s.id === selectedSupplierId)) selectedSupplierId = suppliers[0].id;
  suppliers.forEach(sup => {
    let totalBill = 0, totalPaid = 0; (sup.items || []).forEach(it => { totalBill += (parseFloat(it.total) || 0); totalPaid += (parseFloat(it.paid) || 0); });
    const remaining = Math.max(0, totalBill - totalPaid);
    listContainer.innerHTML += `<div onclick="selectSupplierProfile('${sup.id}')" class="p-3 rounded-2xl cursor-pointer border transition ${sup.id === selectedSupplierId ? 'bg-purple-100 dark:bg-purple-950/40 border-purple-500' : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800'}"><div class="flex justify-between items-start"><h4 class="font-bold text-xs truncate">${sup.name}</h4><span class="text-[9px] px-1.5 py-0.5 rounded font-bold ${remaining > 0 ? 'bg-rose-100 text-rose-600' : 'bg-emerald-100 text-emerald-600'}">${remaining > 0 ? remaining.toLocaleString() + ' ج' : 'خالص ✔'}</span></div><p class="text-[10px] text-slate-400 mt-1">${sup.phone}</p></div>`;
  });
  renderSelectedSupplierDetails();
}
function selectSupplierProfile(supId) { selectedSupplierId = supId; renderSuppliersTable(); }
function renderSelectedSupplierDetails() {
  const sup = getDetailedSuppliers().find(s => s.id === selectedSupplierId); const container = document.getElementById('supplierDetailContainer'); if (!container || !sup) return;
  let grandTotal = 0, grandPaid = 0;
  const rowsHtml = (sup.items || []).map(it => { grandTotal += (parseFloat(it.total) || 0); grandPaid += (parseFloat(it.paid) || 0); return `<tr><td class="p-2.5 font-mono text-xs">${it.date || '--'}</td><td class="p-2.5 font-bold">${it.name}</td><td class="p-2.5 text-center font-bold">${it.qty}</td><td class="p-2.5">${(parseFloat(it.unitPrice) || 0).toLocaleString()} ج</td><td class="p-2.5 font-bold">${(parseFloat(it.total) || 0).toLocaleString()} ج</td><td class="p-2.5 text-emerald-600 font-bold">${(parseFloat(it.paid) || 0).toLocaleString()} ج</td><td class="p-2.5 text-rose-500 font-bold">${Math.max(0, (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0)).toLocaleString()} ج</td><td class="p-2.5 text-center"><button onclick="deleteSupplierItem('${sup.id}', '${it.id}')" class="text-rose-500"><i class="fa-solid fa-trash-can"></i></button></td></tr>`; }).join('');
  container.innerHTML = `<div class="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-wrap justify-between items-center gap-2"><div><h3 class="text-base font-black">${sup.name}</h3><p class="text-xs text-slate-500">هاتف: ${sup.phone} | متبقي له: <b class="text-rose-500">${Math.max(0, grandTotal - grandPaid).toLocaleString()} ج</b></p></div><div class="flex gap-2"><button onclick="openAddShipmentModal('${sup.id}')" class="px-3 py-1.5 bg-purple-600 text-white rounded-xl text-xs font-bold">تنزيل توريد</button><button onclick="paySupplierPrompt('${sup.id}')" class="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold">سداد دفعة</button></div></div><div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl"><table class="w-full text-right text-xs"><thead class="bg-slate-100 dark:bg-slate-900"><tr><th class="p-2.5">التاريخ</th><th class="p-2.5">الصنف</th><th class="p-2.5 text-center">العدد</th><th class="p-2.5">سعر الشراء</th><th class="p-2.5">الإجمالي</th><th class="p-2.5">المدفوع</th><th class="p-2.5">المتبقي</th><th class="p-2.5 text-center">حذف</th></tr></thead><tbody class="divide-y divide-slate-200 dark:divide-slate-800">${rowsHtml || '<tr><td colspan="8" class="p-6 text-center text-slate-400">لا توجد أصناف موردة بعد.</td></tr>'}</tbody></table></div>`;
}
function handleCreateSupplierProfile() {
  const name = document.getElementById('newSupNameInput').value.trim(); const phone = document.getElementById('newSupPhoneInput').value.trim(); const address = document.getElementById('newSupAddressInput').value.trim();
  if (!name || !phone) { alert('يرجى كتابة الاسم ورقم الهاتف.'); return; }
  const suppliers = getDetailedSuppliers(); const newSup = { id: 'SUP-' + (suppliers.length + 1), name, phone, address, items: [] };
  suppliers.push(newSup); setDetailedSuppliers(suppliers); selectedSupplierId = newSup.id;
  closeModal('addNewSupplierProfileModal'); renderSuppliersTable(); alert(`تمت إضافة المورد (${name}) بنجاح.`);
}
function openAddShipmentModal(supId) { selectedSupplierId = supId; document.getElementById('shipmentSupplierName').innerText = getDetailedSuppliers().find(s => s.id === supId)?.name || '--'; currentSupplierShipmentCart = []; renderSupplierCartTbody(); document.getElementById('supplierCartDateInput').value = getFormattedDateTimeNow().date; document.getElementById('supplierCartPaidInput').value = '0'; openModal('addSupplierShipmentModal'); }
function addItemToSupplierCart() {
  const name = document.getElementById('shipItemNameInput').value.trim(); const barcode = document.getElementById('shipItemBarcodeInput').value.trim(); const qty = parseInt(document.getElementById('shipItemQtyInput').value) || 1; const unitPrice = parseFloat(document.getElementById('shipItemPriceInput').value) || 0;
  if (!name || unitPrice <= 0 || qty <= 0) { alert('يرجى إدخال اسم الصنف والكمية وسعر الشراء.'); return; }
  currentSupplierShipmentCart.push({ id: 'ITM-' + Date.now() + '-' + Math.floor(Math.random() * 1000), name, barcode: barcode || ('BAR-' + Date.now().toString().slice(-6)), qty, unitPrice, total: qty * unitPrice });
  document.getElementById('shipItemNameInput').value = ''; document.getElementById('shipItemBarcodeInput').value = ''; document.getElementById('shipItemQtyInput').value = '1'; document.getElementById('shipItemPriceInput').value = '';
  renderSupplierCartTbody();
}
function renderSupplierCartTbody() {
  const tbody = document.getElementById('supplierCartTbody'); if (!tbody) return; tbody.innerHTML = ''; let grandTotal = 0;
  currentSupplierShipmentCart.forEach((item, idx) => { grandTotal += item.total; tbody.innerHTML += `<tr><td class="p-2 font-bold">${item.name}</td><td class="p-2 font-mono text-xs">${item.barcode}</td><td class="p-2 text-center font-bold">${item.qty}</td><td class="p-2">${item.unitPrice.toLocaleString()} ج</td><td class="p-2 font-bold">${item.total.toLocaleString()} ج</td><td class="p-2 text-center"><button onclick="removeSupplierCartItem(${idx})" class="text-rose-500"><i class="fa-solid fa-xmark"></i></button></td></tr>`; });
  if (currentSupplierShipmentCart.length === 0) tbody.innerHTML = '<tr><td colspan="6" class="p-3 text-center text-slate-400">الفاتورة فارغة.</td></tr>';
  document.getElementById('supplierCartGrandTotal').innerText = `${grandTotal.toLocaleString()} ج.م`;
}
function removeSupplierCartItem(idx) { currentSupplierShipmentCart.splice(idx, 1); renderSupplierCartTbody(); }
function handleSaveMultiItemSupplierInvoice() {
  if (currentSupplierShipmentCart.length === 0) { alert('يرجى إضافة صنف واحد على الأقل.'); return; }
  const suppliers = getDetailedSuppliers(); const sup = suppliers.find(s => s.id === selectedSupplierId); if (!sup) return;
  const date = document.getElementById('supplierCartDateInput').value || getFormattedDateTimeNow().date;
  const paidNow = parseFloat(document.getElementById('supplierCartPaidInput').value) || 0;
  let paidToDistribute = paidNow;
  const itemsSummary = currentSupplierShipmentCart.map(i => `${i.name} (${i.qty})`).join(' + ');
  currentSupplierShipmentCart.forEach(it => {
    const itemPaid = paidToDistribute > 0 ? Math.min(it.total, paidToDistribute) : 0;
    paidToDistribute -= itemPaid;
    sup.items = sup.items || [];
    sup.items.push({ id: it.id, date, name: it.name, barcode: it.barcode, qty: it.qty, unitPrice: it.unitPrice, total: it.total, paid: itemPaid, remaining: it.total - itemPaid });
  });
  setDetailedSuppliers(suppliers);
  logActionToActiveShift('supplier', 'توريد مخزن', `من المورد: ${sup.name} [${itemsSummary}]`, paidNow);
  closeModal('addSupplierShipmentModal'); currentSupplierShipmentCart = [];
  renderSuppliersTable(); renderInventoryTable(); renderDashboard();
  alert('تم اعتماد فاتورة التوريد وإدخال البضاعة للمخزن بنجاح.');
}
function deleteSupplierItem(supId, itemId) {
  requireOwnerAuth(() => {
    const suppliers = getDetailedSuppliers(); const sup = suppliers.find(s => s.id === supId);
    if (sup) { sup.items = sup.items.filter(it => it.id !== itemId); setDetailedSuppliers(suppliers); renderSuppliersTable(); renderInventoryTable(); renderDashboard(); showToast('تم حذف الصنف بنجاح', 'success'); }
  });
}
function paySupplierPrompt(supId) {
  const suppliers = getDetailedSuppliers(); const sup = suppliers.find(s => s.id === supId); if (!sup) return;
  const amt = prompt(`أدخل المبلغ المسدد للمورد (${sup.name}):`);
  if (amt && !isNaN(amt) && parseFloat(amt) > 0) {
    let toPay = parseFloat(amt); const originalAmt = toPay;
    for (let it of (sup.items || [])) {
      if (toPay <= 0) break;
      const rem = (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0);
      if (rem > 0) { const p = Math.min(rem, toPay); it.paid = (parseFloat(it.paid) || 0) + p; it.remaining = Math.max(0, (parseFloat(it.total) || 0) - it.paid); toPay -= p; }
    }
    setDetailedSuppliers(suppliers); logActionToActiveShift('supplier', 'سداد لمورد', `دفعة للمورد: ${sup.name}`, originalAmt);
    renderSuppliersTable(); renderDashboard(); alert('تم تسجيل السداد للمورد بنجاح.');
  }
}

function renderInventoryTable() {
  const inventory = buildDynamicInventory(); const tbody = document.getElementById('inventoryTableBody'); if (!tbody) return;
  const q = (document.getElementById('inventorySearchInput')?.value || '').trim().toLowerCase();
  const filtered = q ? inventory.filter(item => String(item.name || '').toLowerCase().includes(q) || String(item.barcode || '').toLowerCase().includes(q) || String(item.supplierName || '').toLowerCase().includes(q)) : inventory;
  if (filtered.length === 0) { tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-slate-500">${inventory.length === 0 ? 'المخزن فارغ حالياً.' : 'لا توجد أصناف مطابقة للبحث.'}</td></tr>`; return; }
  const listToRender = (!q && !showAllInventoryRows) ? filtered.slice(0, 50) : filtered;
  tbody.innerHTML = listToRender.map(item => {
    const qtyBadge = item.currentQty <= 0 ? `<span class="px-2 py-0.5 rounded-full bg-rose-100 text-rose-600 font-bold text-[10px]">نفذ تماماً (0) 🛑</span>` : (item.currentQty <= 3 ? `<span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-700 font-extrabold text-[11px]">⚠️ نواقص (${item.currentQty})</span>` : `<span class="font-black text-emerald-600 text-base">${item.currentQty}</span>`);
    const safeName = String(item.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    return `<tr><td class="p-2.5 font-bold">${item.name}</td><td class="p-2.5 font-mono text-xs">${item.barcode || '--'}</td><td class="p-2.5 text-purple-600 font-semibold">${item.supplierName}</td><td class="p-2.5 text-center">${qtyBadge}</td><td class="p-2.5">${item.buyPrice.toLocaleString()} ج</td><td class="p-2.5 font-bold text-emerald-600"><input type="number" id="cash_price_input_${item.itemId}" value="${item.cashPrice}" class="w-24 bg-slate-50 dark:bg-[#090d16] border border-slate-300 dark:border-slate-700 rounded-lg p-1 text-xs font-bold text-center"></td><td class="p-2.5 text-center"><button onclick="updateItemSellingPrice('${safeName}', '${item.itemId}')" class="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-xs font-bold">تحديث 🔒</button></td></tr>`;
  }).join('');
}

function updateItemSellingPrice(itemName, itemId) {
  requireOwnerAuth(() => {
    const newPrice = parseFloat(document.getElementById(`cash_price_input_${itemId}`)?.value);
    if (isNaN(newPrice) || newPrice <= 0) { alert('يرجى إدخال سعر بيع كاش صحيح.'); return; }
    const sellingPrices = getSellingPrices(); sellingPrices[itemName] = newPrice; setSellingPrices(sellingPrices);
    renderInventoryTable(); showToast(`تم تحديث سعر البيع الكاش لصنف (${itemName}) إلى ${newPrice.toLocaleString()} ج.م`, 'success');
  });
}

function exportInventoryToExcel() {
  const ws = XLSX.utils.json_to_sheet(buildDynamicInventory().map(i => ({ "اسم الجهاز": i.name, "الباركود": i.barcode, "المورد": i.supplierName, "الكمية الحالية": i.currentQty, "سعر الشراء (ج.م)": i.buyPrice, "سعر الكاش (ج.م)": i.cashPrice, "إجمالي قيمة المخزون": i.currentQty * i.buyPrice })));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "جرد المخزن");
  XLSX.writeFile(wb, `جرد_مخزن_أولاد_العبد_${getFormattedDateTimeNow().date}.xlsx`);
}

function renderAnnualReportsView() {
  const year = document.getElementById('annualReportYearSelect')?.value || '2026';
  const searchTxt = (document.getElementById('annualReportSearchInput')?.value || '').trim().toLowerCase();
  const productMap = {}; const monthlyTotals = Array(13).fill(0); const monthlyRevenueTotals = Array(13).fill(0);
  let totalRev = 0, totalPcs = 0;
  getStoredSales().forEach(sale => {
    if (!sale.date || !sale.date.startsWith(year)) return;
    const m = parseInt(sale.date.split('-')[1], 10); if (isNaN(m) || m < 1 || m > 12) return;
    const rawName = sale.rawDeviceName || (sale.deviceName ? sale.deviceName.split(' (عدد')[0] : 'جهاز');
    const qty = parseInt(sale.quantity) || 1; const tot = parseFloat(sale.totalPrice) || 0;
    if (!productMap[rawName]) productMap[rawName] = { name: rawName, monthly: Array(13).fill(0), totalQty: 0, totalRevenue: 0 };
    productMap[rawName].monthly[m] += qty; productMap[rawName].totalQty += qty; productMap[rawName].totalRevenue += tot;
    monthlyTotals[m] += qty; monthlyRevenueTotals[m] += tot; totalRev += tot; totalPcs += qty;
  });
  document.getElementById('annualTotalRevenueVal').innerText = `${totalRev.toLocaleString()} ج.م`;
  document.getElementById('annualTotalPiecesVal').innerText = `${totalPcs.toLocaleString()} قطعة`;
  const filtered = Object.values(productMap).filter(p => !searchTxt || p.name.toLowerCase().includes(searchTxt));
  const tbody = document.getElementById('annualReportTableBody');
  tbody.innerHTML = filtered.length ? filtered.map(p => `<tr><td class="p-2.5 text-right font-bold sticky right-0 bg-white dark:bg-[#0c1222]">${p.name}</td>${Array.from({length:12}, (_,i)=>i+1).map(m=>`<td class="p-2 font-bold">${p.monthly[m]||'-'}</td>`).join('')}<td class="p-2.5 font-bold text-blue-600">${p.totalQty}</td><td class="p-2.5 font-bold text-emerald-600">${p.totalRevenue.toLocaleString()} ج</td></tr>`).join('') : `<tr><td colspan="15" class="p-6 text-center text-slate-500">لا توجد مبيعات مسجلة في سنة ${year}.</td></tr>`;
}

function exportAnnualReportToExcel() {
  const year = document.getElementById('annualReportYearSelect')?.value || '2026';
  const map = {};
  getStoredSales().forEach(sale => {
    if (!sale.date || !sale.date.startsWith(year)) return;
    const m = parseInt(sale.date.split('-')[1], 10); const name = sale.rawDeviceName || 'جهاز'; const qty = parseInt(sale.quantity) || 1;
    if (!map[name]) map[name] = { "اسم الجهاز": name, "إجمالي القطع": 0, "إجمالي المبيعات": 0 };
    map[name][`ش ${m}`] = (map[name][`ش ${m}`] || 0) + qty; map[name]["إجمالي القطع"] += qty; map[name]["إجمالي المبيعات"] += (parseFloat(sale.totalPrice) || 0);
  });
  const ws = XLSX.utils.json_to_sheet(Object.values(map)); const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, `تقرير_${year}`);
  XLSX.writeFile(wb, `تقرير_مبيعات_أولاد_العبد_${year}.xlsx`);
}

function renderExpensesTable() {
  const expenses = getStoredExpenses(); const tbody = document.getElementById('expensesTableBody'); if (!tbody) return;
  tbody.innerHTML = expenses.length ? expenses.map(exp => `<tr><td class="p-2.5 font-mono text-xs">${exp.date}</td><td class="p-2.5 font-bold">${exp.title}</td><td class="p-2.5">${exp.category}</td><td class="p-2.5 text-rose-600 font-black">${(parseFloat(exp.amount) || 0).toLocaleString()} ج.م</td><td class="p-2.5 text-slate-400">${exp.notes || '--'}</td><td class="p-2.5 text-center"><button onclick="deleteExpense('${exp.id}')" class="text-rose-500"><i class="fa-solid fa-trash-can"></i></button></td></tr>`).join('') : '<tr><td colspan="6" class="p-6 text-center text-slate-500">لا توجد مصاريف مسجلة.</td></tr>';
}
function handleSaveExpense() {
  const title = document.getElementById('expenseTitleInput').value.trim(); const amount = parseFloat(document.getElementById('expenseAmountInput').value); const category = document.getElementById('expenseCategorySelect').value; const dt = getFormattedDateTimeNow(); const dateInput = document.getElementById('expenseDateInput').value; const notes = document.getElementById('expenseNotesInput').value.trim();
  if (!title || isNaN(amount) || amount <= 0) { alert('يرجى كتابة بند المصروف والمبلغ بشكل صحيح.'); return; }
  const expenses = getStoredExpenses();
  expenses.unshift({ id: 'EXP-' + Date.now(), title, amount, category, date: dateInput ? `${dateInput} (${dt.time})` : dt.full, notes });
  setStoredExpenses(expenses); logActionToActiveShift('expense', 'مصروف / نولون', `${title} (${category})`, amount);
  closeModal('addExpenseModal'); document.getElementById('expenseTitleInput').value = ''; document.getElementById('expenseAmountInput').value = ''; document.getElementById('expenseNotesInput').value = '';
  renderExpensesTable(); renderDashboard(); showToast(`تم تسجيل وخصم المصروف (${amount.toLocaleString()} ج.م) بنجاح`, 'success');
}
function deleteExpense(id) {
  requireOwnerAuth(() => {
    setStoredExpenses(getStoredExpenses().filter(e => e.id !== id));
    renderExpensesTable(); renderDashboard(); showToast('تم حذف المصروف بنجاح', 'success');
  });
}

function getAllUniqueCustomers() {
  const map = {}; let seq = 1;
  getStoredSales().forEach(s => { const ph = (s.customerPhone || '').toString().trim(); if (!ph) return; if (!map[ph]) map[ph] = { code: seq++, name: s.customerName || 'عميل', phone: ph, types: new Set(), totalSpent: 0 }; map[ph].types.add(s.type || 'كاش'); map[ph].totalSpent += (parseFloat(s.totalPrice) || 0); });
  getStoredContracts().forEach(c => { const ph = (c.customerPhone || '').toString().trim(); if (!ph) return; if (!map[ph]) map[ph] = { code: c.clientCode || seq++, name: c.customerName || 'عميل', phone: ph, types: new Set(), totalSpent: 0 }; map[ph].types.add('تقسيط'); });
  return Object.values(map);
}
function renderCustomersDirectory() {
  const tbody = document.getElementById('customersDirectoryTableBody'); if (!tbody) return;
  const q = (document.getElementById('customersSearchInput')?.value || '').trim().toLowerCase();
  const list = getAllUniqueCustomers().filter(c => c.name.toLowerCase().includes(q) || c.phone.includes(q));
  tbody.innerHTML = list.length ? list.map(c => `<tr><td class="p-2.5 text-center"><input type="checkbox" ${selectedBulkCustomersSet.has(c.phone) ? 'checked' : ''} onchange="toggleCustomerBulkSelection('${c.phone}', this.checked)" class="w-4 h-4 accent-emerald-600 rounded cursor-pointer"></td><td class="p-2.5 font-mono font-bold text-blue-600">#${c.code}</td><td class="p-2.5 font-bold">${c.name}</td><td class="p-2.5 font-mono" dir="ltr">${c.phone}</td><td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">${Array.from(c.types).join(' + ')}</span></td><td class="p-2.5 font-bold text-emerald-600">${c.totalSpent.toLocaleString()} ج.م</td><td class="p-2.5 text-center"><button onclick="sendSinglePromoWhatsApp('${c.phone}', '${c.name.replace(/'/g, "\\'")}')" class="px-2.5 py-1 bg-emerald-600 text-white rounded-xl text-xs font-bold"><i class="fa-brands fa-whatsapp"></i> إرسال</button></td></tr>`).join('') : '<tr><td colspan="7" class="p-6 text-center text-slate-500">لا يوجد عملاء مسجلون.</td></tr>';
  updateBulkSelectionBadge();
}
function toggleCustomerBulkSelection(phone, checked) { if (checked) selectedBulkCustomersSet.add(phone); else selectedBulkCustomersSet.delete(phone); updateBulkSelectionBadge(); }
function selectAllVisibleCustomers(checked) {
  const q = (document.getElementById('customersSearchInput')?.value || '').trim().toLowerCase();
  getAllUniqueCustomers().filter(c => c.name.toLowerCase().includes(q) || c.phone.includes(q)).forEach(c => { if (checked) selectedBulkCustomersSet.add(c.phone); else selectedBulkCustomersSet.delete(c.phone); });
  renderCustomersDirectory();
}
function updateBulkSelectionBadge() { const badge = document.getElementById('selectedCustomersCountBadge'); if (badge) badge.innerText = selectedBulkCustomersSet.size; }
function getPromoMessageTemplate() { return localStorage.getItem(STORAGE_KEY_PROMO_TEMPLATE) || `أهلاً بك يا فندم في *معرض أولاد العبد للأجهزة الكهربائية* 🌟\n\nيسعدنا إبلاغك بأحدث عروضنا وأقوى أنظمة الكاش والتقسيط المريحة على جميع الأجهزة المنزلية والكهربائية.\n\nللحجز أو الاستفسار تواصل معنا الآن 📲`; }
function openBroadcastPromoModal() { document.getElementById('promoCustomMessageInput').value = getPromoMessageTemplate(); openModal('broadcastPromoModal'); }
function saveAndApplyPromoMessage() { localStorage.setItem(STORAGE_KEY_PROMO_TEMPLATE, document.getElementById('promoCustomMessageInput').value.trim() || getPromoMessageTemplate()); closeModal('broadcastPromoModal'); showToast('تم حفظ نص العرض الترويجي بنجاح', 'success'); }
function buildWhatsAppUrl(phone, text) { let clean = (phone || '').toString().replace(/\D/g, ''); if (clean.startsWith('01') && clean.length === 11) clean = '2' + clean; return `https://wa.me/${clean}?text=${encodeURIComponent(text)}`; }
function sendSinglePromoWhatsApp(phone, name) { window.open(buildWhatsAppUrl(phone, `أهلاً ${name} 🌸\n\n${getPromoMessageTemplate()}`), '_blank'); }
function startBulkWhatsAppCampaign() {
  const all = getAllUniqueCustomers(); bulkWhatsAppQueueList = all.filter(c => selectedBulkCustomersSet.has(c.phone));
  if (bulkWhatsAppQueueList.length === 0) { alert('يرجى تحديد عميل واحد على الأقل من القائمة.'); return; }
  bulkWhatsAppCurrentIndex = 0; updateBulkQueueModalUI(); openModal('bulkWhatsAppQueueModal');
}
function updateBulkQueueModalUI() {
  if (bulkWhatsAppCurrentIndex >= bulkWhatsAppQueueList.length) { closeModal('bulkWhatsAppQueueModal'); showToast('تم إتمام الحملة الترويجية بنجاح 🎉', 'success'); return; }
  const cur = bulkWhatsAppQueueList[bulkWhatsAppCurrentIndex]; const total = bulkWhatsAppQueueList.length;
  document.getElementById('bulkWaProgressText').innerText = `${bulkWhatsAppCurrentIndex + 1} من ${total}`;
  document.getElementById('bulkWaProgressBar').style.width = `${Math.round(((bulkWhatsAppCurrentIndex + 1) / total) * 100)}%`;
  document.getElementById('bulkWaCurrentName').innerText = cur.name; document.getElementById('bulkWaCurrentPhone').innerText = cur.phone;
  document.getElementById('bulkWaPreviewMsg').innerText = `أهلاً ${cur.name} 🌸\n\n${getPromoMessageTemplate()}`;
}
function sendCurrentAndAdvanceBulkQueue() { const cur = bulkWhatsAppQueueList[bulkWhatsAppCurrentIndex]; window.open(buildWhatsAppUrl(cur.phone, `أهلاً ${cur.name} 🌸\n\n${getPromoMessageTemplate()}`), '_blank'); bulkWhatsAppCurrentIndex++; updateBulkQueueModalUI(); }
function skipCurrentInBulkQueue() { bulkWhatsAppCurrentIndex++; updateBulkQueueModalUI(); }

function openChooseWhatsAppModal(contractId) { currentContractForWhatsApp = getStoredContracts().find(c => c.id === contractId); if (!currentContractForWhatsApp) return; document.getElementById('waModalCustomerName').innerText = currentContractForWhatsApp.customerName; openModal('chooseWhatsAppTemplateModal'); }
function executeSendWhatsAppTemplate(templateType) {
  const cnt = currentContractForWhatsApp; if (!cnt) return;
  const inst = (cnt.installments || []).find(i => i.status !== 'مدفوع بالكامل');
  const amt = inst ? (inst.amount - (inst.paidActual || 0)) : cnt.monthlyAmount;
  const due = inst ? inst.dueDate : 'القادم';
  const msg = templateType === 'friendly' ? `أهلاً ${cnt.customerName} 🌸\nتذكير ودي بقسط (${cnt.deviceName}) بقيمة *${amt.toLocaleString()} ج.م* المستحق في *${due}*.\nمعرض أولاد العبد.` : (templateType === 'formal' ? `إشعار رسمي للعميل: *${cnt.customerName}*\nيرجى سداد القسط المستحق وقدره *${amt.toLocaleString()} ج.م* بتاريخ *${due}*.\nمعرض أولاد العبد.` : `إنذار نهائي للعميل: *${cnt.customerName}* والضامن: *${cnt.guarantorName}*\nالمبلغ المستحق *${amt.toLocaleString()} ج.م* المتبقي *${(cnt.remainingAmount||0).toLocaleString()} ج.م*.\nمعرض أولاد العبد.`);
  closeModal('chooseWhatsAppTemplateModal'); window.open(buildWhatsAppUrl(cnt.customerPhone, msg), '_blank');
}

function openDailyShiftModal() {
  let activeShift = getActiveShift(); if (!activeShift || activeShift.status !== 'open') activeShift = createFreshShiftObject();
  const salesCash = activeShift.directSalesCash || 0; const instCash = activeShift.installmentsCash || 0; const expenses = activeShift.expensesDeducted || 0; const netDrawer = salesCash + instCash - expenses;
  document.getElementById('shiftTodaySalesCash').innerText = `${salesCash.toLocaleString()} ج`;
  document.getElementById('shiftTodayInstCash').innerText = `${instCash.toLocaleString()} ج`;
  document.getElementById('shiftTodayExpenses').innerText = `${expenses.toLocaleString()} ج`;
  document.getElementById('shiftNetDrawerCash').innerText = `${netDrawer.toLocaleString()} ج.م`;
  const logs = activeShift.logs || []; document.getElementById('activeShiftLogsCount').innerText = logs.length;
  document.getElementById('activeShiftLogsPreview').innerHTML = logs.length ? logs.slice().reverse().map(l => `<div class="flex justify-between items-center text-[11px] bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800"><div><span class="font-bold text-cyan-600">[${l.time}]</span> <b class="mr-1">${l.type}</b>: ${l.desc}</div><b class="${l.type.includes('مصروف') ? 'text-rose-500' : 'text-emerald-600'}">${(l.amount || 0).toLocaleString()} ج</b></div>`).join('') : `<p class="text-center text-slate-400 py-3 text-xs">لا توجد حركات مسجلة في الوردية الحالية.</p>`;
  openModal('dailyShiftModal');
}
function closeDailyShiftAndArchive() {
  const activeShift = getActiveShift(); if (!activeShift || !(activeShift.logs || []).length) { localStorage.removeItem(STORAGE_KEY_ACTIVE_SHIFT); updateShiftButtonUI(); closeModal('dailyShiftModal'); showToast('تم إغلاق الوردية الفارغة.', 'success'); return; }
  const dt = getFormattedDateTimeNow(); const archive = getStoredShiftsArchive();
  archive.unshift({ ...activeShift, status: 'closed', closedAt: dt.full, netDrawer: (activeShift.directSalesCash || 0) + (activeShift.installmentsCash || 0) - (activeShift.expensesDeducted || 0) });
  setStoredShiftsArchive(archive); localStorage.removeItem(STORAGE_KEY_ACTIVE_SHIFT); updateShiftButtonUI();
  closeModal('dailyShiftModal'); renderShiftsArchive(); showToast(`تم إغلاق وحفظ الوردية (${activeShift.id}) بالأرشيف ✅`, 'success');
}
function renderShiftsArchive() {
  const archive = getStoredShiftsArchive(); const tbody = document.getElementById('shiftsArchiveTableBody'); if (!tbody) return;
  let totalNet = 0, totalExp = 0;
  archive.forEach(s => { totalNet += (s.netDrawer || 0); totalExp += (s.expensesDeducted || 0); });
  document.getElementById('archiveTotalNetCash').innerText = `${totalNet.toLocaleString()} ج.م`;
  document.getElementById('archiveTotalShiftsCount').innerText = `${archive.length} وردية`;
  document.getElementById('archiveTotalExpensesDeducted').innerText = `${totalExp.toLocaleString()} ج.م`;
  tbody.innerHTML = archive.length ? archive.map(s => `<tr><td class="p-2.5 font-mono font-bold text-blue-600">${s.id}</td><td class="p-2.5 text-xs">فتح: ${s.openedAt}<br>قفل: ${s.closedAt || '--'}</td><td class="p-2.5 font-bold text-emerald-600">${(s.directSalesCash || 0).toLocaleString()} ج</td><td class="p-2.5 font-bold text-emerald-600">${(s.installmentsCash || 0).toLocaleString()} ج</td><td class="p-2.5 font-bold text-rose-500">${(s.expensesDeducted || 0).toLocaleString()} ج</td><td class="p-2.5 font-black text-blue-700">${(s.netDrawer || 0).toLocaleString()} ج</td><td class="p-2.5 text-center space-x-1 space-x-reverse"><button onclick="viewShiftLogsModal('${s.id}')" class="px-2.5 py-1 bg-blue-600 text-white rounded-lg text-[10px] font-bold">الحركات (${(s.logs || []).length})</button><button onclick="deleteArchivedShift('${s.id}')" class="px-2 py-1 bg-rose-100 text-rose-600 rounded-lg text-[10px] font-bold"><i class="fa-solid fa-trash-can"></i></button></td></tr>`).join('') : '<tr><td colspan="7" class="p-6 text-center text-slate-500">لا توجد ورديات مقفلة في الأرشيف بعد.</td></tr>';
}
function viewShiftLogsModal(shiftId) {
  const shift = getStoredShiftsArchive().find(s => s.id === shiftId); if (!shift) return;
  document.getElementById('vslShiftIdLabel').innerText = shift.id;
  document.getElementById('vslShiftMetaLabel').innerText = `من: ${shift.openedAt} — إلى: ${shift.closedAt || '--'}`;
  document.getElementById('vslShiftLogsTbody').innerHTML = (shift.logs || []).length ? shift.logs.map(l => `<tr><td class="p-2 font-mono text-[11px]">${l.time}</td><td class="p-2 font-bold">${l.type}</td><td class="p-2">${l.desc}</td><td class="p-2 font-bold">${(l.amount || 0).toLocaleString()} ج</td></tr>`).join('') : '<tr><td colspan="4" class="p-4 text-center text-slate-400">لا توجد حركات مسجلة.</td></tr>';
  openModal('viewShiftLogsModal');
}
function deleteArchivedShift(shiftId) {
  requireOwnerAuth(() => {
    setStoredShiftsArchive(getStoredShiftsArchive().filter(s => s.id !== shiftId));
    renderShiftsArchive(); showToast('تم حذف الوردية من الأرشيف', 'success');
  });
}
function exportShiftsArchiveToExcel() {
  const archive = getStoredShiftsArchive(); if (!archive.length) { alert('لا توجد ورديات مقفلة لتصديرها.'); return; }
  const ws = XLSX.utils.json_to_sheet(archive.map(s => ({ "رقم الوردية": s.id, "فتح الوردية": s.openedAt, "قفل الوردية": s.closedAt || '', "كاش البيع المباشر": s.directSalesCash || 0, "تحصيل الأقساط": s.installmentsCash || 0, "المصاريف": s.expensesDeducted || 0, "الصافي الفعلي": s.netDrawer || 0 })));
  const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, "أرشيف_الورديات");
  XLSX.writeFile(wb, `أرشيف_ورديات_أولاد_العبد_${getFormattedDateTimeNow().date}.xlsx`);
}
function printDailyShiftReport() {
  const activeShift = getActiveShift() || createFreshShiftObject();
  const salesCash = activeShift.directSalesCash || 0; const instCash = activeShift.installmentsCash || 0; const expenses = activeShift.expensesDeducted || 0;
  windowPrintReceiptHTML(`<div style="text-align:center;font-size:13px;direction:rtl;"><h2>معرض أولاد العبد</h2><p>تقرير جرد وردية (${activeShift.id})</p><p>${getFormattedDateTimeNow().full}</p><hr><p>كاش البيع المباشر: <b>${salesCash.toLocaleString()} ج.م</b></p><p>أقساط محصلة: <b>${instCash.toLocaleString()} ج.م</b></p><p>مصاريف: <b>${expenses.toLocaleString()} ج.م</b></p><hr><p>الصافي الفعلي بالدرج: <b>${(salesCash + instCash - expenses).toLocaleString()} ج.م</b></p></div>`);
}
function printCurrentViewedSaleInvoice() {
  const sale = getStoredSales().find(s => s.id === currentViewedSaleIdForPrint); if (!sale) return;
  const rows = parseItemsFromRecord(sale).map(it => `<tr><td>${it.qty}</td><td>${it.name}</td><td>${(it.unitPrice || 0).toLocaleString()}</td><td>${(it.total || 0).toLocaleString()}</td></tr>`).join('');
  windowPrintReceiptHTML(`<div style="text-align:center;font-size:12px;direction:rtl;"><h2>معرض أولاد العبد</h2><p>فاتورة #${sale.id} (${sale.type})</p><p>العميل: ${sale.customerName} | ${sale.customerPhone}</p><p>${sale.date}</p><hr><table style="width:100%;font-size:11px;text-align:right;"><thead><tr><th>العدد</th><th>الصنف</th><th>السعر</th><th>الإجمالي</th></tr></thead><tbody>${rows}</tbody></table><hr><p>الإجمالي: <b>${(sale.totalPrice || 0).toLocaleString()} ج.م</b></p></div>`);
}
function windowPrintReceiptHTML(htmlContent) { const area = document.getElementById('printableReceiptArea'); area.innerHTML = htmlContent; area.classList.remove('hidden'); window.print(); area.classList.add('hidden'); }

function openBarcodeScanner(targetInputId) {
  currentTargetInputIdForScanner = targetInputId; openModal('barcodeScannerModal');
  if (!window.Html5Qrcode) { document.getElementById('scannerInstructionText').innerText = 'مكتبة الكاميرا غير محملة.'; return; }
  if (html5QrCodeScannerInstance) closeBarcodeScanner();
  html5QrCodeScannerInstance = new Html5Qrcode("barcode-scanner-box");
  html5QrCodeScannerInstance.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 220, height: 120 } }, (decodedText) => {
    const code = decodedText.trim(); closeBarcodeScanner();
    if (currentTargetInputIdForScanner === 'home_inquiry') handleHomeBarcodeInquiry(code);
    else { const inp = document.getElementById(currentTargetInputIdForScanner); if (inp) inp.value = code; }
  }).catch(() => { document.getElementById('scannerInstructionText').innerText = 'تعذر الوصول للكاميرا.'; });
}
function closeBarcodeScanner() {
  if (html5QrCodeScannerInstance) { html5QrCodeScannerInstance.stop().then(() => { html5QrCodeScannerInstance.clear(); html5QrCodeScannerInstance = null; }).catch(() => {}); }
  closeModal('barcodeScannerModal');
}
function handleHomeBarcodeInquiry(code) {
  const found = buildDynamicInventory().find(i => i.barcode === code || i.itemId === code);
  lastInquiredDeviceObject = found || null;
  document.getElementById('deviceInquiryResultContent').innerHTML = found ? `<div class="space-y-2 text-xs"><p>الصنف: <b>${found.name}</b></p><p>الرصيد: <b>${found.currentQty}</b></p><p>سعر الكاش: <b>${found.cashPrice.toLocaleString()} ج.م</b></p></div>` : `<p class="text-xs text-rose-500 text-center py-4">لم يتم العثور على صنف بالباركود (${code}).</p>`;
  openModal('deviceInquiryModal');
}
function proceedToSellInquiredDevice() {
  closeModal('deviceInquiryModal'); openModal('newSaleModal');
  if (lastInquiredDeviceObject) applyDeviceFromStock(lastInquiredDeviceObject.itemId);
}
