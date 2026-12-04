// ==========================================
// المحرك التشغيلي الشامل لمعرض أولاد العبد
// ==========================================

const STORAGE_KEY_DETAILED_SUPPLIERS = 'elabd_clean_suppliers_v6';
const STORAGE_KEY_SELLING_PRICES = 'elabd_clean_prices_v6';
const STORAGE_KEY_SALES = 'elabd_clean_sales_v6';
const STORAGE_KEY_CONTRACTS = 'elabd_clean_contracts_v6';
const STORAGE_KEY_EXPENSES = 'elabd_clean_expenses_v6';
const STORAGE_KEY_CURRENT_TAB = 'elabd_clean_tab_v6';
const STORAGE_KEY_SHIFTS_ARCHIVE = 'elabd_shifts_archive_v6';
const STORAGE_KEY_PROMO_TEMPLATE = 'elabd_promo_template_v6';

// مفاتيح الحماية، الخصوصية، والوردية النشطة
const STORAGE_KEY_OWNER_PASS = 'elabd_owner_password_v6';
const STORAGE_KEY_CASH_HIDDEN = 'elabd_cash_hidden_v6';
const STORAGE_KEY_ACTIVE_SHIFT = 'elabd_active_shift_v6';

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

// متغيرات حملة الواتساب الجماعية
let selectedBulkCustomersSet = new Set();
let bulkWhatsAppQueueList = [];
let bulkWhatsAppCurrentIndex = 0;

// =================== حماية المدير بالرقم السري ===================
function getOwnerPassword() {
  return localStorage.getItem(STORAGE_KEY_OWNER_PASS) || '1234';
}

function requireOwnerAuth(actionCallback) {
  const currentPass = getOwnerPassword();
  if (window.Swal) {
    Swal.fire({
      title: 'حماية المدير 🔒',
      text: 'أدخل الرقم السري للمتابعة (الحذف، التصفير، أو تعديل الأسعار):',
      input: 'password',
      inputPlaceholder: '••••',
      showCancelButton: true,
      confirmButtonText: 'تأكيد',
      cancelButtonText: 'إلغاء',
      confirmButtonColor: '#2563eb',
      background: document.documentElement.classList.contains('dark') ? '#111726' : '#ffffff',
      color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#1e293b',
      customClass: { popup: 'rounded-3xl border border-slate-700' }
    }).then((result) => {
      if (result.isConfirmed) {
        if (result.value === currentPass) {
          if (typeof actionCallback === 'function') actionCallback();
        } else {
          showToast('الرقم السري غير صحيح!', 'error');
        }
      }
    });
  } else {
    const entered = prompt('أدخل الرقم السري للمدير:');
    if (entered === currentPass && typeof actionCallback === 'function') actionCallback();
    else if (entered !== null) alert('الرقم السري غير صحيح!');
  }
}

function changeOwnerPasswordModal() {
  requireOwnerAuth(() => {
    if (window.Swal) {
      Swal.fire({
        title: 'تغيير الرقم السري 🔑',
        text: 'أدخل الرقم السري الجديد للمدير:',
        input: 'password',
        inputPlaceholder: 'الرقم السري الجديد',
        showCancelButton: true,
        confirmButtonText: 'حفظ الرقم الجديد',
        cancelButtonText: 'إلغاء',
        confirmButtonColor: '#16a34a',
        background: document.documentElement.classList.contains('dark') ? '#111726' : '#ffffff',
        color: document.documentElement.classList.contains('dark') ? '#ffffff' : '#1e293b',
        customClass: { popup: 'rounded-3xl border border-slate-700' }
      }).then((res) => {
        if (res.isConfirmed && res.value && res.value.trim().length >= 3) {
          localStorage.setItem(STORAGE_KEY_OWNER_PASS, res.value.trim());
          showToast('تم تغيير الرقم السري بنجاح ✅', 'success');
        } else if (res.isConfirmed) {
          showToast('يجب أن يتكون الرقم السري من 3 أرقام/حروف على الأقل', 'error');
        }
      });
    } else {
      const newPass = prompt('أدخل الرقم السري الجديد:');
      if (newPass && newPass.trim().length >= 3) {
        localStorage.setItem(STORAGE_KEY_OWNER_PASS, newPass.trim());
        alert('تم تغيير الرقم السري بنجاح.');
      }
    }
  });
}

// =================== إعادة تهيئة وتصفير جميع البيانات (محمي بالباسورد) ===================
function resetAllSystemDataProtected() {
  requireOwnerAuth(() => {
    const executeWipe = () => {
      if (typeof exportCurrentDatabaseToExcel === 'function') {
        exportCurrentDatabaseToExcel(false);
      }

      const savedPass = localStorage.getItem(STORAGE_KEY_OWNER_PASS);
      const savedTheme = localStorage.getItem('elabd_theme_mode');

      localStorage.clear();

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
      }).then((res) => {
        if (res.isConfirmed) executeWipe();
      });
    } else if (confirm('هل أنت متأكد من تصفير جميع بيانات البرنامج؟')) {
      executeWipe();
    }
  });
}

// =================== إخفاء وإظهار أرقام الصندوق (زر العين) ===================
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
    if (isHidden) {
      el.innerText = '••••••';
    } else if (el.dataset.realVal) {
      el.innerText = el.dataset.realVal;
    }
  });

  if (icon && text) {
    icon.className = isHidden ? 'fa-solid fa-eye text-cyan-400' : 'fa-solid fa-eye-slash';
    text.innerText = isHidden ? 'إظهار' : 'إخفاء';
  }
}

// =================== المظهر والإشعارات ===================
function initThemeMode() {
  applyTheme(localStorage.getItem('elabd_theme_mode') || 'dark');
}

function toggleThemeMode() {
  const isDark = document.documentElement.classList.contains('dark');
  const targetTheme = isDark ? 'light' : 'dark';
  applyTheme(targetTheme);
  localStorage.setItem('elabd_theme_mode', targetTheme);
}

function applyTheme(theme) {
  const html = document.documentElement;
  const statusText = document.getElementById('themeStatusText');
  const switchIcon = document.getElementById('themeSwitchIcon');
  const mobileBtn = document.getElementById('mobileThemeToggleBtn');

  if (theme === 'dark') {
    html.classList.add('dark');
    html.classList.remove('light');
    if (statusText) statusText.innerHTML = '<i class="fa-solid fa-moon text-indigo-400"></i> الوضع الليلي';
    if (switchIcon) switchIcon.innerText = '☀️';
    if (mobileBtn) mobileBtn.innerText = '🌙';
  } else {
    html.classList.remove('dark');
    html.classList.add('light');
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
      title: isError ? 'تنبيه' : 'تمت العملية',
      text: msg,
      icon: isError ? 'warning' : 'success',
      confirmButtonText: 'تمام',
      confirmButtonColor: '#2563eb',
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
  titleEl.innerText = title || (type === 'success' ? 'عملية ناجحة' : (type === 'error' ? 'تنبيه' : 'إشعار'));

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
  const suppliers = getDetailedSuppliers();
  let totalRemaining = 0;
  suppliers.forEach(sup => { (sup.items || []).forEach(it => { totalRemaining += Math.max(0, (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0)); }); });
  return totalRemaining;
}

function calculateTotalExpenses() {
  return getStoredExpenses().reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
}

let cachedInventoryResult = null;
let cachedInventoryKey = '';
let showAllInventoryRows = false;

function invalidateInventoryCache() {
  cachedInventoryResult = null;
  cachedInventoryKey = '';
}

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
  if (cachedInventoryResult && cachedInventoryKey === currentKey) {
    return cachedInventoryResult;
  }

  const suppliers = getDetailedSuppliers();
  const sales = getStoredSales();
  const sellingPrices = getSellingPrices();
  const inventoryMap = {};

  suppliers.forEach(sup => {
    (sup.items || []).forEach(it => {
      if (!inventoryMap[it.id]) {
        inventoryMap[it.id] = {
          itemId: it.id,
          barcode: it.barcode || ('BAR-' + it.id),
          name: it.name,
          supplierId: sup.id,
          supplierName: sup.name,
          supplyDate: it.date || '',
          buyPrice: parseFloat(it.unitPrice) || 0,
          initialQty: parseInt(it.qty) || 0,
          currentQty: parseInt(it.qty) || 0,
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

// =================== نظام الورديات المستقلة (تبدأ من الصفر عند كل تفعيل) ===================
function createFreshShiftObject() {
  const dt = getFormattedDateTimeNow();
  const archive = getStoredShiftsArchive();
  return {
    id: 'SHIFT-' + (archive.length + 1) + '-' + Date.now().toString().slice(-3),
    status: 'open',
    openedAt: dt.full,
    date: dt.date,
    directSalesCash: 0,
    installmentsCash: 0,
    expensesDeducted: 0,
    supplierPayments: 0,
    logs: []
  };
}

function getActiveShift() {
  try {
    const d = localStorage.getItem(STORAGE_KEY_ACTIVE_SHIFT);
    return d ? JSON.parse(d) : null;
  } catch (e) {
    return null;
  }
}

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
  if (!activeShift || activeShift.status !== 'open') {
    activeShift = createFreshShiftObject();
  }

  const val = parseFloat(amount) || 0;
  if (categoryKey === 'sale') activeShift.directSalesCash = (activeShift.directSalesCash || 0) + val;
  if (categoryKey === 'installment') activeShift.installmentsCash = (activeShift.installmentsCash || 0) + val;
  if (categoryKey === 'expense') activeShift.expensesDeducted = (activeShift.expensesDeducted || 0) + val;
  if (categoryKey === 'supplier') activeShift.supplierPayments = (activeShift.supplierPayments || 0) + val;

  const dt = getFormattedDateTimeNow();
  activeShift.logs.push({
    time: dt.time,
    type: actionLabel,
    desc: description,
    amount: val
  });

  localStorage.setItem(STORAGE_KEY_ACTIVE_SHIFT, JSON.stringify(activeShift));
  updateShiftButtonUI();
}

// =================== بدء التشغيل والتنقل ===================
window.addEventListener('DOMContentLoaded', () => {
  initThemeMode();
  updateShiftButtonUI();
  const dt = getFormattedDateTimeNow();
  const startDateInput = document.getElementById('instStartDate');
  if (startDateInput) startDateInput.value = dt.date;

  const expenseDate = document.getElementById('expenseDateInput');
  if (expenseDate) expenseDate.value = dt.date;

  const currentYearMonth = dt.date.substring(0, 7);
  const reportMonthInput = document.getElementById('selectedReportMonthInput');
  if (reportMonthInput && !reportMonthInput.value) reportMonthInput.value = currentYearMonth;

  const yearSelect = document.getElementById('annualReportYearSelect');
  if (yearSelect) yearSelect.value = dt.date.substring(0, 4);

  toggleInstallmentFields();
  switchView(localStorage.getItem(STORAGE_KEY_CURRENT_TAB) || 'dashboard');
});

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebarOverlay');
  if (!sb) return;
  const isClosed = sb.classList.contains('translate-x-full');
  sb.classList.toggle('translate-x-full', !isClosed);
  sb.classList.toggle('translate-x-0', isClosed);
  if (ov) ov.classList.toggle('hidden', !isClosed);
}

function switchView(viewName) {
  if (window.innerWidth < 768) {
    const sb = document.getElementById('sidebar');
    if (sb && !sb.classList.contains('translate-x-full')) toggleSidebar();
  }
  localStorage.setItem(STORAGE_KEY_CURRENT_TAB, viewName);

  ['dashboard', 'reports', 'suppliers', 'installments', 'inventory', 'sales', 'expenses', 'customers', 'shifts-archive'].forEach(v => {
    const section = document.getElementById(`view-${v}`);
    if (section) section.classList.add('hidden');
    const navBtn = document.getElementById(`nav-${v}`);
    if (navBtn) navBtn.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition';
  });

  const targetSection = document.getElementById(`view-${viewName}`);
  if (targetSection) targetSection.classList.remove('hidden');

  const activeBtn = document.getElementById(`nav-${viewName}`);
  if (activeBtn) activeBtn.className = 'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-600/20 dark:text-cyan-400 border border-blue-200 dark:border-blue-500/30 font-bold transition';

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

function openModal(id) {
  const el = document.getElementById(id);
  if (el) {
    el.classList.remove('hidden');
    if (id === 'newSaleModal') clearSaleModalFields();
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.add('hidden');
}

// =================== الرئيسية والتقارير ===================
function renderDashboard() {
  const sales = getStoredSales();
  const contracts = getStoredContracts();
  const inventory = buildDynamicInventory();
  const monthInput = document.getElementById('selectedReportMonthInput');
  const selectedMonthVal = (monthInput && monthInput.value) ? monthInput.value : new Date().toISOString().substring(0, 7);

  let cashCollectedVal = 0;
  let installmentsRemainingVal = 0;
  let grossProfitVal = 0;
  const salesCountMap = {};
  let filteredMonthPiecesCount = 0;

  sales.forEach(s => {
    cashCollectedVal += (parseFloat(s.paidImmediately) || 0);
    const qtySold = parseInt(s.quantity) || 1;
    const invItem = inventory.find(d => s.deviceName && (s.deviceName.includes(d.name) || d.name === s.rawDeviceName));
    if (invItem) grossProfitVal += Math.max(0, (parseFloat(s.totalPrice) || 0) - (invItem.buyPrice * qtySold));

    if (s.date && s.date.startsWith(selectedMonthVal)) {
      const cleanName = invItem ? invItem.name : (s.deviceName ? s.deviceName.split(' (عدد')[0] : 'صنف');
      filteredMonthPiecesCount += qtySold;
      salesCountMap[cleanName] = (salesCountMap[cleanName] || 0) + qtySold;
    }
  });

  contracts.forEach(cnt => {
    installmentsRemainingVal += (parseFloat(cnt.remainingAmount) || 0);
    (cnt.installments || []).forEach(inst => {
      if (inst.paidActual && inst.paidActual > 0) cashCollectedVal += parseFloat(inst.paidActual);
    });
  });

  const suppliers = getDetailedSuppliers();
  let totalPaidToSuppliers = 0;
  suppliers.forEach(sup => { (sup.items || []).forEach(it => { totalPaidToSuppliers += (parseFloat(it.paid) || 0); }); });

  const totalExpensesVal = calculateTotalExpenses();
  const netProfitVal = Math.max(0, grossProfitVal - totalExpensesVal);
  const suppliersDebtTotal = calculateAllSuppliersTotalRemaining();
  const netCashFlowVal = cashCollectedVal - (totalPaidToSuppliers + totalExpensesVal);

  const setSensitiveVal = (id, textVal, classNameStr = null) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.dataset.realVal = textVal;
    el.innerText = textVal;
    if (classNameStr) el.className = classNameStr;
  };

  setSensitiveVal(
    'dashTotalSalesVal',
    `${netCashFlowVal.toLocaleString()} ج.م`,
    netCashFlowVal >= 0 ? "text-3xl md:text-4xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight cash-sensitive-val" : "text-3xl md:text-4xl font-black text-rose-600 dark:text-rose-400 tracking-tight cash-sensitive-val"
  );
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
        dueTableBody.innerHTML += `
          <tr>
            <td class="p-2.5 font-bold text-slate-900 dark:text-white">${cnt.customerName}<br><span class="text-[10px] text-slate-500 dark:text-slate-400">${cnt.customerPhone}</span></td>
            <td class="p-2.5">${cnt.deviceName}</td>
            <td class="p-2.5 font-bold text-rose-600 dark:text-rose-400">${inst.dueDate}</td>
            <td class="p-2.5 font-black text-amber-600 dark:text-amber-300">
              ${remainingOnInst.toLocaleString()} ج.م
              ${inst.paidActual > 0 ? `<span class="block text-[9px] text-emerald-600 dark:text-emerald-400 font-normal">(سدد منها ${inst.paidActual.toLocaleString()} ج)</span>` : ''}
            </td>
            <td class="p-2.5 text-center space-x-1 space-x-reverse">
              <button onclick="openCollectInstallmentModal('${cnt.id}', ${inst.number})" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow">
                تحصيل 💰
              </button>
              <button onclick="openChooseWhatsAppModal('${cnt.id}')" class="px-2 py-1 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 rounded-lg text-[10px] font-bold">
                <i class="fa-brands fa-whatsapp"></i>
              </button>
            </td>
          </tr>
        `;
      }
    });
  });

  if (dueCount === 0) dueTableBody.innerHTML = `<tr><td colspan="5" class="p-4 text-center text-slate-500">لا توجد أقساط مستحقة للتحصيل 👏</td></tr>`;
  const badgeElem = document.getElementById('dueCountBadge');
  if (badgeElem) badgeElem.innerText = `${dueCount} عميل مستحق`;
}

function renderTopSellingProductsReport(salesCountMap, totalPiecesCount) {
  const container = document.getElementById('topSellingReportContainer');
  if (!container) return;
  container.innerHTML = '';
  const sorted = Object.keys(salesCountMap).map(n => ({ name: n, count: salesCountMap[n] })).sort((a, b) => b.count - a.count);

  if (sorted.length === 0) {
    container.innerHTML = `<p class="text-xs text-slate-500 text-center py-4">لم يتم تسجيل أي عمليات بيع هذا الشهر بعد.</p>`;
    return;
  }

  sorted.forEach((prod, idx) => {
    const percentage = totalPiecesCount > 0 ? Math.round((prod.count / totalPiecesCount) * 100) : 0;
    const isTop = idx === 0;
    container.innerHTML += `
      <div class="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl">
        <div class="flex justify-between items-center mb-1.5">
          <div class="flex items-center gap-2">
            <span class="w-5 h-5 rounded-lg flex items-center justify-center text-[10px] font-black ${isTop ? 'bg-amber-500/20 text-amber-500' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}">${idx + 1}</span>
            <span class="text-xs font-bold text-slate-900 dark:text-white">${prod.name}</span>
          </div>
          <div class="text-left">
            <b class="text-xs text-blue-600 dark:text-cyan-400 font-bold">${prod.count} قطع</b>
            <span class="text-[10px] text-slate-400 mr-1">(${percentage}%)</span>
          </div>
        </div>
        <div class="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
          <div class="h-full rounded-full ${isTop ? 'bg-amber-500' : 'bg-blue-600'}" style="width: ${percentage}%"></div>
        </div>
      </div>
    `;
  });
}

// =================== الأقساط وملفات العملاء ===================
function renderInstallmentsTable() {
  const contracts = getStoredContracts();
  const tbody = document.getElementById('installmentsContractsTableBody');
  if (!tbody) return;
  const searchInput = document.getElementById('searchInstallmentInput');
  const search = searchInput ? searchInput.value.trim().toLowerCase() : '';
  tbody.innerHTML = '';
  const clientsMap = {};

  contracts.forEach((cnt, idx) => {
    const phone = (cnt.customerPhone || '').toString().trim();
    if (!phone) return;
    if (!clientsMap[phone]) {
      clientsMap[phone] = {
        clientCode: cnt.clientCode || (idx + 1),
        customerName: cnt.customerName || 'عميل غير مسجل',
        customerPhone: phone,
        nationalId: cnt.nationalId || '--',
        guarantorName: cnt.guarantorName || '--',
        guarantorPhone: cnt.guarantorPhone || '--',
        invoices: [],
        totalGrand: 0,
        totalPaid: 0,
        totalRemaining: 0
      };
    }
    clientsMap[phone].invoices.push(cnt);
    clientsMap[phone].totalGrand += (parseFloat(cnt.totalWithInterest) || 0);
    clientsMap[phone].totalPaid += (parseFloat(cnt.paidAmount) || 0);
    clientsMap[phone].totalRemaining += (parseFloat(cnt.remainingAmount) || 0);
  });

  const clientsList = Object.values(clientsMap).filter(cl => {
    return (cl.clientCode || '').toString().toLowerCase().includes(search) ||
           (cl.customerName || '').toLowerCase().includes(search) ||
           (cl.customerPhone || '').includes(search) ||
           (cl.nationalId || '').toString().includes(search) ||
           (cl.guarantorName || '').toLowerCase().includes(search);
  });

  if (clientsList.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="p-6 text-center text-slate-500">لا يوجد عملاء أو أقساط مسجلة بعد.</td></tr>';
    return;
  }

  clientsList.forEach(cl => {
    tbody.innerHTML += `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition">
        <td class="p-2.5 text-center font-black text-blue-600 dark:text-cyan-400 font-mono text-sm">#${cl.clientCode}</td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white cursor-pointer hover:text-blue-500 transition" onclick="openCustomerProfileModal('${cl.customerPhone}')">
          <span class="flex items-center gap-2">
            <i class="fa-solid fa-folder-open text-amber-500 text-xs"></i>
            <span class="underline decoration-slate-400 dark:decoration-slate-700 underline-offset-4">${cl.customerName}</span>
          </span>
          <span class="text-[10px] text-slate-400 font-normal block mt-0.5">بطاقة: ${cl.nationalId}</span>
        </td>
        <td class="p-2.5">
          <b class="text-slate-700 dark:text-slate-200 text-xs">${cl.guarantorName}</b>
          <span class="text-[10px] text-slate-400 block">${cl.guarantorPhone}</span>
        </td>
        <td class="p-2.5 text-center font-bold text-blue-600 dark:text-cyan-300">
          <span class="px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300">${cl.invoices.length} فواتير</span>
        </td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">${cl.totalGrand.toLocaleString()} ج.م</td>
        <td class="p-2.5 font-bold text-emerald-600 dark:text-emerald-400">${cl.totalPaid.toLocaleString()} ج.م</td>
        <td class="p-2.5 font-bold text-rose-600 dark:text-rose-400">${cl.totalRemaining.toLocaleString()} ج.م</td>
        <td class="p-2.5 text-center">
          <a href="tel:${cl.customerPhone}" class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-slate-200 dark:border-slate-700 transition">
            <i class="fa-solid fa-phone text-xs"></i>
          </a>
        </td>
        <td class="p-2.5 text-center">
          <button onclick="openCustomerProfileModal('${cl.customerPhone}')" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 mx-auto shadow">
            <i class="fa-solid fa-eye"></i> فتح الملف
          </button>
        </td>
      </tr>
    `;
  });
}

function openCustomerProfileModal(phone, preferredInvoiceId = null) {
  activeCustomerPhoneForProfile = phone;
  const contracts = getStoredContracts().filter(c => (c.customerPhone || '').toString().trim() === phone.trim());
  if (contracts.length === 0) return;
  const firstCnt = contracts[0];

  const elCode = document.getElementById('cpModalClientCode');
  if (elCode) elCode.innerText = `كود: #${firstCnt.clientCode || 1}`;
  const elName = document.getElementById('cpModalCustomerName');
  if (elName) elName.innerText = firstCnt.customerName || '--';
  const elPhLink = document.getElementById('cpModalCustomerPhoneLink');
  if (elPhLink) { elPhLink.innerText = firstCnt.customerPhone || '--'; elPhLink.href = `tel:${firstCnt.customerPhone}`; }
  const elNat = document.getElementById('cpModalNationalId');
  if (elNat) elNat.innerText = firstCnt.nationalId || '--';
  const elG = document.getElementById('cpModalGuarantorDetails');
  if (elG) elG.innerHTML = `الاسم: <b>${firstCnt.guarantorName || '--'}</b> | الهاتف: <b>${firstCnt.guarantorPhone || '--'}</b> | الرقم القومي: <b>${firstCnt.guarantorNationalId || '--'}</b>`;

  let grandTotal = 0, grandPaid = 0, grandRemaining = 0;
  contracts.forEach(c => {
    grandTotal += (parseFloat(c.totalWithInterest) || 0);
    grandPaid += (parseFloat(c.paidAmount) || 0);
    grandRemaining += (parseFloat(c.remainingAmount) || 0);
  });

  const elGT = document.getElementById('cpModalGrandTotal');
  if (elGT) elGT.innerText = `${grandTotal.toLocaleString()} ج.م`;
  const elGP = document.getElementById('cpModalGrandPaid');
  if (elGP) elGP.innerText = `${grandPaid.toLocaleString()} ج.م`;
  const elGR = document.getElementById('cpModalGrandRemaining');
  if (elGR) elGR.innerText = `${grandRemaining.toLocaleString()} ج.م`;

  activeInvoiceIdInProfile = preferredInvoiceId || contracts[0].id;
  const tabsContainer = document.getElementById('cpModalInvoicesTabs');
  if (tabsContainer) {
    tabsContainer.innerHTML = '';
    contracts.forEach((cnt, idx) => {
      const isActive = cnt.id === activeInvoiceIdInProfile;
      const parsed = parseItemsFromRecord(cnt);
      tabsContainer.innerHTML += `
        <button onclick="selectInvoiceTabInProfile('${cnt.id}')" class="px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition flex items-center gap-1.5 ${isActive ? 'bg-blue-600 text-white shadow' : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800'}">
          <span>فاتورة #${idx + 1} (${parsed.length} أصناف)</span>
          <span class="text-[10px] opacity-80">(${cnt.remainingAmount <= 0 ? 'خالصة ✔' : (parseFloat(cnt.remainingAmount) || 0).toLocaleString() + ' ج'})</span>
        </button>
      `;
    });
  }
  renderActiveInvoiceDetailsInProfile();
  openModal('customerProfileModal');
}

function selectInvoiceTabInProfile(invoiceId) {
  activeInvoiceIdInProfile = invoiceId;
  openCustomerProfileModal(activeCustomerPhoneForProfile, invoiceId);
}

function openNewSaleForThisCustomer() {
  if (!activeCustomerPhoneForProfile) return;
  const contracts = getStoredContracts().filter(c => (c.customerPhone || '').toString().trim() === activeCustomerPhoneForProfile.trim());
  if (contracts.length === 0) return;
  const cl = contracts[0];

  closeModal('customerProfileModal');
  openModal('newSaleModal');

  const nameInput = document.getElementById('saleCustomerName');
  if (nameInput) nameInput.value = cl.customerName || '';
  const phoneInput = document.getElementById('saleCustomerPhone');
  if (phoneInput) phoneInput.value = cl.customerPhone || '';
  const natInput = document.getElementById('saleCustomerNationalId');
  if (natInput) natInput.value = cl.nationalId || '';
  const gName = document.getElementById('saleGuarantorName');
  if (gName) gName.value = cl.guarantorName || '';
  const gPhone = document.getElementById('saleGuarantorPhone');
  if (gPhone) gPhone.value = cl.guarantorPhone || '';
  const gNat = document.getElementById('saleGuarantorNationalId');
  if (gNat) gNat.value = cl.guarantorNationalId || '';
}

function renderActiveInvoiceDetailsInProfile() {
  const contracts = getStoredContracts();
  const cnt = contracts.find(c => c.id === activeInvoiceIdInProfile);
  const container = document.getElementById('cpModalSelectedInvoiceContainer');
  if (!container || !cnt) return;

  const purchasedItems = parseItemsFromRecord(cnt);
  const itemsTableRows = purchasedItems.map(item => `
    <tr>
      <td class="p-2 text-center font-black text-blue-600 dark:text-cyan-400 text-sm">${item.qty}</td>
      <td class="p-2 font-bold text-slate-900 dark:text-white">${item.name}</td>
      <td class="p-2 font-mono text-[11px] text-blue-500">${item.serial || cnt.serialNumber || '--'}</td>
      <td class="p-2 text-slate-600 dark:text-slate-300">${(item.unitPrice || 0).toLocaleString()} ج</td>
      <td class="p-2 font-bold text-emerald-600 dark:text-emerald-400">${(item.total || (item.qty * item.unitPrice) || 0).toLocaleString()} ج</td>
    </tr>
  `).join('');

  container.innerHTML = `
    <div class="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-4 space-y-3.5">
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-white dark:bg-slate-950/60">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="p-2 text-center">العدد</th>
              <th class="p-2">الصنف</th>
              <th class="p-2">السيريال</th>
              <th class="p-2">سعر الوحدة</th>
              <th class="p-2">الإجمالي</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
            ${itemsTableRows}
          </tbody>
        </table>
      </div>

      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 bg-white dark:bg-slate-950/40 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
        <div>
          <span>الإجمالي بالفوائد: <b class="text-slate-900 dark:text-white">${(cnt.totalWithInterest || 0).toLocaleString()} ج</b></span> | 
          <span>المحصل: <b class="text-emerald-600 dark:text-emerald-400">${(cnt.paidAmount || 0).toLocaleString()} ج</b></span> | 
          <span>المتبقي: <b class="text-rose-600 dark:text-rose-400 text-sm font-black">${(cnt.remainingAmount || 0).toLocaleString()} ج</b></span>
        </div>
        <div class="flex gap-2">
          <button onclick="openEditInvoiceModal('${cnt.id}')" class="px-3 py-1.5 bg-amber-500/10 text-amber-600 dark:text-amber-300 border border-amber-500/30 rounded-xl text-xs font-bold">
            <i class="fa-solid fa-pen-to-square"></i> تعديل
          </button>
          <button onclick="openChooseWhatsAppModal('${cnt.id}')" class="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow">
            <i class="fa-brands fa-whatsapp text-sm"></i> تذكير واتساب
          </button>
        </div>
      </div>

      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl max-h-56 custom-scrollbar">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-100 dark:bg-slate-950 text-slate-500 dark:text-slate-400 sticky top-0 border-b border-slate-200 dark:border-slate-800">
            <tr>
              <th class="p-2">رقم القسط</th>
              <th class="p-2">الاستحقاق</th>
              <th class="p-2">المبلغ</th>
              <th class="p-2">المسدد</th>
              <th class="p-2 text-rose-500">المتبقي</th>
              <th class="p-2">الحالة</th>
              <th class="p-2 text-center">إجراء</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
            ${(cnt.installments || []).map(inst => {
              const paidSoFar = inst.paidActual || 0;
              const remaining = Math.max(0, inst.amount - paidSoFar);
              const isDone = inst.status === 'مدفوع بالكامل';
              return `
                <tr>
                  <td class="p-2 font-bold text-slate-900 dark:text-white">#${inst.number}</td>
                  <td class="p-2">${inst.dueDate}</td>
                  <td class="p-2 font-bold">${inst.amount.toLocaleString()} ج</td>
                  <td class="p-2 text-emerald-600 dark:text-emerald-400 font-bold">${paidSoFar.toLocaleString()} ج</td>
                  <td class="p-2 text-rose-500 font-bold">${remaining.toLocaleString()} ج</td>
                  <td class="p-2"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${isDone ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400' : 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400'}">${inst.status}</span></td>
                  <td class="p-2 text-center space-x-1 space-x-reverse">
                    ${!isDone ? `
                      <button onclick="openCollectInstallmentModal('${cnt.id}', ${inst.number})" class="px-2.5 py-1 bg-emerald-600 text-white rounded text-[10px] font-bold shadow">
                        تحصيل 💰
                      </button>
                    ` : `
                      <button onclick="printInstallmentReceiptById('${cnt.id}', ${inst.number}, ${paidSoFar})" class="px-2 py-0.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded text-[10px]">
                        إيصال 🖨️
                      </button>
                    `}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function openCollectInstallmentModal(contractId, installmentNumber) {
  currentCollectingContractId = contractId;
  currentCollectingInstallmentNum = installmentNumber;
  const contracts = getStoredContracts();
  const cnt = contracts.find(c => c.id === contractId);
  if (!cnt) return;
  const inst = cnt.installments.find(i => i.number === installmentNumber);
  if (!inst) return;

  currentCollectingFullAmount = inst.amount;
  const alreadyPaid = inst.paidActual || 0;
  currentCollectingRemainingAmount = Math.max(0, inst.amount - alreadyPaid);

  const cNameElem = document.getElementById('colModalCustomerName');
  if (cNameElem) cNameElem.innerText = cnt.customerName;
  const descElem = document.getElementById('colModalInstallmentDesc');
  if (descElem) descElem.innerText = `فاتورة (${cnt.deviceName}) - القسط رقم (#${installmentNumber})`;
  const fullElem = document.getElementById('colModalFullAmount');
  if (fullElem) fullElem.innerText = `${currentCollectingFullAmount.toLocaleString()} ج.م`;
  const reqElem = document.getElementById('colModalRequiredAmount');
  if (reqElem) reqElem.innerText = `${currentCollectingRemainingAmount.toLocaleString()} ج.م`;

  const paidInput = document.getElementById('colModalPaidInput');
  if (paidInput) paidInput.value = currentCollectingRemainingAmount;

  updateCollectModalPreview();
  openModal('collectInstallmentModal');
}

function updateCollectModalPreview() {
  const paidInput = document.getElementById('colModalPaidInput');
  const paidVal = paidInput ? (parseFloat(paidInput.value) || 0) : 0;
  const diff = currentCollectingRemainingAmount - paidVal;
  const choiceBox = document.getElementById('colModalActionChoiceBox');
  const previewText = document.getElementById('colModalPreviewText');

  if (diff > 0) {
    if (choiceBox) choiceBox.classList.remove('hidden');
    if (previewText) previewText.innerHTML = `سيتم سداد <b>${paidVal.toLocaleString()} ج.م</b> ويبقى عجز <b>${diff.toLocaleString()} ج.م</b>.`;
  } else {
    if (choiceBox) choiceBox.classList.add('hidden');
    if (previewText) previewText.innerHTML = `سيتم إغلاق القسط كـ <b>مدفوع بالكامل ✔</b>.`;
  }
}

function confirmCollectInstallment() {
  if (!currentCollectingContractId || !currentCollectingInstallmentNum) return;
  const paidInput = document.getElementById('colModalPaidInput');
  const paidVal = paidInput ? parseFloat(paidInput.value) : 0;
  if (isNaN(paidVal) || paidVal <= 0) { alert('يرجى كتابة المبلغ المسدد بصورة صحيحة.'); return; }

  const contracts = getStoredContracts();
  const cnt = contracts.find(c => c.id === currentCollectingContractId);
  if (!cnt) return;

  const instIndex = cnt.installments.findIndex(i => i.number === currentCollectingInstallmentNum);
  if (instIndex === -1) return;
  const inst = cnt.installments[instIndex];
  const dt = getFormattedDateTimeNow();
  const diff = currentCollectingRemainingAmount - paidVal;

  inst.paidActual = (inst.paidActual || 0) + paidVal;

  if (diff === 0) {
    inst.status = 'مدفوع بالكامل';
    inst.paidDate = dt.date;
  } else if (diff > 0) {
    const checkedRadio = document.querySelector('input[name="partialActionType"]:checked');
    const actionType = checkedRadio ? checkedRadio.value : 'keep_open';
    if (actionType === 'keep_open') {
      inst.status = 'مدفوع جزئياً';
      inst.paidDate = dt.date;
    } else {
      inst.status = 'مدفوع بالكامل';
      inst.paidDate = dt.date;
      const nextInst = cnt.installments[instIndex + 1];
      if (nextInst) nextInst.amount += diff;
    }
  } else {
    inst.status = 'مدفوع بالكامل';
    inst.paidDate = dt.date;
    const nextInst = cnt.installments[instIndex + 1];
    if (nextInst) nextInst.amount = Math.max(0, nextInst.amount - Math.abs(diff));
  }

  cnt.paidAmount = (cnt.paidAmount || 0) + paidVal;
  cnt.remainingAmount = Math.max(0, cnt.totalWithInterest - cnt.paidAmount);

  setStoredContracts(contracts);
  
  logActionToActiveShift('installment', 'تحصيل قسط', `${cnt.customerName} (قسط #${currentCollectingInstallmentNum})`, paidVal);

  closeModal('collectInstallmentModal');
  renderDashboard();
  renderInstallmentsTable();
  if (activeCustomerPhoneForProfile) renderActiveInvoiceDetailsInProfile();

  if (window.Swal) {
    Swal.fire({
      title: 'تم تحصيل القسط بنجاح! 💰',
      html: `تم استلام مبلغ <b>${paidVal.toLocaleString()} ج.م</b> من العميل (${cnt.customerName}).<br>المتبقي عليه: <b>${cnt.remainingAmount.toLocaleString()} ج.م</b>`,
      icon: 'success',
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: 'إرسال إيصال واتساب 📱',
      denyButtonText: 'طباعة إيصال حراري 🖨️',
      cancelButtonText: 'تم',
      confirmButtonColor: '#16a34a',
      denyButtonColor: '#2563eb'
    }).then((result) => {
      if (result.isConfirmed) {
        sendInstantPaymentWhatsAppReceipt(cnt, currentCollectingInstallmentNum, paidVal);
      } else if (result.isDenied) {
        printInstallmentReceipt(cnt, currentCollectingInstallmentNum, paidVal, cnt.remainingAmount);
      }
    });
  } else {
    showToast(`تم تحصيل ${paidVal.toLocaleString()} ج.م بنجاح`, 'success');
  }
}

function sendInstantPaymentWhatsAppReceipt(contract, instNum, paidVal) {
  const cleanPhone = (contract.customerPhone || '').toString().replace(/[^0-9]/g, '');
  const dt = getFormattedDateTimeNow();
  const msg = 
`إيصال استلام نقدية وسداد قسط 🧾
معرض أولاد العبد للأجهزة الكهربائية والمنزلية 🏢

عناية السيد / ${contract.customerName} المحترم (كود: #${contract.clientCode || 1})
تم بحمد الله استلام وتسوية دفعة:
━━━━━━━━━━━━━━━━━━━
💵 المبلغ المسدد: ${paidVal.toLocaleString()} ج.م
📌 بيان السداد: القسط رقم (#${instNum})
📦 الأجهزة المشتراة: ${contract.deviceName}
📅 توقيت السداد: ${dt.full}
━━━━━━━━━━━━━━━━━━━
💰 إجمالي المتبقي لإغلاق حسابك: ${contract.remainingAmount.toLocaleString()} ج.م

شاكرين لحسن تعاونكم والتزامكم بمواعيد السداد 🌸`;

  window.open(`https://wa.me/2${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
}

function printInstallmentReceiptById(contractId, instNum, paidAmount) {
  const cnt = getStoredContracts().find(c => c.id === contractId);
  if (cnt) printInstallmentReceipt(cnt, instNum, paidAmount, cnt.remainingAmount);
}

function printInstallmentReceipt(contract, instNum, paidAmount, remainingOnContract) {
  const dt = getFormattedDateTimeNow();
  const html = `
    <div style="text-align: center; font-size: 13px; line-height: 1.5; direction: rtl;">
      <h2 style="margin: 0; font-size: 16px; font-weight: bold;">معرض أولاد العبد</h2>
      <p style="margin: 2px 0; font-size: 11px;">إيصال استلام وسداد قسط رسمي 🧾</p>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: right; font-size: 11px;">
        <p style="margin: 2px 0;"><b>كود العميل:</b> #${contract.clientCode || 1}</p>
        <p style="margin: 2px 0;"><b>اسم العميل:</b> ${contract.customerName}</p>
        <p style="margin: 2px 0;"><b>الوقت والتاريخ:</b> ${dt.full}</p>
        <p style="margin: 2px 0;"><b>الأجهزة:</b> ${contract.deviceName}</p>
      </div>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="padding: 6px 0; font-size: 14px; font-weight: bold;">
        <p style="margin: 3px 0;">المبلغ المستلم: <span style="font-size: 16px;">${paidAmount.toLocaleString()} ج.م</span></p>
        <p style="margin: 3px 0; font-size: 11px; font-weight: normal;">(سداد القسط رقم #${instNum})</p>
      </div>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: right; font-size: 11px;">
        <p style="margin: 2px 0;"><b>إجمالي المتبقي بالكامل طرفكم:</b> <span style="color: #dc2626; font-weight: bold;">${remainingOnContract.toLocaleString()} ج.م</span></p>
      </div>
      <div style="border-bottom: 1px dashed #666; margin: 10px 0;"></div>
      <p style="font-size: 10px; margin: 4px 0;">توقيع المستلم (الخزينة): ....................</p>
    </div>
  `;
  windowPrintReceiptHTML(html);
}

// =================== فواتير البيع والمبيعات ===================
function renderSalesTable() {
  const sales = getStoredSales();
  const tbody = document.getElementById('salesInvoicesTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (sales.length === 0) { tbody.innerHTML = '<tr><td colspan="8" class="p-6 text-center text-slate-500">لا توجد فواتير مبيعات مسجلة بعد.</td></tr>'; return; }

  sales.forEach(s => {
    tbody.innerHTML += `
      <tr>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white cursor-pointer hover:text-blue-500" onclick="viewSingleInvoiceDetails('${s.id}')">#${s.id}</td>
        <td class="p-2.5 text-slate-500 dark:text-slate-400 font-mono text-xs">${s.date}</td>
        <td class="p-2.5 font-bold">${s.customerName}<br><span class="text-[10px] text-slate-400 font-normal">${s.customerPhone}</span></td>
        <td class="p-2.5 cursor-pointer hover:underline" onclick="viewSingleInvoiceDetails('${s.id}')">${s.deviceName}</td>
        <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${s.type === 'كاش' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400'}">${s.type}</span></td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">${(parseFloat(s.totalPrice) || 0).toLocaleString()} ج.م</td>
        <td class="p-2.5 font-bold text-emerald-600 dark:text-emerald-400">${(parseFloat(s.paidImmediately) || 0).toLocaleString()} ج.م</td>
        <td class="p-2.5 text-center space-x-1 space-x-reverse">
          <button onclick="viewSingleInvoiceDetails('${s.id}')" class="px-2 py-1 bg-blue-100 dark:bg-blue-600/20 text-blue-700 dark:text-cyan-400 rounded-lg text-xs font-bold">عرض 📄</button>
          <button onclick="openEditInvoiceModal('${s.id}')" class="px-2 py-1 bg-amber-100 dark:bg-amber-600/20 text-amber-700 dark:text-amber-400 rounded-lg text-xs font-bold">تعديل ✏️</button>
        </td>
      </tr>
    `;
  });
}

function handleDeviceSearchInput(term) {
  const dropdown = document.getElementById('deviceSearchResultsList');
  if (!dropdown) return;
  const query = (term || '').trim().toLowerCase();
  const inventory = buildDynamicInventory();

  const matches = inventory.filter(dev => !query || dev.name.toLowerCase().includes(query) || (dev.barcode && dev.barcode.toLowerCase().includes(query)));

  if (matches.length === 0) {
    dropdown.innerHTML = `<div class="p-3 text-center text-slate-500 text-xs">لا يوجد صنف مطابق في المخزن.</div>`;
    dropdown.classList.remove('hidden');
    return;
  }

  const limitedMatches = matches.slice(0, 25);
  const rowsHtml = limitedMatches.map(item => {
    const isOut = item.currentQty <= 0;
    return `
      <div onclick="applyDeviceFromStock('${item.itemId}')" class="p-2.5 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-200 dark:border-slate-800 last:border-0 flex justify-between items-center transition">
        <div>
          <b class="text-xs text-slate-900 dark:text-white block">${item.name}</b>
          <span class="text-[10px] text-slate-500 dark:text-slate-400">المورد: ${item.supplierName}</span>
        </div>
        <div class="text-left">
          <span class="text-xs font-bold text-emerald-600 dark:text-emerald-400 block">${item.cashPrice.toLocaleString()} ج</span>
          <span class="text-[10px] font-bold ${isOut ? 'text-rose-500' : 'text-blue-600 dark:text-cyan-400'}">${isOut ? 'نفذت الكمية' : 'المتاح: ' + item.currentQty}</span>
        </div>
      </div>
    `;
  });
  if (matches.length > 25) {
    rowsHtml.push(`<div class="p-2 text-center text-[10px] text-slate-400 bg-slate-50 dark:bg-slate-900">يتم عرض أول 25 نتيجة من أصل ${matches.length} — اكتب اسم الجهاز لتضييق البحث</div>`);
  }
  dropdown.innerHTML = rowsHtml.join('');
  dropdown.classList.remove('hidden');
}

function applyDeviceFromStock(itemId) {
  const inventory = buildDynamicInventory();
  const item = inventory.find(i => i.itemId === itemId);
  if (!item) return;
  currentStrictSelectedDevice = item;

  const input = document.getElementById('saleDeviceInput');
  const dropdown = document.getElementById('deviceSearchResultsList');
  const priceInput = document.getElementById('saleItemPriceInput');
  const qtyInput = document.getElementById('saleItemQtyInput');
  const badge = document.getElementById('selectedDeviceBadge');

  if (input) input.value = item.name;
  if (dropdown) dropdown.classList.add('hidden');
  if (priceInput) priceInput.value = item.cashPrice;
  if (qtyInput) { qtyInput.max = item.currentQty; qtyInput.value = 1; }
  if (badge) badge.innerHTML = `<span class="text-emerald-600 dark:text-emerald-400 font-bold">✔ تم اختيار: (${item.name})</span> - الرصيد: <b>${item.currentQty}</b> قطع.`;
}

document.addEventListener('click', function(e) {
  const dropdown = document.getElementById('deviceSearchResultsList');
  const input = document.getElementById('saleDeviceInput');
  if (dropdown && !dropdown.contains(e.target) && e.target !== input) dropdown.classList.add('hidden');
});

function addItemToSaleCart() {
  const input = document.getElementById('saleDeviceInput');
  const devName = input ? input.value.trim() : '';
  const inventory = buildDynamicInventory();
  const matched = inventory.find(i => i.name.toLowerCase() === devName.toLowerCase()) || currentStrictSelectedDevice;

  if (!matched || matched.name !== devName) {
    alert('عفواً! يرجى اختيار الصنف من قائمة المخزن لضمان خصم الرصيد.');
    return;
  }

  const priceInput = document.getElementById('saleItemPriceInput');
  const unitPrice = priceInput ? (parseFloat(priceInput.value) || 0) : matched.cashPrice;
  const qtyInput = document.getElementById('saleItemQtyInput');
  const qty = qtyInput ? (parseInt(qtyInput.value) || 1) : 1;

  if (qty <= 0) {
    alert('يرجى تحديد كمية صحيحة.');
    return;
  }

  if (qty > matched.currentQty) {
    alert(`الكمية المطلوبة (${qty}) أكبر من رصيد المخزن المتوفر (${matched.currentQty}).`);
    return;
  }

  const serialInput = document.getElementById('saleItemSerialInput');
  const serial = (serialInput && serialInput.value.trim()) ? serialInput.value.trim() : 'SN-AUTO';

  currentSaleInvoiceCart.push({
    itemId: matched.itemId,
    name: matched.name,
    rawName: matched.name,
    qty,
    unitPrice,
    total: qty * unitPrice,
    serial
  });

  input.value = '';
  currentStrictSelectedDevice = null;
  if (priceInput) priceInput.value = '';
  if (serialInput) serialInput.value = '';
  const badge = document.getElementById('selectedDeviceBadge');
  if (badge) badge.innerHTML = '';
  renderSaleCartTbody();
}

function clearSaleModalFields() {
  currentSaleInvoiceCart = [];
  currentStrictSelectedDevice = null;
  ['saleCustomerName', 'saleCustomerPhone', 'saleCustomerNationalId', 'saleGuarantorName', 'saleGuarantorPhone', 'saleGuarantorNationalId', 'saleDeviceInput', 'saleItemPriceInput', 'saleItemSerialInput'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  const dpIn = document.getElementById('instDownPayment');
  if (dpIn) dpIn.value = '0';
  const mIn = document.getElementById('instMonths');
  if (mIn) mIn.value = '10';
  const irIn = document.getElementById('instInterestRate');
  if (irIn) irIn.value = '35';

  const badge = document.getElementById('selectedDeviceBadge');
  if (badge) badge.innerHTML = '';
  const typeSelect = document.getElementById('saleTypeSelect');
  if (typeSelect) typeSelect.value = 'cash';
  toggleInstallmentFields();
  renderSaleCartTbody();
}

function renderSaleCartTbody() {
  const tbody = document.getElementById('saleCartTbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  let grandTotal = 0;

  currentSaleInvoiceCart.forEach((item, idx) => {
    grandTotal += item.total;
    tbody.innerHTML += `
      <tr>
        <td class="p-2 font-bold text-slate-900 dark:text-white">${item.name}</td>
        <td class="p-2 font-mono text-blue-600 dark:text-cyan-300 text-xs">${item.serial}</td>
        <td class="p-2 text-center font-bold text-blue-600 dark:text-cyan-400">${item.qty}</td>
        <td class="p-2 text-slate-600 dark:text-slate-300">${item.unitPrice.toLocaleString()} ج</td>
        <td class="p-2 font-bold text-slate-900 dark:text-white">${item.total.toLocaleString()} ج</td>
        <td class="p-2 text-center">
          <button onclick="removeSaleCartItem(${idx})" class="text-rose-500 hover:text-rose-400"><i class="fa-solid fa-xmark"></i></button>
        </td>
      </tr>
    `;
  });

  if (currentSaleInvoiceCart.length === 0) tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400">السلة فارغة.</td></tr>';
  const grandDisplay = document.getElementById('saleCartGrandTotalDisplay');
  if (grandDisplay) grandDisplay.innerText = `${grandTotal.toLocaleString()} ج.م`;
  calculateInstallmentMath();
}

function removeSaleCartItem(idx) {
  currentSaleInvoiceCart.splice(idx, 1);
  renderSaleCartTbody();
}

function toggleInstallmentFields() {
  const typeSelect = document.getElementById('saleTypeSelect');
  if (!typeSelect) return;
  const isInstallment = typeSelect.value === 'installment';
  const installmentBox = document.getElementById('installmentFieldsBox');
  if (installmentBox) installmentBox.classList.toggle('hidden', !isInstallment);
  const guarantorBox = document.getElementById('guarantorAndNationalIdBox');
  if (guarantorBox) guarantorBox.classList.toggle('hidden', !isInstallment);
  if (isInstallment) calculateInstallmentMath();
}

function calculateInstallmentMath() {
  let cashTotal = 0;
  currentSaleInvoiceCart.forEach(it => cashTotal += it.total);
  const dpInput = document.getElementById('instDownPayment');
  const downPayment = dpInput ? (parseFloat(dpInput.value) || 0) : 0;
  const mInput = document.getElementById('instMonths');
  const months = mInput ? (parseInt(mInput.value) || 10) : 10;
  const irInput = document.getElementById('instInterestRate');
  const interestRate = irInput ? (parseFloat(irInput.value) || 0) : 0;

  const remainingBase = Math.max(0, cashTotal - downPayment);
  const interestAmount = Math.round(remainingBase * (interestRate / 100));
  const totalRemainingWithInterest = remainingBase + interestAmount;
  const grandTotalContract = downPayment + totalRemainingWithInterest;
  const monthlyAmount = months > 0 ? Math.round(totalRemainingWithInterest / months) : 0;

  const intValElem = document.getElementById('instCalculatedInterestVal');
  if (intValElem) intValElem.innerText = `${interestAmount.toLocaleString()} ج.م`;

  const totElem = document.getElementById('instCalculatedTotal');
  if (totElem) totElem.innerText = `${grandTotalContract.toLocaleString()} ج.م`;

  const moElem = document.getElementById('instCalculatedMonthly');
  if (moElem) moElem.innerText = `${monthlyAmount.toLocaleString()} ج / شهر`;

  return {
    cashPrice: cashTotal,
    downPayment,
    months,
    interestRate,
    interestAmount,
    grandTotalContract,
    monthlyAmount,
    totalRemainingWithInterest
  };
}

function handleSaveSaleInvoice() {
  if (currentSaleInvoiceCart.length === 0) { alert('يرجى إضافة جهاز واحد على الأقل للسلة.'); return; }
  const nameInput = document.getElementById('saleCustomerName');
  const phoneInput = document.getElementById('saleCustomerPhone');
  if (!nameInput || !phoneInput) return;
  const customerName = nameInput.value.trim();
  const customerPhone = phoneInput.value.trim();
  if (!customerName || !customerPhone) { alert('يرجى كتابة اسم العميل ورقم الهاتف.'); return; }

  const natIdInput = document.getElementById('saleCustomerNationalId');
  const nationalId = (natIdInput && natIdInput.value.trim()) ? natIdInput.value.trim() : '--';
  const gNameInput = document.getElementById('saleGuarantorName');
  const guarantorName = (gNameInput && gNameInput.value.trim()) ? gNameInput.value.trim() : '--';
  const gPhoneInput = document.getElementById('saleGuarantorPhone');
  const guarantorPhone = (gPhoneInput && gPhoneInput.value.trim()) ? gPhoneInput.value.trim() : '--';
  const gNatIdInput = document.getElementById('saleGuarantorNationalId');
  const guarantorNationalId = (gNatIdInput && gNatIdInput.value.trim()) ? gNatIdInput.value.trim() : '--';

  const typeSelect = document.getElementById('saleTypeSelect');
  const saleType = typeSelect ? typeSelect.value : 'cash';
  const dt = getFormattedDateTimeNow();
  const sales = getStoredSales();
  const newInvoiceId = 'INV-' + (sales.length + 1);

  const deviceNamesCombined = currentSaleInvoiceCart.map(i => `${i.name} (عدد ${i.qty})`).join(' + ');
  const serialsCombined = currentSaleInvoiceCart.map(i => i.serial).join(', ');
  let totalQty = 0;
  let totalCashPrice = 0;
  currentSaleInvoiceCart.forEach(i => { totalQty += i.qty; totalCashPrice += i.total; });

  if (saleType === 'cash') {
    const newSale = {
      id: newInvoiceId,
      date: dt.full,
      rawDate: dt.date,
      time: dt.time,
      customerName,
      customerPhone,
      nationalId: '--',
      guarantorName: '--',
      guarantorPhone: '--',
      guarantorNationalId: '--',
      deviceName: deviceNamesCombined,
      rawDeviceName: currentSaleInvoiceCart[0].name,
      serialNumber: serialsCombined,
      type: 'كاش',
      quantity: totalQty,
      unitPrice: totalCashPrice / totalQty,
      totalPrice: totalCashPrice,
      paidImmediately: totalCashPrice,
      contractId: null,
      items: [...currentSaleInvoiceCart]
    };
    sales.unshift(newSale);
    setStoredSales(sales);

    logActionToActiveShift('sale', 'بيع كاش', `${customerName} (${deviceNamesCombined})`, totalCashPrice);

    closeModal('newSaleModal');
    clearSaleModalFields();
    renderDashboard();
    renderInventoryTable();
    renderSalesTable();
    renderCustomersDirectory();
    showToast(`تم حفظ الفاتورة الكاش (${newInvoiceId}) بنجاح`, 'success');
  } else {
    const math = calculateInstallmentMath();
    const contracts = getStoredContracts();
    
    const existingClient = contracts.find(c => (c.customerPhone || '').toString().trim() === customerPhone.trim());
    const clientCodeToUse = existingClient && existingClient.clientCode ? existingClient.clientCode : (contracts.length > 0 ? (Math.max(...contracts.map(c => c.clientCode || 0)) + 1) : 1);

    const contractId = 'CNT-' + (contracts.length + 1);
    const stDateInput = document.getElementById('instStartDate');
    const startDateStr = (stDateInput && stDateInput.value) ? stDateInput.value : dt.date;

    const installmentsList = [];
    let currentMonthDate = new Date(startDateStr);
    for (let i = 1; i <= math.months; i++) {
      installmentsList.push({ number: i, dueDate: currentMonthDate.toISOString().split('T')[0], amount: math.monthlyAmount, status: 'قادم', paidDate: null, paidActual: 0 });
      currentMonthDate.setMonth(currentMonthDate.getMonth() + 1);
    }

    contracts.unshift({
      clientCode: clientCodeToUse,
      id: contractId,
      invoiceDate: dt.full,
      rawDate: dt.date,
      time: dt.time,
      customerName,
      customerPhone,
      nationalId: (nationalId !== '--') ? nationalId : (existingClient?.nationalId || '--'),
      guarantorName: (guarantorName !== '--') ? guarantorName : (existingClient?.guarantorName || '--'),
      guarantorPhone: (guarantorPhone !== '--') ? guarantorPhone : (existingClient?.guarantorPhone || '--'),
      guarantorNationalId: (guarantorNationalId !== '--') ? guarantorNationalId : (existingClient?.guarantorNationalId || '--'),
      items: [...currentSaleInvoiceCart],
      deviceName: deviceNamesCombined,
      rawDeviceName: currentSaleInvoiceCart[0].name,
      serialNumber: serialsCombined,
      quantity: totalQty,
      cashPrice: math.cashPrice,
      downPayment: math.downPayment,
      months: math.months,
      interestRate: math.interestRate,
      interestAmount: math.interestAmount,
      totalWithInterest: math.grandTotalContract,
      monthlyAmount: math.monthlyAmount,
      paidAmount: math.downPayment,
      remainingAmount: math.totalRemainingWithInterest,
      startDate: startDateStr,
      installments: installmentsList
    });
    setStoredContracts(contracts);

    sales.unshift({
      id: newInvoiceId,
      date: dt.full,
      rawDate: dt.date,
      time: dt.time,
      customerName,
      customerPhone,
      nationalId,
      guarantorName,
      guarantorPhone,
      guarantorNationalId,
      deviceName: deviceNamesCombined,
      rawDeviceName: currentSaleInvoiceCart[0].name,
      serialNumber: serialsCombined,
      type: 'تقسيط',
      quantity: totalQty,
      unitPrice: math.cashPrice / totalQty,
      totalPrice: math.grandTotalContract,
      paidImmediately: math.downPayment,
      contractId: contractId,
      items: [...currentSaleInvoiceCart]
    });
    setStoredSales(sales);

    logActionToActiveShift('sale', 'بيع تقسيط (مقدم)', `${customerName} (${deviceNamesCombined}) - إجمالي العقد ${math.grandTotalContract.toLocaleString()} ج`, math.downPayment);

    closeModal('newSaleModal');
    clearSaleModalFields();
    renderDashboard();
    renderInventoryTable();
    renderInstallmentsTable();
    renderSalesTable();
    renderCustomersDirectory();
    showToast(`تم حفظ عقد التقسيط للعميل (${customerName}) بنجاح`, 'success');
  }
}

function viewSingleInvoiceDetails(saleId) {
  currentViewedSaleIdForPrint = saleId;
  const sales = getStoredSales();
  const sale = sales.find(s => s.id === saleId);
  if (!sale) return;

  const idElem = document.getElementById('vsimInvoiceId');
  if (idElem) idElem.innerText = `#${sale.id}`;

  const metaElem = document.getElementById('vsimClientMeta');
  if (metaElem) metaElem.innerText = `العميل: ${sale.customerName} | الهاتف: ${sale.customerPhone} | النوع: ${sale.type}`;

  const grandElem = document.getElementById('vsimGrandTotal');
  if (grandElem) grandElem.innerText = `${(sale.totalPrice || 0).toLocaleString()} ج.م`;

  const items = parseItemsFromRecord(sale);
  const tbody = document.getElementById('vsimItemsTbody');
  if (tbody) {
    tbody.innerHTML = items.map(it => `
      <tr>
        <td class="p-2 text-center font-bold text-blue-600 dark:text-cyan-400">${it.qty}</td>
        <td class="p-2 font-bold text-slate-900 dark:text-white">${it.name}</td>
        <td class="p-2 font-mono text-[11px] text-blue-500">${it.serial || sale.serialNumber || '--'}</td>
        <td class="p-2 text-slate-600 dark:text-slate-300">${(it.unitPrice || 0).toLocaleString()} ج.م</td>
        <td class="p-2 font-bold text-emerald-600 dark:text-emerald-400">${(it.total || (it.qty * it.unitPrice) || 0).toLocaleString()} ج.م</td>
      </tr>
    `).join('');
  }
  openModal('viewSingleInvoiceModal');
}

function openEditInvoiceModal(identifier) {
  requireOwnerAuth(() => {
    const sales = getStoredSales();
    const contracts = getStoredContracts();
    let targetSale = sales.find(s => s.id === identifier || s.contractId === identifier);
    let targetContract = contracts.find(c => c.id === identifier || (targetSale && c.id === targetSale.contractId));
    if (!targetSale && !targetContract) return;

    currentEditingInvoiceId = targetSale ? targetSale.id : targetContract.id;
    const isInstallment = (targetSale && targetSale.type === 'تقسيط') || !!targetContract;

    const lbl = document.getElementById('editInvoiceIdLabel');
    if (lbl) lbl.innerText = `#${targetSale ? targetSale.id : targetContract.id}`;
    const nameIn = document.getElementById('editCustomerNameInput');
    if (nameIn) nameIn.value = targetSale ? targetSale.customerName : targetContract.customerName;
    const phoneIn = document.getElementById('editCustomerPhoneInput');
    if (phoneIn) phoneIn.value = targetSale ? targetSale.customerPhone : targetContract.customerPhone;
    const serIn = document.getElementById('editSerialInput');
    if (serIn) serIn.value = targetSale ? targetSale.serialNumber : targetContract.serialNumber;

    const rawDevice = targetContract ? targetContract.rawDeviceName : (targetSale.rawDeviceName || (targetSale.deviceName ? targetSale.deviceName.split(' (عدد')[0] : ''));
    const rawDevIn = document.getElementById('editDeviceRawNameInput');
    if (rawDevIn) rawDevIn.value = rawDevice;

    const qty = targetSale ? (targetSale.quantity || 1) : (targetContract.quantity || 1);
    const unitPrice = targetSale && targetSale.unitPrice ? targetSale.unitPrice : ((targetContract ? targetContract.cashPrice : targetSale.totalPrice) / qty);

    const qtyIn = document.getElementById('editQuantityInput');
    if (qtyIn) qtyIn.value = qty;
    const upIn = document.getElementById('editUnitPriceInput');
    if (upIn) upIn.value = unitPrice;

    const instBox = document.getElementById('editInstallmentBox');
    if (instBox) {
      if (isInstallment && targetContract) {
        instBox.classList.remove('hidden');
        const dpIn = document.getElementById('editDownPaymentInput');
        if (dpIn) dpIn.value = targetContract.downPayment || 0;
        const irIn = document.getElementById('editInterestRateInput');
        if (irIn) irIn.value = targetContract.interestRate || 35;
        const mIn = document.getElementById('editMonthsInput');
        if (mIn) mIn.value = targetContract.months || 10;
      } else {
        instBox.classList.add('hidden');
      }
    }
    calculateEditInvoiceMath();
    openModal('editSaleInvoiceModal');
  });
}

function calculateEditInvoiceMath() {
  const qtyIn = document.getElementById('editQuantityInput');
  const qty = qtyIn ? (parseInt(qtyIn.value) || 1) : 1;
  const upIn = document.getElementById('editUnitPriceInput');
  const unitPrice = upIn ? (parseFloat(upIn.value) || 0) : 0;
  const cashTotal = qty * unitPrice;

  const totIn = document.getElementById('editCashTotalInput');
  if (totIn) totIn.value = cashTotal;

  const instBox = document.getElementById('editInstallmentBox');
  if (instBox && !instBox.classList.contains('hidden')) {
    const dpIn = document.getElementById('editDownPaymentInput');
    const downPayment = dpIn ? (parseFloat(dpIn.value) || 0) : 0;
    const irIn = document.getElementById('editInterestRateInput');
    const interestRate = irIn ? (parseFloat(irIn.value) || 0) : 0;
    const mIn = document.getElementById('editMonthsInput');
    const months = mIn ? (parseInt(mIn.value) || 10) : 10;

    const remainingBase = Math.max(0, cashTotal - downPayment);
    const interestAmount = Math.round(remainingBase * (interestRate / 100));
    const grandTotalContract = downPayment + remainingBase + interestAmount;
    const monthlyAmount = months > 0 ? Math.round((remainingBase + interestAmount) / months) : 0;

    const cInt = document.getElementById('editCalculatedInterest');
    if (cInt) cInt.innerText = `${interestAmount.toLocaleString()} ج`;
    const cTot = document.getElementById('editCalculatedTotal');
    if (cTot) cTot.innerText = `${grandTotalContract.toLocaleString()} ج`;
    const cMo = document.getElementById('editCalculatedMonthly');
    if (cMo) cMo.innerText = `${monthlyAmount.toLocaleString()} ج`;
  }
}

function handleSaveInvoiceEdits() {
  const sales = getStoredSales();
  const contracts = getStoredContracts();
  let targetSale = sales.find(s => s.id === currentEditingInvoiceId || s.contractId === currentEditingInvoiceId);
  let targetContract = contracts.find(c => c.id === currentEditingInvoiceId || (targetSale && c.id === targetSale.contractId));

  const nameIn = document.getElementById('editCustomerNameInput');
  const phoneIn = document.getElementById('editCustomerPhoneInput');
  const serIn = document.getElementById('editSerialInput');
  const qtyIn = document.getElementById('editQuantityInput');
  const upIn = document.getElementById('editUnitPriceInput');
  const devIn = document.getElementById('editDeviceRawNameInput');

  if (!nameIn || !phoneIn || !qtyIn || !upIn) return;
  const newCustName = nameIn.value.trim();
  const newCustPhone = phoneIn.value.trim();
  const newSerial = serIn ? serIn.value.trim() : '';
  const newQty = parseInt(qtyIn.value) || 1;
  const newUnitPrice = parseFloat(upIn.value) || 0;
  const newCashTotal = newQty * newUnitPrice;
  const rawDevice = devIn ? devIn.value : '';
  const newDisplayName = `${rawDevice} (عدد ${newQty})`;

  if (!newCustName || !newCustPhone || newQty < 1 || newUnitPrice <= 0) { alert('يرجى التحقق من صحة البيانات.'); return; }

  if (targetContract) {
    const dpIn = document.getElementById('editDownPaymentInput');
    const downPayment = dpIn ? (parseFloat(dpIn.value) || 0) : 0;
    const irIn = document.getElementById('editInterestRateInput');
    const interestRate = irIn ? (parseFloat(irIn.value) || 0) : 0;
    const mIn = document.getElementById('editMonthsInput');
    const months = mIn ? (parseInt(mIn.value) || 10) : 10;

    const remainingBase = Math.max(0, newCashTotal - downPayment);
    const interestAmount = Math.round(remainingBase * (interestRate / 100));
    const grandTotalContract = downPayment + remainingBase + interestAmount;
    const monthlyAmount = months > 0 ? Math.round((remainingBase + interestAmount) / months) : 0;

    targetContract.customerName = newCustName;
    targetContract.customerPhone = newCustPhone;
    targetContract.serialNumber = newSerial;
    targetContract.quantity = newQty;
    targetContract.deviceName = newDisplayName;
    targetContract.rawDeviceName = rawDevice;
    targetContract.cashPrice = newCashTotal;
    targetContract.downPayment = downPayment;
    targetContract.interestRate = interestRate;
    targetContract.interestAmount = interestAmount;
    targetContract.months = months;
    targetContract.totalWithInterest = grandTotalContract;
    targetContract.monthlyAmount = monthlyAmount;
    targetContract.remainingAmount = Math.max(0, grandTotalContract - targetContract.paidAmount);
  }

  if (targetSale) {
    targetSale.customerName = newCustName;
    targetSale.customerPhone = newCustPhone;
    targetSale.serialNumber = newSerial;
    targetSale.quantity = newQty;
    targetSale.unitPrice = newUnitPrice;
    targetSale.deviceName = newDisplayName;
    targetSale.rawDeviceName = rawDevice;
    if (targetSale.type === 'كاش') {
      targetSale.totalPrice = newCashTotal;
      targetSale.paidImmediately = newCashTotal;
    } else if (targetContract) {
      targetSale.totalPrice = targetContract.totalWithInterest;
      targetSale.paidImmediately = targetContract.downPayment;
    }
  }

  setStoredContracts(contracts);
  setStoredSales(sales);
  closeModal('editSaleInvoiceModal');
  renderDashboard();
  renderInstallmentsTable();
  renderSalesTable();
  renderInventoryTable();
  showToast('تم حفظ التعديلات بنجاح.', 'success');
}

// =================== الموردين ===================
function renderSuppliersTable() {
  const suppliers = getDetailedSuppliers();
  const listContainer = document.getElementById('suppliersMasterList');
  if (!listContainer) return;
  listContainer.innerHTML = '';
  const detailContainer = document.getElementById('supplierDetailContainer');
  const badgeElem = document.getElementById('suppliersCountBadge');
  if (badgeElem) badgeElem.innerText = `${suppliers.length} مورد`;

  if (suppliers.length === 0) {
    listContainer.innerHTML = '<p class="text-xs text-slate-500 text-center py-4">لا يوجد موردين بعد.</p>';
    if (detailContainer) detailContainer.innerHTML = '<p class="text-xs text-slate-500 text-center py-10">اضغط (+ إضافة مورد جديد) للبدء.</p>';
    return;
  }

  if (!selectedSupplierId || !suppliers.find(s => s.id === selectedSupplierId)) selectedSupplierId = suppliers[0].id;

  suppliers.forEach(sup => {
    let totalBill = 0, totalPaid = 0;
    (sup.items || []).forEach(it => { totalBill += (parseFloat(it.total) || 0); totalPaid += (parseFloat(it.paid) || 0); });
    const remaining = Math.max(0, totalBill - totalPaid);
    const isSelected = sup.id === selectedSupplierId;

    listContainer.innerHTML += `
      <div onclick="selectSupplierProfile('${sup.id}')" class="p-3 rounded-2xl cursor-pointer border transition ${isSelected ? 'bg-purple-100 dark:bg-purple-950/40 border-purple-500' : 'bg-slate-50 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800'}">
        <div class="flex justify-between items-start">
          <h4 class="font-bold text-xs text-slate-900 dark:text-white truncate">${sup.name}</h4>
          <span class="text-[9px] px-1.5 py-0.5 rounded font-bold ${remaining > 0 ? 'bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400' : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'}">
            ${remaining > 0 ? remaining.toLocaleString() + ' ج' : 'خالص ✔'}
          </span>
        </div>
        <p class="text-[10px] text-slate-400 mt-1">${sup.phone}</p>
      </div>
    `;
  });
  renderSelectedSupplierDetails();
}

function selectSupplierProfile(supId) { selectedSupplierId = supId; renderSuppliersTable(); }

function renderSelectedSupplierDetails() {
  const suppliers = getDetailedSuppliers();
  const sup = suppliers.find(s => s.id === selectedSupplierId);
  const container = document.getElementById('supplierDetailContainer');
  if (!container || !sup) return;

  let grandTotal = 0, grandPaid = 0;
  let rowsHtml = '';
  (sup.items || []).forEach(it => {
    const itemTot = parseFloat(it.total) || 0;
    const itemPd = parseFloat(it.paid) || 0;
    grandTotal += itemTot; grandPaid += itemPd;
    rowsHtml += `
      <tr>
        <td class="p-2.5 text-slate-500 dark:text-slate-400 font-mono text-xs">${it.date || '--'}</td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">${it.name}</td>
        <td class="p-2.5 text-center font-bold text-blue-600 dark:text-cyan-400">${it.qty}</td>
        <td class="p-2.5">${(parseFloat(it.unitPrice) || 0).toLocaleString()} ج</td>
        <td class="p-2.5 font-bold">${itemTot.toLocaleString()} ج</td>
        <td class="p-2.5 text-emerald-600 dark:text-emerald-400 font-bold">${itemPd.toLocaleString()} ج</td>
        <td class="p-2.5 text-rose-600 dark:text-rose-400 font-bold">${Math.max(0, itemTot - itemPd).toLocaleString()} ج</td>
        <td class="p-2.5 text-center">
          <button onclick="deleteSupplierItem('${sup.id}', '${it.id}')" class="text-rose-500 hover:text-rose-400" title="حذف (يتطلب باسورد)"><i class="fa-solid fa-trash-can"></i></button>
        </td>
      </tr>
    `;
  });

  const grandRemaining = Math.max(0, grandTotal - grandPaid);
  container.innerHTML = `
    <div class="bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-4 rounded-2xl flex flex-wrap justify-between items-center gap-2">
      <div>
        <h3 class="text-base font-black text-slate-900 dark:text-white">${sup.name}</h3>
        <p class="text-xs text-slate-500 dark:text-slate-400">هاتف: ${sup.phone} ${sup.address ? '| العنوان: ' + sup.address : ''} | متبقي له: <b class="text-rose-500">${grandRemaining.toLocaleString()} ج</b></p>
      </div>
      <div class="flex gap-2">
        <button onclick="openAddShipmentModal('${sup.id}')" class="px-3 py-1.5 bg-purple-600 text-white rounded-xl text-xs font-bold shadow">
          <i class="fa-solid fa-boxes-packing"></i> تنزيل توريد
        </button>
        <button onclick="paySupplierPrompt('${sup.id}')" class="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow">
          <i class="fa-solid fa-hand-holding-dollar"></i> سداد دفعة
        </button>
      </div>
    </div>
    <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl">
      <table class="w-full text-right text-xs">
        <thead class="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400">
          <tr>
            <th class="p-2.5">التاريخ</th>
            <th class="p-2.5">الصنف</th>
            <th class="p-2.5 text-center">العدد</th>
            <th class="p-2.5">سعر الشراء</th>
            <th class="p-2.5">الإجمالي</th>
            <th class="p-2.5 text-emerald-600">المدفوع</th>
            <th class="p-2.5 text-rose-500">المتبقي</th>
            <th class="p-2.5 text-center">حذف</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
          ${rowsHtml || '<tr><td colspan="8" class="p-6 text-center text-slate-400">لا توجد أصناف موردة بعد.</td></tr>'}
        </tbody>
      </table>
    </div>
  `;
}

function handleCreateSupplierProfile() {
  const name = document.getElementById('newSupNameInput').value.trim();
  const phone = document.getElementById('newSupPhoneInput').value.trim();
  const address = document.getElementById('newSupAddressInput').value.trim();
  if (!name || !phone) { alert('يرجى كتابة الاسم ورقم الهاتف.'); return; }

  const suppliers = getDetailedSuppliers();
  const newSup = { id: 'SUP-' + (suppliers.length + 1), name, phone, address, items: [] };
  suppliers.push(newSup);
  setDetailedSuppliers(suppliers);
  selectedSupplierId = newSup.id;
  document.getElementById('newSupNameInput').value = '';
  document.getElementById('newSupPhoneInput').value = '';
  document.getElementById('newSupAddressInput').value = '';
  closeModal('addNewSupplierProfileModal');
  renderSuppliersTable();
  alert(`تمت إضافة المورد (${name}) بنجاح.`);
}

function openAddShipmentModal(supId) {
  selectedSupplierId = supId;
  const sup = getDetailedSuppliers().find(s => s.id === supId);
  const nameLbl = document.getElementById('shipmentSupplierName');
  if (nameLbl) nameLbl.innerText = sup ? sup.name : '--';

  currentSupplierShipmentCart = [];
  renderSupplierCartTbody();
  const dateInput = document.getElementById('supplierCartDateInput');
  if (dateInput) dateInput.value = getFormattedDateTimeNow().date;
  const paidInput = document.getElementById('supplierCartPaidInput');
  if (paidInput) paidInput.value = '0';
  openModal('addSupplierShipmentModal');
}

function addItemToSupplierCart() {
  const name = document.getElementById('shipItemNameInput').value.trim();
  const barcode = document.getElementById('shipItemBarcodeInput').value.trim();
  const qty = parseInt(document.getElementById('shipItemQtyInput').value) || 1;
  const unitPrice = parseFloat(document.getElementById('shipItemPriceInput').value) || 0;
  if (!name || unitPrice <= 0 || qty <= 0) { alert('يرجى إدخال اسم الصنف والكمية وسعر الشراء.'); return; }

  currentSupplierShipmentCart.push({
    id: 'ITM-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
    name, barcode: barcode || ('BAR-' + Date.now().toString().slice(-6)),
    qty, unitPrice, total: qty * unitPrice
  });

  document.getElementById('shipItemNameInput').value = '';
  document.getElementById('shipItemBarcodeInput').value = '';
  document.getElementById('shipItemQtyInput').value = '1';
  document.getElementById('shipItemPriceInput').value = '';
  renderSupplierCartTbody();
}

function renderSupplierCartTbody() {
  const tbody = document.getElementById('supplierCartTbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  let grandTotal = 0;
  currentSupplierShipmentCart.forEach((item, idx) => {
    grandTotal += item.total;
    tbody.innerHTML += `
      <tr>
        <td class="p-2 font-bold">${item.name}</td>
        <td class="p-2 font-mono text-xs">${item.barcode}</td>
        <td class="p-2 text-center font-bold">${item.qty}</td>
        <td class="p-2">${item.unitPrice.toLocaleString()} ج</td>
        <td class="p-2 font-bold">${item.total.toLocaleString()} ج</td>
        <td class="p-2 text-center"><button onclick="removeSupplierCartItem(${idx})" class="text-rose-500"><i class="fa-solid fa-xmark"></i></button></td>
      </tr>
    `;
  });
  if (currentSupplierShipmentCart.length === 0) tbody.innerHTML = '<tr><td colspan="6" class="p-3 text-center text-slate-400">الفاتورة فارغة.</td></tr>';
  const gDisp = document.getElementById('supplierCartGrandTotal');
  if (gDisp) gDisp.innerText = `${grandTotal.toLocaleString()} ج.م`;
}

function removeSupplierCartItem(idx) { currentSupplierShipmentCart.splice(idx, 1); renderSupplierCartTbody(); }

function handleSaveMultiItemSupplierInvoice() {
  if (currentSupplierShipmentCart.length === 0) { alert('يرجى إضافة صنف واحد على الأقل.'); return; }
  const suppliers = getDetailedSuppliers();
  const sup = suppliers.find(s => s.id === selectedSupplierId);
  if (!sup) return;

  const dt = getFormattedDateTimeNow();
  const date = document.getElementById('supplierCartDateInput').value || dt.date;
  const paidNow = parseFloat(document.getElementById('supplierCartPaidInput').value) || 0;
  let paidToDistribute = paidNow;
  const itemsSummary = currentSupplierShipmentCart.map(i => `${i.name} (${i.qty})`).join(' + ');

  currentSupplierShipmentCart.forEach(it => {
    let itemPaid = 0;
    if (paidToDistribute > 0) {
      itemPaid = Math.min(it.total, paidToDistribute);
      paidToDistribute -= itemPaid;
    }
    if (!sup.items) sup.items = [];
    sup.items.push({
      id: it.id, date, name: it.name, barcode: it.barcode, qty: it.qty, unitPrice: it.unitPrice,
      total: it.total, paid: itemPaid, remaining: it.total - itemPaid
    });
  });

  setDetailedSuppliers(suppliers);

  logActionToActiveShift('supplier', 'توريد مخزن', `من المورد: ${sup.name} [${itemsSummary}]`, paidNow);

  closeModal('addSupplierShipmentModal');
  currentSupplierShipmentCart = [];
  renderSuppliersTable();
  renderInventoryTable();
  renderDashboard();
  alert('تم اعتماد فاتورة التوريد وإدخال البضاعة للمخزن بنجاح.');
}

function deleteSupplierItem(supId, itemId) {
  requireOwnerAuth(() => {
    const suppliers = getDetailedSuppliers();
    const sup = suppliers.find(s => s.id === supId);
    if (sup) {
      sup.items = sup.items.filter(it => it.id !== itemId);
      setDetailedSuppliers(suppliers);
      renderSuppliersTable();
      renderInventoryTable();
      renderDashboard();
      showToast('تم حذف الصنف بنجاح', 'success');
    }
  });
}

function paySupplierPrompt(supId) {
  const suppliers = getDetailedSuppliers();
  const sup = suppliers.find(s => s.id === supId);
  if (!sup) return;
  const amt = prompt(`أدخل المبلغ المسدد للمورد (${sup.name}):`);
  if (amt && !isNaN(amt) && parseFloat(amt) > 0) {
    let toPay = parseFloat(amt);
    const originalAmt = toPay;
    for (let it of (sup.items || [])) {
      if (toPay <= 0) break;
      const rem = (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0);
      if (rem > 0) {
        const p = Math.min(rem, toPay);
        it.paid = (parseFloat(it.paid) || 0) + p;
        it.remaining = Math.max(0, (parseFloat(it.total) || 0) - it.paid);
        toPay -= p;
      }
    }
    setDetailedSuppliers(suppliers);
    logActionToActiveShift('supplier', 'سداد لمورد', `دفعة للمورد: ${sup.name}`, originalAmt);
    renderSuppliersTable();
    renderDashboard();
    alert('تم تسجيل السداد للمورد بنجاح.');
  }
}

// =================== جرد المخزن ===================
function renderInventoryTable() {
  const inventory = buildDynamicInventory();
  const tbody = document.getElementById('inventoryTableBody');
  if (!tbody) return;

  const q = (document.getElementById('inventorySearchInput')?.value || '').trim().toLowerCase();
  const filtered = q
    ? inventory.filter(item =>
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.barcode || '').toLowerCase().includes(q) ||
        String(item.supplierName || '').toLowerCase().includes(q)
      )
    : inventory;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="p-8 text-center text-slate-500">${inventory.length === 0 ? 'المخزن فارغ حالياً.' : 'لا توجد أصناف مطابقة للبحث.'}</td></tr>`;
    return;
  }

  const listToRender = (!q && !showAllInventoryRows) ? filtered.slice(0, 50) : filtered;

  const rowsHtml = listToRender.map(item => {
    const isOutOfStock = item.currentQty <= 0;
    const isLow = item.currentQty > 0 && item.currentQty <= 3;

    let qtyBadge = `<span class="font-black text-emerald-600 dark:text-emerald-400 text-base">${item.currentQty}</span>`;
    if (isOutOfStock) {
      qtyBadge = `<span class="px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-bold text-[10px]">نفذ تماماً (0) 🛑</span>`;
    } else if (isLow) {
      qtyBadge = `<span class="px-2.5 py-1 rounded-full bg-amber-100 dark:bg-amber-500/25 text-amber-600 dark:text-amber-300 font-extrabold text-[11px] border border-amber-500/40">⚠️ نواقص بالمخزن (${item.currentQty})</span>`;
    }

    const safeName = String(item.name || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");

    return `
      <tr>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">${item.name}</td>
        <td class="p-2.5 font-mono text-blue-600 dark:text-cyan-300 text-xs">${item.barcode || '--'}</td>
        <td class="p-2.5 text-purple-600 dark:text-purple-300 font-semibold">${item.supplierName}</td>
        <td class="p-2.5 text-center">${qtyBadge}</td>
        <td class="p-2.5 text-slate-600 dark:text-slate-300">${item.buyPrice.toLocaleString()} ج</td>
        <td class="p-2.5 font-bold text-emerald-600 dark:text-emerald-400">
          <input type="number" id="cash_price_input_${item.itemId}" value="${item.cashPrice}" class="w-24 bg-slate-50 dark:bg-[#090d16] border border-slate-300 dark:border-slate-700 rounded-lg p-1 text-slate-900 dark:text-white text-xs font-bold text-center">
        </td>
        <td class="p-2.5 text-center">
          <button onclick="updateItemSellingPrice('${safeName}', '${item.itemId}')" class="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold shadow" title="تعديل السعر (محمي برقم سري)">تحديث 🔒</button>
        </td>
      </tr>
    `;
  });

  if (!q && !showAllInventoryRows && filtered.length > 50) {
    rowsHtml.push(`
      <tr>
        <td colspan="7" class="p-3 text-center text-xs text-slate-500 bg-slate-50 dark:bg-slate-900/50">
          يتم عرض أول 50 صنفاً من أصل ${filtered.length} صنف لسرعة الأداء — استخدم البحث أو اضغط «عرض كل الأصناف».
        </td>
      </tr>
    `);
  }

  tbody.innerHTML = rowsHtml.join('');
}

function updateItemSellingPrice(itemName, itemId) {
  requireOwnerAuth(() => {
    const input = document.getElementById(`cash_price_input_${itemId}`);
    if (!input) return;
    const newPrice = parseFloat(input.value);
    if (isNaN(newPrice) || newPrice <= 0) { alert('يرجى إدخال سعر بيع كاش صحيح.'); return; }
    const sellingPrices = getSellingPrices();
    sellingPrices[itemName] = newPrice;
    setSellingPrices(sellingPrices);
    renderInventoryTable();
    showToast(`تم تحديث سعر البيع الكاش لصنف (${itemName}) إلى ${newPrice.toLocaleString()} ج.م`, 'success');
  });
}

function exportInventoryToExcel() {
  const inventory = buildDynamicInventory();
  const data = inventory.map(i => ({
    "اسم الجهاز": i.name,
    "الباركود": i.barcode,
    "المورد": i.supplierName,
    "الكمية الحالية": i.currentQty,
    "سعر الشراء (ج.م)": i.buyPrice,
    "سعر الكاش (ج.م)": i.cashPrice,
    "إجمالي قيمة المخزون": i.currentQty * i.buyPrice
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "جرد المخزن");
  XLSX.writeFile(wb, `جرد_مخزن_أولاد_العبد_${getFormattedDateTimeNow().date}.xlsx`);
}

// =================== التقارير السنوية ===================
function renderAnnualReportsView() {
  const year = document.getElementById('annualReportYearSelect')?.value || '2026';
  const searchTxt = (document.getElementById('annualReportSearchInput')?.value || '').trim().toLowerCase();
  const sales = getStoredSales();
  const productMap = {};
  const monthlyTotals = Array(13).fill(0);
  const monthlyRevenueTotals = Array(13).fill(0);
  let totalRev = 0, totalPcs = 0;

  sales.forEach(sale => {
    if (!sale.date || !sale.date.startsWith(year)) return;
    const m = parseInt(sale.date.split('-')[1], 10);
    if (isNaN(m) || m < 1 || m > 12) return;
    const rawName = sale.rawDeviceName || (sale.deviceName ? sale.deviceName.split(' (عدد')[0] : 'جهاز');
    const qty = parseInt(sale.quantity) || 1;
    const tot = parseFloat(sale.totalPrice) || 0;

    if (!productMap[rawName]) productMap[rawName] = { name: rawName, monthly: Array(13).fill(0), totalQty: 0, totalRevenue: 0 };
    productMap[rawName].monthly[m] += qty;
    productMap[rawName].totalQty += qty;
    productMap[rawName].totalRevenue += tot;

    monthlyTotals[m] += qty;
    monthlyRevenueTotals[m] += tot;
    totalRev += tot;
    totalPcs += qty;
  });

  const revEl = document.getElementById('annualTotalRevenueVal');
  if (revEl) revEl.innerText = `${totalRev.toLocaleString()} ج.م`;
  const pcsEl = document.getElementById('annualTotalPiecesVal');
  if (pcsEl) pcsEl.innerText = `${totalPcs.toLocaleString()} قطعة`;

  let topProd = '--', maxP = 0;
  Object.values(productMap).forEach(p => { if (p.totalQty > maxP) { maxP = p.totalQty; topProd = `${p.name} (${p.totalQty} قطعة)`; } });
  const topEl = document.getElementById('annualTopProductVal');
  if (topEl) topEl.innerText = topProd;

  const monthNames = ['', 'يناير (ش 1)', 'فبراير (ش 2)', 'مارس (ش 3)', 'أبريل (ش 4)', 'مايو (ش 5)', 'يونيو (ش 6)', 'يوليو (ش 7)', 'أغسطس (ش 8)', 'سبتمبر (ش 9)', 'أكتوبر (ش 10)', 'نوفمبر (ش 11)', 'ديسمبر (ش 12)'];
  let bestMonth = '--', maxMRev = 0;
  for (let m = 1; m <= 12; m++) {
    if (monthlyRevenueTotals[m] > maxMRev) {
      maxMRev = monthlyRevenueTotals[m];
      bestMonth = `${monthNames[m]} (${monthlyTotals[m]} قطعة)`;
    }
  }
  const bestMEl = document.getElementById('annualBestMonthVal');
  if (bestMEl) bestMEl.innerText = bestMonth;

  const tbody = document.getElementById('annualReportTableBody');
  const tfoot = document.getElementById('annualReportTableFoot');
  if (!tbody) return;
  tbody.innerHTML = '';

  const filtered = Object.values(productMap).filter(p => !searchTxt || p.name.toLowerCase().includes(searchTxt));
  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="15" class="p-6 text-center text-slate-500">لا توجد مبيعات مسجلة في سنة ${year}.</td></tr>`;
    if (tfoot) tfoot.innerHTML = '';
    return;
  }

  filtered.forEach(p => {
    let mHtml = '';
    for (let m = 1; m <= 12; m++) mHtml += `<td class="p-2 font-bold ${p.monthly[m] > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${p.monthly[m] || '-'}</td>`;
    tbody.innerHTML += `
      <tr>
        <td class="p-2.5 text-right font-bold sticky right-0 bg-white dark:bg-[#0c1222]">${p.name}</td>
        ${mHtml}
        <td class="p-2.5 font-bold text-blue-600 dark:text-cyan-400">${p.totalQty}</td>
        <td class="p-2.5 font-bold text-emerald-600 dark:text-emerald-400">${p.totalRevenue.toLocaleString()} ج</td>
      </tr>
    `;
  });

  if (tfoot) {
    let footCells = '';
    for (let m = 1; m <= 12; m++) {
      footCells += `<td class="p-2 text-blue-600 dark:text-cyan-400">${monthlyTotals[m] || 0}</td>`;
    }
    tfoot.innerHTML = `
      <tr>
        <td class="p-2.5 text-right sticky right-0 bg-slate-100 dark:bg-slate-900">الإجمالي الشهري</td>
        ${footCells}
        <td class="p-2.5 text-blue-700 dark:text-cyan-300">${totalPcs}</td>
        <td class="p-2.5 text-emerald-700 dark:text-emerald-300">${totalRev.toLocaleString()} ج</td>
      </tr>
    `;
  }
}

function exportAnnualReportToExcel() {
  const year = document.getElementById('annualReportYearSelect')?.value || '2026';
  const sales = getStoredSales();
  const map = {};
  sales.forEach(sale => {
    if (!sale.date || !sale.date.startsWith(year)) return;
    const m = parseInt(sale.date.split('-')[1], 10);
    const name = sale.rawDeviceName || (sale.deviceName ? sale.deviceName.split(' (عدد')[0] : 'جهاز');
    const qty = parseInt(sale.quantity) || 1;
    if (!map[name]) map[name] = { "اسم الجهاز": name, "إجمالي القطع": 0, "إجمالي المبيعات": 0 };
    map[name][`ش ${m}`] = (map[name][`ش ${m}`] || 0) + qty;
    map[name]["إجمالي القطع"] += qty;
    map[name]["إجمالي المبيعات"] += (parseFloat(sale.totalPrice) || 0);
  });
  const ws = XLSX.utils.json_to_sheet(Object.values(map));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `تقرير_${year}`);
  XLSX.writeFile(wb, `تقرير_مبيعات_أولاد_العبد_${year}.xlsx`);
}

// =================== المصاريف والدرج والورديات المستقلة ===================
function renderExpensesTable() {
  const expenses = getStoredExpenses();
  const tbody = document.getElementById('expensesTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';
  if (expenses.length === 0) { tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center text-slate-500">لا توجد مصاريف مسجلة.</td></tr>'; return; }

  expenses.forEach(exp => {
    tbody.innerHTML += `
      <tr>
        <td class="p-2.5 text-slate-500 font-mono text-xs">${exp.date}</td>
        <td class="p-2.5 font-bold">${exp.title}</td>
        <td class="p-2.5"><span class="px-2 py-0.5 rounded bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-300 text-[10px] font-bold">${exp.category}</span></td>
        <td class="p-2.5 text-rose-600 dark:text-rose-400 font-black">${(parseFloat(exp.amount) || 0).toLocaleString()} ج.م</td>
        <td class="p-2.5 text-slate-400">${exp.notes || '--'}</td>
        <td class="p-2.5 text-center"><button onclick="deleteExpense('${exp.id}')" class="text-rose-500" title="حذف (يتطلب باسورد)"><i class="fa-solid fa-trash-can"></i></button></td>
      </tr>
    `;
  });
}

function handleSaveExpense() {
  const title = document.getElementById('expenseTitleInput').value.trim();
  const amount = parseFloat(document.getElementById('expenseAmountInput').value);
  const category = document.getElementById('expenseCategorySelect').value;
  const dt = getFormattedDateTimeNow();
  const dateInput = document.getElementById('expenseDateInput').value;
  const date = dateInput ? `${dateInput} (${dt.time})` : dt.full;
  const notes = document.getElementById('expenseNotesInput').value.trim();
  if (!title || isNaN(amount) || amount <= 0) { alert('يرجى التحقق من بند ومبلغ المصروف.'); return; }

  const expenses = getStoredExpenses();
  expenses.unshift({ id: 'EXP-' + Date.now(), date, title, category, amount, notes });
  setStoredExpenses(expenses);

  logActionToActiveShift('expense', 'مصروف', `${title} (${category})`, amount);

  closeModal('addExpenseModal');
  document.getElementById('expenseTitleInput').value = '';
  document.getElementById('expenseAmountInput').value = '';
  document.getElementById('expenseNotesInput').value = '';
  renderExpensesTable();
  renderDashboard();
  showToast(`تم تسجيل مصروف (${title}) بمبلغ ${amount.toLocaleString()} ج`, 'success');
}

function deleteExpense(expId) {
  requireOwnerAuth(() => {
    let exp = getStoredExpenses().filter(e => e.id !== expId);
    setStoredExpenses(exp);
    renderExpensesTable();
    renderDashboard();
    showToast('تم حذف المصروف بنجاح', 'success');
  });
}

function openDailyShiftModal() {
  const activeShift = getActiveShift();

  const shiftSalesCash = activeShift ? (parseFloat(activeShift.directSalesCash) || 0) : 0;
  const shiftInstCash = activeShift ? (parseFloat(activeShift.installmentsCash) || 0) : 0;
  const shiftExpenses = activeShift ? (parseFloat(activeShift.expensesDeducted) || 0) : 0;
  const netDrawerCash = (shiftSalesCash + shiftInstCash) - shiftExpenses;

  const sSales = document.getElementById('shiftTodaySalesCash');
  if (sSales) sSales.innerText = `${shiftSalesCash.toLocaleString()} ج.م`;
  const sInst = document.getElementById('shiftTodayInstCash');
  if (sInst) sInst.innerText = `${shiftInstCash.toLocaleString()} ج.م`;
  const sExp = document.getElementById('shiftTodayExpenses');
  if (sExp) sExp.innerText = `${shiftExpenses.toLocaleString()} ج.م`;
  const sNet = document.getElementById('shiftNetDrawerCash');
  if (sNet) sNet.innerText = `${netDrawerCash.toLocaleString()} ج.م`;

  const logs = (activeShift && Array.isArray(activeShift.logs)) ? activeShift.logs : [];
  const countEl = document.getElementById('activeShiftLogsCount');
  if (countEl) countEl.innerText = logs.length;

  const logsBox = document.getElementById('activeShiftLogsPreview');
  if (logsBox) {
    if (!activeShift || activeShift.status !== 'open') {
      logsBox.innerHTML = `<p class="text-center text-amber-500 font-bold py-2">لا توجد وردية مفعلة حالياً! اضغط "تفعيل وردية جديدة" للبدء من الصفر.</p>`;
    } else if (logs.length === 0) {
      logsBox.innerHTML = `<p class="text-center text-slate-400 py-2">الوردية مفعلة (${activeShift.openedAt}) ولم يتم تسجيل حركات فيها بعد.</p>`;
    } else {
      logsBox.innerHTML = logs.map(l => `
        <div class="flex justify-between items-center p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div>
            <span class="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-cyan-400 font-bold text-[10px] ml-1">${l.type}</span>
            <span class="text-slate-700 dark:text-slate-300 font-semibold">${l.desc}</span>
            <span class="text-[10px] text-slate-400 block">${l.time}</span>
          </div>
          <b class="text-emerald-600 dark:text-emerald-400 font-bold">${l.amount > 0 ? l.amount.toLocaleString() + ' ج' : '--'}</b>
        </div>
      `).join('');
    }
  }

  openModal('dailyShiftModal');
}

function closeDailyShiftAndArchive() {
  const activeShift = getActiveShift();
  if (!activeShift || activeShift.status !== 'open') {
    alert('عفواً! لا توجد وردية مفعلة حالياً لإغلاقها. اضغط على زر "تفعيل وردية جديدة" أولاً.');
    return;
  }

  const dt = getFormattedDateTimeNow();
  const archive = getStoredShiftsArchive();

  const shiftSalesCash = parseFloat(activeShift.directSalesCash) || 0;
  const shiftInstCash = parseFloat(activeShift.installmentsCash) || 0;
  const shiftExpenses = parseFloat(activeShift.expensesDeducted) || 0;
  const netDrawerCash = (shiftSalesCash + shiftInstCash) - shiftExpenses;

  const shiftRecord = {
    id: activeShift.id || ('SHIFT-' + (archive.length + 1)),
    date: dt.date,
    time: dt.time,
    openedAt: activeShift.openedAt || dt.full,
    fullDateTime: `من ${activeShift.openedAt || dt.full} إلى ${dt.full}`,
    directSalesCash: shiftSalesCash,
    installmentsCash: shiftInstCash,
    expensesDeducted: shiftExpenses,
    netDrawerCash: netDrawerCash,
    logs: Array.isArray(activeShift.logs) ? activeShift.logs : []
  };

  archive.unshift(shiftRecord);
  setStoredShiftsArchive(archive);

  localStorage.removeItem(STORAGE_KEY_ACTIVE_SHIFT);
  updateShiftButtonUI();

  if (typeof exportCurrentDatabaseToExcel === 'function') exportCurrentDatabaseToExcel(false);
  closeModal('dailyShiftModal');
  renderShiftsArchive();
  showToast(`تم إغلاق الوردية وحفظها بالأرشيف بصافي (${netDrawerCash.toLocaleString()} ج.م) - الوردية القادمة ستبدأ من 0 ج`, 'success');
}

function renderShiftsArchive() {
  const archive = getStoredShiftsArchive();
  const tbody = document.getElementById('shiftsArchiveTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  let totalNet = 0, totalExp = 0;
  archive.forEach(s => {
    totalNet += (parseFloat(s.netDrawerCash) || 0);
    totalExp += (parseFloat(s.expensesDeducted) || 0);
  });

  const elNet = document.getElementById('archiveTotalNetCash');
  if (elNet) elNet.innerText = `${totalNet.toLocaleString()} ج.م`;
  const elCount = document.getElementById('archiveTotalShiftsCount');
  if (elCount) elCount.innerText = `${archive.length} وردية`;
  const elExp = document.getElementById('archiveTotalExpensesDeducted');
  if (elExp) elExp.innerText = `${totalExp.toLocaleString()} ج.م`;

  if (archive.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-500">لا يوجد تقفيلات وردية مسجلة بعد.</td></tr>`;
    return;
  }

  archive.forEach(s => {
    const logsCount = (s.logs && s.logs.length) ? s.logs.length : 0;
    tbody.innerHTML += `
      <tr>
        <td class="p-2.5 font-bold font-mono text-blue-600 dark:text-cyan-400">#${s.id}</td>
        <td class="p-2.5 text-slate-800 dark:text-slate-200 text-[11px]">${s.fullDateTime}</td>
        <td class="p-2.5 font-bold text-emerald-600">${s.directSalesCash.toLocaleString()} ج</td>
        <td class="p-2.5 font-bold text-blue-600 dark:text-cyan-400">${s.installmentsCash.toLocaleString()} ج</td>
        <td class="p-2.5 font-bold text-rose-600">-${s.expensesDeducted.toLocaleString()} ج</td>
        <td class="p-2.5 font-black text-emerald-600 dark:text-emerald-400 text-sm">${s.netDrawerCash.toLocaleString()} ج.م</td>
        <td class="p-2.5 text-center space-x-1 space-x-reverse">
          <button onclick="viewArchivedShiftLogs('${s.id}')" class="px-2.5 py-1 bg-blue-100 dark:bg-blue-600/20 text-blue-700 dark:text-cyan-400 rounded-lg text-xs font-bold">السجل (${logsCount}) 📋</button>
          <button onclick="printArchivedShiftReport('${s.id}')" class="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-white rounded-lg text-xs font-bold shadow">طباعة 🖨️</button>
          <button onclick="deleteArchivedShift('${s.id}')" class="px-2 py-1 bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-300 dark:border-rose-800 rounded-lg text-xs font-bold hover:bg-rose-600 hover:text-white transition" title="حذف (يتطلب باسورد)"><i class="fa-solid fa-trash-can"></i></button>
        </td>
      </tr>
    `;
  });
}

function viewArchivedShiftLogs(shiftId) {
  const archive = getStoredShiftsArchive();
  const s = archive.find(x => x.id === shiftId);
  if (!s) return;

  const idEl = document.getElementById('vslShiftIdLabel');
  if (idEl) idEl.innerText = `#${s.id}`;
  const metaEl = document.getElementById('vslShiftMetaLabel');
  if (metaEl) metaEl.innerText = `الفترة: ${s.fullDateTime} | الصافي بالدرج: ${s.netDrawerCash.toLocaleString()} ج.م`;

  const tbody = document.getElementById('vslShiftLogsTbody');
  if (tbody) {
    const logs = Array.isArray(s.logs) ? s.logs : [];
    if (logs.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" class="p-5 text-center text-slate-400">لا توجد تفاصيل حركات مسجلة لهذه الوردية.</td></tr>`;
    } else {
      tbody.innerHTML = logs.map(l => `
        <tr>
          <td class="p-2.5 font-mono text-slate-400">${l.time}</td>
          <td class="p-2.5"><span class="px-2 py-0.5 rounded bg-blue-500/15 text-blue-600 dark:text-cyan-400 font-bold text-[10px]">${l.type}</span></td>
          <td class="p-2.5 font-semibold">${l.desc}</td>
          <td class="p-2.5 font-bold text-emerald-600 dark:text-emerald-400">${l.amount > 0 ? l.amount.toLocaleString() + ' ج.م' : '--'}</td>
        </tr>
      `).join('');
    }
  }
  openModal('viewShiftLogsModal');
}

function deleteArchivedShift(shiftId) {
  requireOwnerAuth(() => {
    let archive = getStoredShiftsArchive().filter(s => s.id !== shiftId);
    setStoredShiftsArchive(archive);
    renderShiftsArchive();
    showToast('تم حذف الوردية بنجاح', 'success');
  });
}

function exportShiftsArchiveToExcel() {
  const archive = getStoredShiftsArchive();
  const data = archive.map(s => ({
    "رقم الوردية": s.id,
    "الفترة والتاريخ": s.fullDateTime,
    "كاش المبيعات المباشرة": s.directSalesCash,
    "أقساط محصلة": s.installmentsCash,
    "المصاريف المخصومة": s.expensesDeducted,
    "الصافي الفعلي بالدرج": s.netDrawerCash,
    "عدد الحركات المسجلة": (s.logs && s.logs.length) ? s.logs.length : 0
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "أرشيف تقفيلات الوردية");
  XLSX.writeFile(wb, `أرشيف_ورديات_أولاد_العبد_${getFormattedDateTimeNow().date}.xlsx`);
}

function printDailyShiftReport() {
  const dt = getFormattedDateTimeNow();
  const activeShift = getActiveShift();
  const sSales = document.getElementById('shiftTodaySalesCash')?.innerText || '0 ج.م';
  const sInst = document.getElementById('shiftTodayInstCash')?.innerText || '0 ج.م';
  const sExp = document.getElementById('shiftTodayExpenses')?.innerText || '0 ج.م';
  const sNet = document.getElementById('shiftNetDrawerCash')?.innerText || '0 ج.م';

  const html = `
    <div style="text-align: center; font-size: 13px; line-height: 1.6; direction: rtl; font-family: 'Cairo', sans-serif;">
      <h2 style="margin: 0; font-size: 16px; font-weight: bold;">معرض أولاد العبد</h2>
      <p style="margin: 2px 0; font-size: 12px; font-weight: bold;">تقرير تقفيل الوردية (${activeShift ? activeShift.id : 'الحالية'})</p>
      <p style="margin: 2px 0; font-size: 10px; color: #555;">الفتح: ${activeShift ? activeShift.openedAt : dt.full}</p>
      <p style="margin: 2px 0; font-size: 10px; color: #555;">التقفيل: ${dt.full}</p>
      <div style="border-bottom: 1px dashed #000; margin: 8px 0;"></div>
      <table style="width: 100%; font-size: 12px; text-align: right; border-collapse: collapse;">
        <tr><td style="padding: 5px 0;">مبيعات كاش الوردية:</td><td style="text-align: left; font-weight: bold;">${sSales}</td></tr>
        <tr><td style="padding: 5px 0;">أقساط محصلة بالوردية:</td><td style="text-align: left; font-weight: bold;">${sInst}</td></tr>
        <tr><td style="padding: 5px 0;">مصاريف ونولون خارج:</td><td style="text-align: left; font-weight: bold; color: #dc2626;">-${sExp}</td></tr>
      </table>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: right; font-size: 14px; font-weight: bold;">
        <span>الصافي بالدرج: </span>
        <span style="float: left; font-size: 15px;">${sNet}</span>
      </div>
      <div style="border-bottom: 1px dashed #000; margin: 10px 0;"></div>
      <p style="font-size: 10px; margin: 4px 0;">توقيع المسؤول: ....................</p>
    </div>
  `;
  windowPrintReceiptHTML(html);
}

function printArchivedShiftReport(shiftId) {
  const archive = getStoredShiftsArchive();
  const s = archive.find(x => x.id === shiftId);
  if (!s) return;

  const html = `
    <div style="text-align: center; font-size: 13px; line-height: 1.6; direction: rtl; font-family: 'Cairo', sans-serif;">
      <h2 style="margin: 0; font-size: 16px; font-weight: bold;">معرض أولاد العبد</h2>
      <p style="margin: 2px 0; font-size: 12px; font-weight: bold;">إيصال وردية مؤرشفة #${s.id}</p>
      <p style="margin: 2px 0; font-size: 10px; color: #555;">${s.fullDateTime}</p>
      <div style="border-bottom: 1px dashed #000; margin: 8px 0;"></div>
      <table style="width: 100%; font-size: 12px; text-align: right; border-collapse: collapse;">
        <tr><td style="padding: 4px 0;">كاش مبيعات مباشرة:</td><td style="text-align: left; font-weight: bold;">${s.directSalesCash.toLocaleString()} ج</td></tr>
        <tr><td style="padding: 4px 0;">أقساط محصلة:</td><td style="text-align: left; font-weight: bold;">${s.installmentsCash.toLocaleString()} ج</td></tr>
        <tr><td style="padding: 4px 0;">مصاريف مخصومة:</td><td style="text-align: left; font-weight: bold; color: #dc2626;">-${s.expensesDeducted.toLocaleString()} ج</td></tr>
      </table>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: right; font-size: 14px; font-weight: bold;">
        <span>الصافي المقفل: </span>
        <span style="float: left; font-size: 15px;">${s.netDrawerCash.toLocaleString()} ج.م</span>
      </div>
      <div style="border-bottom: 1px dashed #000; margin: 10px 0;"></div>
    </div>
  `;
  windowPrintReceiptHTML(html);
}

// =================== الطباعة الحرارية ===================
function windowPrintReceiptHTML(contentHtml) {
  const printArea = document.getElementById('printableReceiptArea');
  if (!printArea) return;
  printArea.innerHTML = contentHtml;
  printArea.classList.remove('hidden');
  window.print();
  setTimeout(() => {
    printArea.classList.add('hidden');
    printArea.innerHTML = '';
  }, 1000);
}

function printCurrentViewedSaleInvoice() {
  if (!currentViewedSaleIdForPrint) return;
  const sales = getStoredSales();
  const sale = sales.find(s => s.id === currentViewedSaleIdForPrint);
  if (!sale) return;

  const items = parseItemsFromRecord(sale);
  const rows = items.map(it => `
    <tr>
      <td style="border-bottom: 1px dashed #ccc; padding: 4px 0;">${it.name}<br><small>SN: ${it.serial || '--'}</small></td>
      <td style="border-bottom: 1px dashed #ccc; padding: 4px 0; text-align: center;">${it.qty}</td>
      <td style="border-bottom: 1px dashed #ccc; padding: 4px 0; text-align: left;">${it.total.toLocaleString()} ج</td>
    </tr>
  `).join('');

  const html = `
    <div style="text-align: center; font-size: 13px; line-height: 1.5; direction: rtl;">
      <h2 style="margin: 0; font-size: 16px; font-weight: bold;">معرض أولاد العبد</h2>
      <p style="margin: 2px 0; font-size: 11px;">للأجهزة الكهربائية والمنزلية</p>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: right; font-size: 11px;">
        <p style="margin: 2px 0;"><b>رقم الفاتورة:</b> #${sale.id}</p>
        <p style="margin: 2px 0;"><b>التاريخ والوقت:</b> ${sale.date}</p>
        <p style="margin: 2px 0;"><b>العميل:</b> ${sale.customerName}</p>
        <p style="margin: 2px 0;"><b>الهاتف:</b> ${sale.customerPhone}</p>
        <p style="margin: 2px 0;"><b>نظام البيع:</b> ${sale.type}</p>
      </div>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <table style="width: 100%; font-size: 11px; text-align: right; border-collapse: collapse;">
        <thead>
          <tr style="border-bottom: 1px solid #000;">
            <th>الصنف</th>
            <th style="text-align: center;">العدد</th>
            <th style="text-align: left;">الإجمالي</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: left; font-size: 13px; font-weight: bold;">
        <p style="margin: 3px 0;">الإجمالي: ${sale.totalPrice.toLocaleString()} ج.م</p>
        <p style="margin: 3px 0; color: #16a34a;">المدفوع: ${sale.paidImmediately.toLocaleString()} ج.م</p>
      </div>
      <div style="border-bottom: 1px dashed #666; margin: 10px 0;"></div>
      <p style="font-size: 10px; margin: 4px 0;">شكراً لتعاملكم مع معرض أولاد العبد 🌸</p>
    </div>
  `;
  windowPrintReceiptHTML(html);
}

// =================== قوالب الواتساب ودليل العملاء والحملة الجماعية ===================
function openChooseWhatsAppModal(contractId) {
  currentContractForWhatsApp = getStoredContracts().find(x => x.id === contractId);
  if (!currentContractForWhatsApp) return;
  const nameEl = document.getElementById('waModalCustomerName');
  if (nameEl) nameEl.innerText = currentContractForWhatsApp.customerName;
  openModal('chooseWhatsAppTemplateModal');
}

function executeSendWhatsAppTemplate(type) {
  if (!currentContractForWhatsApp) return;
  const c = currentContractForWhatsApp;
  const cleanPhone = (c.customerPhone || '').toString().replace(/[^0-9]/g, '');

  const paidCount = (c.installments || []).filter(i => i.status === 'مدفوع بالكامل').length;
  const nextDueInst = (c.installments || []).find(i => i.status !== 'مدفوع بالكامل');

  const instRequiredAmount = nextDueInst ? (nextDueInst.amount - (nextDueInst.paidActual || 0)) : (c.monthlyAmount || 0);
  const instNumber = nextDueInst ? nextDueInst.number : (paidCount + 1);
  const instDueDate = nextDueInst ? nextDueInst.dueDate : '--';

  let msg = '';
  if (type === 'friendly') {
    msg = `تحية طيبة أستاذ ${c.customerName} من معرض أولاد العبد للأجهزة الكهربائية 🌸\n` +
          `نود تذكير سيادتكم بميعاد سداد القسط الشهري المستحق:\n` +
          `━━━━━━━━━━━━━━━━━━━\n` +
          `📌 القسط المطلوب سداده: القسط رقم (#${instNumber}) بمبلغ (${instRequiredAmount.toLocaleString()} ج.م)\n` +
          `📅 تاريخ الاستحقاق: ${instDueDate}\n` +
          `📦 عن شراء: ${c.deviceName}\n` +
          `━━━━━━━━━━━━━━━━━━━\n` +
          `• إجمالي باقي العقد كاملاً: ${(c.remainingAmount || 0).toLocaleString()} ج.م\n\n` +
          `شاكرين لحسن تعاونكم والتزامكم الراقي 🤝`;
  } else if (type === 'formal') {
    msg = `إشعار رسمي باستحقاق قسط ⚠️\n` +
          `السيد / ${c.customerName} المحترم (كود: #${c.clientCode || 1})\n` +
          `يرجى التكرم بسداد القسط المستحق طرفكم لمعرض أولاد العبد:\n` +
          `━━━━━━━━━━━━━━━━━━━\n` +
          `💵 القسط المطلوب: (${instRequiredAmount.toLocaleString()} ج.م) - القسط (#${instNumber})\n` +
          `📅 مستحق بتاريخ: ${instDueDate}\n` +
          `• إجمالي المتبقي لإغلاق الحساب: ${(c.remainingAmount || 0).toLocaleString()} ج.م\n\n` +
          `شاكرين سرعة التوجه للمعرض للسداد.`;
  } else {
    msg = `🛑 إنذار نهائي بالسداد\n` +
          `إلى العميل / ${c.customerName} والضامن (${c.guarantorName || 'المحترم'})\n` +
          `نحيطكم علماً بتأخركم عن سداد القسط رقم (#${instNumber}) بمبلغ (${instRequiredAmount.toLocaleString()} ج.م) والخاص بشراء (${c.deviceName}).\n` +
          `إجمالي المديونية المتبقية: ${(c.remainingAmount || 0).toLocaleString()} ج.م.\n\n` +
          `يرجى التوجه لمقر المعرض خلال 48 ساعة لتسوية القسط تجنباً للإجراءات القانونية.`;
  }

  closeModal('chooseWhatsAppTemplateModal');
  window.open(`https://wa.me/2${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
}

function normalizePhoneKey(rawPhone) {
  return String(rawPhone || '').replace(/[^0-9]/g, '');
}

function getUniqueCustomersList(searchFilter = '') {
  const contracts = getStoredContracts();
  const sales = getStoredSales();
  const clientsMap = {};

  sales.forEach(s => {
    const cleanKey = normalizePhoneKey(s.customerPhone);
    if (!cleanKey) return;
    if (!clientsMap[cleanKey]) {
      clientsMap[cleanKey] = {
        key: cleanKey,
        name: (s.customerName || 'عميل').trim(),
        phone: String(s.customerPhone || '').trim(),
        type: s.type || 'كاش',
        totalBought: 0
      };
    }
    clientsMap[cleanKey].totalBought += (parseFloat(s.totalPrice) || 0);
  });

  contracts.forEach(c => {
    const cleanKey = normalizePhoneKey(c.customerPhone);
    if (!cleanKey) return;
    if (!clientsMap[cleanKey]) {
      clientsMap[cleanKey] = {
        key: cleanKey,
        name: (c.customerName || 'عميل').trim(),
        phone: String(c.customerPhone || '').trim(),
        type: 'تقسيط',
        totalBought: parseFloat(c.totalWithInterest) || 0
      };
    }
    clientsMap[cleanKey].code = c.clientCode;
  });

  return Object.values(clientsMap).filter(cl =>
    !searchFilter || cl.name.toLowerCase().includes(searchFilter) || cl.key.includes(searchFilter) || cl.phone.includes(searchFilter)
  );
}

function renderCustomersDirectory() {
  const tbody = document.getElementById('customersDirectoryTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  const search = (document.getElementById('customersSearchInput')?.value || '').trim().toLowerCase();
  const list = getUniqueCustomersList(search);

  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="p-6 text-center text-slate-500">لا يوجد عملاء مسجلين.</td></tr>`;
    updateSelectedCustomersCounter();
    return;
  }

  list.forEach((cl, idx) => {
    const isChecked = selectedBulkCustomersSet.has(cl.key);
    const safeName = cl.name.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    tbody.innerHTML += `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition ${isChecked ? 'bg-emerald-500/5' : ''}">
        <td class="p-3 text-center">
          <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleSingleCustomerSelection('${cl.key}', this.checked)" class="w-4 h-4 accent-emerald-600 rounded cursor-pointer">
        </td>
        <td class="p-3 font-mono font-bold text-blue-600 dark:text-cyan-400">#${cl.code || (idx + 1)}</td>
        <td class="p-3 font-bold text-slate-900 dark:text-white cursor-pointer" onclick="toggleSingleCustomerSelection('${cl.key}', ${!isChecked})">${cl.name}</td>
        <td class="p-3 font-mono text-slate-600 dark:text-slate-300">${cl.phone}</td>
        <td class="p-3"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${cl.type === 'كاش' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}">${cl.type}</span></td>
        <td class="p-3 font-bold text-slate-900 dark:text-white">${cl.totalBought.toLocaleString()} ج.م</td>
        <td class="p-3 text-center">
          <button onclick="sendPromoWhatsAppToCustomer('${safeName}', '${cl.phone}')" class="px-3 py-1 bg-emerald-600/15 hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 hover:text-white border border-emerald-500/30 rounded-xl text-xs font-bold transition flex items-center gap-1.5 mx-auto">
            <i class="fa-brands fa-whatsapp"></i> إرسال
          </button>
        </td>
      </tr>
    `;
  });

  updateSelectedCustomersCounter();
}

function toggleSingleCustomerSelection(cleanKey, isChecked) {
  if (isChecked) selectedBulkCustomersSet.add(cleanKey);
  else selectedBulkCustomersSet.delete(cleanKey);
  renderCustomersDirectory();
}

function selectAllVisibleCustomers(shouldSelect) {
  const search = (document.getElementById('customersSearchInput')?.value || '').trim().toLowerCase();
  const list = getUniqueCustomersList(search);
  list.forEach(cl => {
    if (shouldSelect) selectedBulkCustomersSet.add(cl.key);
    else selectedBulkCustomersSet.delete(cl.key);
  });
  renderCustomersDirectory();
}

function updateSelectedCustomersCounter() {
  const badge = document.getElementById('selectedCustomersCountBadge');
  if (badge) badge.innerText = selectedBulkCustomersSet.size;

  const search = (document.getElementById('customersSearchInput')?.value || '').trim().toLowerCase();
  const list = getUniqueCustomersList(search);
  const masterCb = document.getElementById('selectAllCustomersCheckbox');
  if (masterCb) {
    masterCb.checked = list.length > 0 && list.every(cl => selectedBulkCustomersSet.has(cl.key));
  }
}

function startBulkWhatsAppCampaign() {
  const allCustomers = getUniqueCustomersList('');
  bulkWhatsAppQueueList = allCustomers.filter(cl => selectedBulkCustomersSet.has(cl.key));

  if (bulkWhatsAppQueueList.length === 0) {
    alert('يرجى تحديد عميل واحد على الأقل من القائمة (أو اضغط "تحديد الكل") لإرسال الحملة.');
    return;
  }

  bulkWhatsAppCurrentIndex = 0;
  renderBulkQueueStepUI();
  openModal('bulkWhatsAppQueueModal');
}

function renderBulkQueueStepUI() {
  const total = bulkWhatsAppQueueList.length;
  if (bulkWhatsAppCurrentIndex >= total) {
    closeModal('bulkWhatsAppQueueModal');
    showToast(`تم الانتهاء من إرسال الحملة لجميع العملاء المحددين (${total} عميل) 🎉`, 'success');
    return;
  }

  const customer = bulkWhatsAppQueueList[bulkWhatsAppCurrentIndex];
  const template = localStorage.getItem(STORAGE_KEY_PROMO_TEMPLATE) ||
    `تحية طيبة من معرض أولاد العبد للأجهزة الكهربائية والمنزلية 🏢\nيسعدنا إبلاغ سيادتكم بوصول تشكيلة جديدة من الأجهزة بأفضل الأسعار وأنظمة تقسيط ميسرة!\nتشرفنا زيارتكم في المعرض للاستفادة من العروض ✨`;

  const fullMsg = `أهلاً بحضرتك أستاذ ${customer.name} 🌸\n` + template;

  const progressText = document.getElementById('bulkWaProgressText');
  if (progressText) progressText.innerText = `${bulkWhatsAppCurrentIndex + 1} من ${total}`;

  const progressBar = document.getElementById('bulkWaProgressBar');
  if (progressBar) progressBar.style.width = `${Math.round(((bulkWhatsAppCurrentIndex + 1) / total) * 100)}%`;

  const nameEl = document.getElementById('bulkWaCurrentName');
  if (nameEl) nameEl.innerText = customer.name;

  const phoneEl = document.getElementById('bulkWaCurrentPhone');
  if (phoneEl) phoneEl.innerText = customer.phone;

  const msgEl = document.getElementById('bulkWaPreviewMsg');
  if (msgEl) msgEl.innerText = fullMsg;

  const btnEl = document.getElementById('bulkWaSendNextBtn');
  if (btnEl) {
    const isLast = (bulkWhatsAppCurrentIndex === total - 1);
    btnEl.innerHTML = isLast
      ? `<i class="fa-brands fa-whatsapp text-base"></i> إرسال للعميل الأخير وإنهاء الحملة ✔`
      : `<i class="fa-brands fa-whatsapp text-base"></i> إرسال لـ (${customer.name}) والانتقال للتالي ⬅️`;
  }
}

function sendCurrentAndAdvanceBulkQueue() {
  const customer = bulkWhatsAppQueueList[bulkWhatsAppCurrentIndex];
  if (!customer) return;
  sendPromoWhatsAppToCustomer(customer.name, customer.phone);
  bulkWhatsAppCurrentIndex++;
  renderBulkQueueStepUI();
}

function skipCurrentInBulkQueue() {
  bulkWhatsAppCurrentIndex++;
  renderBulkQueueStepUI();
}

function openBroadcastPromoModal() {
  const saved = localStorage.getItem(STORAGE_KEY_PROMO_TEMPLATE) || 
`عميلنا العزيز 🌸\nتحية طيبة من معرض أولاد العبد للأجهزة الكهربائية والمنزلية 🏢\nيسعدنا إبلاغ سيادتكم بوصول تشكيلة جديدة من الأجهزة بأفضل الأسعار وأنظمة تقسيط ميسرة!\nتشرفنا زيارتكم في المعرض للاستفادة من العروض ✨`;
  const el = document.getElementById('promoCustomMessageInput');
  if (el) el.value = saved;
  openModal('broadcastPromoModal');
}

function saveAndApplyPromoMessage() {
  const el = document.getElementById('promoCustomMessageInput');
  if (el) localStorage.setItem(STORAGE_KEY_PROMO_TEMPLATE, el.value.trim());
  closeModal('broadcastPromoModal');
  showToast('تم حفظ نص العرض بنجاح ✔', 'success');
}

function sendPromoWhatsAppToCustomer(name, phone) {
  const template = localStorage.getItem(STORAGE_KEY_PROMO_TEMPLATE) || 'أقوى العروض من معرض أولاد العبد للأجهزة الكهربائية!';
  const cleanPhone = normalizePhoneKey(phone);
  window.open(`https://wa.me/2${cleanPhone}?text=${encodeURIComponent(`أهلاً بحضرتك أستاذ ${name} 🌸\n` + template)}`, '_blank');
}

// =================== ماسح الباركود ===================
function openBarcodeScanner(targetMode) {
  currentTargetInputIdForScanner = targetMode;
  openModal('barcodeScannerModal');
  const config = { fps: 15, qrbox: { width: 250, height: 160 } };
  html5QrCodeScannerInstance = new Html5Qrcode("barcode-scanner-box");
  html5QrCodeScannerInstance.start({ facingMode: "environment" }, config, (decoded) => {
    closeBarcodeScanner();
    if (currentTargetInputIdForScanner === 'home_inquiry') {
      executeDeviceInquiryByBarcode(decoded.trim());
    } else {
      const inEl = document.getElementById(currentTargetInputIdForScanner);
      if (inEl) inEl.value = decoded.trim();
    }
  }, () => {}).catch(() => { alert("تعذر فتح الكاميرا."); closeBarcodeScanner(); });
}

function closeBarcodeScanner() {
  if (html5QrCodeScannerInstance) {
    html5QrCodeScannerInstance.stop().then(() => { html5QrCodeScannerInstance.clear(); html5QrCodeScannerInstance = null; }).catch(() => { html5QrCodeScannerInstance = null; });
  }
  closeModal('barcodeScannerModal');
}

function executeDeviceInquiryByBarcode(barcode) {
  const inventory = buildDynamicInventory();
  const item = inventory.find(i => (i.barcode && i.barcode.toLowerCase() === barcode.toLowerCase()) || (i.name && i.name.toLowerCase().includes(barcode.toLowerCase())));
  const content = document.getElementById('deviceInquiryResultContent');
  if (!content) return;

  if (!item) {
    lastInquiredDeviceObject = null;
    content.innerHTML = `<div class="p-4 bg-rose-500/10 text-rose-500 rounded-2xl text-center text-xs">الصنف غير مسجل بالمخزن!</div>`;
  } else {
    lastInquiredDeviceObject = item;
    content.innerHTML = `
      <div class="p-3 bg-slate-50 dark:bg-slate-900 rounded-2xl space-y-2 text-xs">
        <h4 class="font-bold text-slate-900 dark:text-white">${item.name}</h4>
        <p>المورد: ${item.supplierName} | باركود: ${item.barcode}</p>
        <p>الرصيد المتاح: <b class="text-blue-600 dark:text-cyan-400">${item.currentQty} قطع</b></p>
        <p>سعر الكاش: <b class="text-emerald-600 dark:text-emerald-400">${item.cashPrice.toLocaleString()} ج</b></p>
      </div>
    `;
  }
  openModal('deviceInquiryModal');
}

function proceedToSellInquiredDevice() {
  if (!lastInquiredDeviceObject) return;
  closeModal('deviceInquiryModal');
  openModal('newSaleModal');
  applyDeviceFromStock(lastInquiredDeviceObject.itemId);
      }
