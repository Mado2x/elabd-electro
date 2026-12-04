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
let currentEditingSupplierId = null;
let currentEditingSupplierItemId = null;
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
      text: 'أدخل الرقم السري للمتابعة (الحذف، التصفير، أو التعديل):',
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
        const phonesText = cnt.customerPhone2 ? `${cnt.customerPhone} / ${cnt.customerPhone2}` : cnt.customerPhone;
        dueTableBody.innerHTML += `
          <tr>
            <td class="p-2.5 font-bold text-slate-900 dark:text-white">${cnt.customerName}<br><span class="text-[10px] text-slate-500 dark:text-slate-400">${phonesText}</span></td>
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
    const phone2 = (cnt.customerPhone2 || '').toString().trim();
    if (!phone) return;
    if (!clientsMap[phone]) {
      clientsMap[phone] = {
        clientCode: cnt.clientCode || (idx + 1),
        customerName: cnt.customerName || 'عميل غير مسجل',
        customerPhone: phone,
        customerPhone2: phone2,
        nationalId: cnt.nationalId || '--',
        guarantorName: cnt.guarantorName || '--',
        guarantorPhone: cnt.guarantorPhone || '--',
        invoices: [],
        totalGrand: 0,
        totalPaid: 0,
        totalRemaining: 0
      };
    } else if (!clientsMap[phone].customerPhone2 && phone2) {
      clientsMap[phone].customerPhone2 = phone2;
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
           (cl.customerPhone2 || '').includes(search) ||
           (cl.nationalId || '').toString().includes(search) ||
           (cl.guarantorName || '').toLowerCase().includes(search);
  });

  if (clientsList.length === 0) {
    tbody.innerHTML = '<tr><td colspan="9" class="p-6 text-center text-slate-500">لا يوجد عملاء أو أقساط مسجلة بعد.</td></tr>';
    return;
  }

  clientsList.forEach(cl => {
    const phonesDisplay = cl.customerPhone2 ? `${cl.customerPhone} / ${cl.customerPhone2}` : cl.customerPhone;
    tbody.innerHTML += `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition">
        <td class="p-2.5 text-center font-black text-blue-600 dark:text-cyan-400 font-mono text-sm">#${cl.clientCode}</td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white cursor-pointer hover:text-blue-500 transition" onclick="openCustomerProfileModal('${cl.customerPhone}')">
          <span class="flex items-center gap-2">
            <i class="fa-solid fa-folder-open text-amber-500 text-xs"></i>
            <span class="underline decoration-slate-400 dark:decoration-slate-700 underline-offset-4">${cl.customerName}</span>
          </span>
          <span class="text-[10px] text-slate-400 font-normal block mt-0.5">بطاقة: ${cl.nationalId} | هاتف: ${phonesDisplay}</span>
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
          <div class="inline-flex items-center gap-1">
            <a href="tel:${cl.customerPhone}" class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400 border border-slate-200 dark:border-slate-700 transition" title="اتصال بالهاتف 1">
              <i class="fa-solid fa-phone text-xs"></i>
            </a>
            ${cl.customerPhone2 ? `
              <a href="tel:${cl.customerPhone2}" class="inline-flex items-center justify-center w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 border border-slate-200 dark:border-slate-700 transition" title="اتصال بالهاتف 2">
                <i class="fa-solid fa-phone-flip text-xs"></i>
              </a>
            ` : ''}
          </div>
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
  const phone2 = contracts.map(c => c.customerPhone2).find(p => p && String(p).trim()) || '';

  const elCode = document.getElementById('cpModalClientCode');
  if (elCode) elCode.innerText = `كود: #${firstCnt.clientCode || 1}`;
  const elName = document.getElementById('cpModalCustomerName');
  if (elName) elName.innerText = firstCnt.customerName || '--';
  const elPhLink = document.getElementById('cpModalCustomerPhoneLink');
  if (elPhLink) { elPhLink.innerText = firstCnt.customerPhone || '--'; elPhLink.href = `tel:${firstCnt.customerPhone}`; }

  const ph2Wrap = document.getElementById('cpModalCustomerPhone2Wrap');
  const ph2Link = document.getElementById('cpModalCustomerPhone2Link');
  if (ph2Wrap && ph2Link) {
    if (phone2) {
      ph2Wrap.classList.remove('hidden');
      ph2Link.innerText = phone2;
      ph2Link.href = `tel:${phone2}`;
    } else {
      ph2Wrap.classList.add('hidden');
    }
  }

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

  const typeSelect = document.getElementById('saleTypeSelect');
  if (typeSelect) { typeSelect.value = 'installment'; toggleInstallmentFields(); }

  const nameInput = document.getElementById('saleCustomerName');
  if (nameInput) nameInput.value = cl.customerName || '';
  const phoneInput = document.getElementById('saleCustomerPhone');
  if (phoneInput) phoneInput.value = cl.customerPhone || '';
  const phone2Input = document.getElementById('saleCustomerPhone2');
  if (phone2Input) phone2Input.value = cl.customerPhone2 || '';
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
          <button onclick="deleteSaleInvoice('${cnt.id}')" class="px-3 py-1.5 bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/30 rounded-xl text-xs font-bold">
            <i class="fa-solid fa-trash-can"></i> حذف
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
  const phonesLine = contract.customerPhone2 ? `${contract.customerPhone} / ${contract.customerPhone2}` : contract.customerPhone;
  const html = `
    <div style="text-align: center; font-size: 13px; line-height: 1.5; direction: rtl;">
      <h2 style="margin: 0; font-size: 16px; font-weight: bold;">معرض أولاد العبد</h2>
      <p style="margin: 2px 0; font-size: 11px;">إيصال استلام وسداد قسط رسمي 🧾</p>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: right; font-size: 11px;">
        <p style="margin: 2px 0;"><b>كود العميل:</b> #${contract.clientCode || 1}</p>
        <p style="margin: 2px 0;"><b>اسم العميل:</b> ${contract.customerName}</p>
        <p style="margin: 2px 0;"><b>الهاتف:</b> ${phonesLine}</p>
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
    const phonesSub = s.customerPhone2 ? `${s.customerPhone} / ${s.customerPhone2}` : s.customerPhone;
    tbody.innerHTML += `
      <tr>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white cursor-pointer hover:text-blue-500" onclick="viewSingleInvoiceDetails('${s.id}')">#${s.id}</td>
        <td class="p-2.5 text-slate-500 dark:text-slate-400 font-mono text-xs">${s.date}</td>
        <td class="p-2.5 font-bold">${s.customerName}<br><span class="text-[10px] text-slate-400 font-normal">${phonesSub}</span></td>
        <td class="p-2.5 cursor-pointer hover:underline" onclick="viewSingleInvoiceDetails('${s.id}')">${s.deviceName}</td>
        <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${s.type === 'كاش' ? 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400' : 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-400'}">${s.type}</span></td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">${(parseFloat(s.totalPrice) || 0).toLocaleString()} ج.م</td>
        <td class="p-2.5 font-bold text-emerald-600 dark:text-emerald-400">${(parseFloat(s.paidImmediately) || 0).toLocaleString()} ج.م</td>
        <td class="p-2.5 text-center space-x-1 space-x-reverse whitespace-nowrap">
          <button onclick="viewSingleInvoiceDetails('${s.id}')" class="px-2 py-1 bg-blue-100 dark:bg-blue-600/20 text-blue-700 dark:text-cyan-400 rounded-lg text-xs font-bold" title="عرض">عرض 📄</button>
          <button onclick="openEditInvoiceModal('${s.id}')" class="px-2 py-1 bg-amber-100 dark:bg-amber-600/20 text-amber-700 dark:text-amber-400 rounded-lg text-xs font-bold" title="تعديل (يتطلب باسورد)">تعديل ✏️</button>
          <button onclick="deleteSaleInvoice('${s.id}')" class="px-2 py-1 bg-rose-100 dark:bg-rose-600/20 text-rose-700 dark:text-rose-400 rounded-lg text-xs font-bold hover:bg-rose-600 hover:text-white transition" title="حذف الفاتورة (يتطلب باسورد)">حذف 🗑️</button>
        </td>
      </tr>
    `;
  });
}

function deleteSaleInvoice(identifier) {
  requireOwnerAuth(() => {
    const sales = getStoredSales();
    const contracts = getStoredContracts();
    const targetSale = sales.find(s => s.id === identifier || s.contractId === identifier);
    const contractId = targetSale ? targetSale.contractId : identifier;

    const updatedSales = sales.filter(s => s.id !== identifier && s.contractId !== identifier);
    const updatedContracts = contractId ? contracts.filter(c => c.id !== contractId) : contracts;

    setStoredSales(updatedSales);
    setStoredContracts(updatedContracts);

    renderSalesTable();
    renderInstallmentsTable();
    renderInventoryTable();
    renderCustomersDirectory();
    renderDashboard();
    if (activeCustomerPhoneForProfile) closeModal('customerProfileModal');
    showToast('تم حذف الفاتورة وإرجاع الكمية للمخزن بنجاح 🗑️', 'success');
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
  ['saleCustomerName', 'saleCustomerPhone', 'saleCustomerPhone2', 'saleCustomerNationalId', 'saleGuarantorName', 'saleGuarantorPhone', 'saleGuarantorNationalId', 'saleDeviceInput', 'saleItemPriceInput', 'saleItemSerialInput'].forEach(id => {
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

  const typeSelect = document.getElementById('saleTypeSelect');
  const saleType = typeSelect ? typeSelect.value : 'cash';

  const phone2Input = document.getElementById('saleCustomerPhone2');
  const customerPhone2 = (saleType === 'installment' && phone2Input && phone2Input.value.trim()) ? phone2Input.value.trim() : '';

  const natIdInput = document.getElementById('saleCustomerNationalId');
  const nationalId = (natIdInput && natIdInput.value.trim()) ? natIdInput.value.trim() : '--';
  const gNameInput = document.getElementById('saleGuarantorName');
  const guarantorName = (gNameInput && gNameInput.value.trim()) ? gNameInput.value.trim() : '--';
  const gPhoneInput = document.getElementById('saleGuarantorPhone');
  const guarantorPhone = (gPhoneInput && gPhoneInput.value.trim()) ? gPhoneInput.value.trim() : '--';
  const gNatIdInput = document.getElementById('saleGuarantorNationalId');
  const guarantorNationalId = (gNatIdInput && gNatIdInput.value.trim()) ? gNatIdInput.value.trim() : '--';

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
      customerPhone2: '',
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
      customerPhone2: customerPhone2 || (existingClient?.customerPhone2 || ''),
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
      customerPhone2,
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

  const phonesMeta = sale.customerPhone2 ? `${sale.customerPhone} / ${sale.customerPhone2}` : sale.customerPhone;
  const metaElem = document.getElementById('vsimClientMeta');
  if (metaElem) metaElem.innerText = `العميل: ${sale.customerName} | الهاتف: ${phonesMeta} | النوع: ${sale.type}`;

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

    const phone2Box = document.getElementById('editCustomerPhone2Box');
    const phone2In = document.getElementById('editCustomerPhone2Input');
    if (phone2Box && phone2In) {
      phone2Box.classList.toggle('hidden', !isInstallment);
      phone2In.value = (targetContract && targetContract.customerPhone2) || (targetSale && targetSale.customerPhone2) || '';
    }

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
  const phone2In = document.getElementById('editCustomerPhone2Input');
  const serIn = document.getElementById('editSerialInput');
  const qtyIn = document.getElementById('editQuantityInput');
  const upIn = document.getElementById('editUnitPriceInput');
  const devIn = document.getElementById('editDeviceRawNameInput');

  if (!nameIn || !phoneIn || !qtyIn || !upIn) return;
  const newCustName = nameIn.value.trim();
  const newCustPhone = phoneIn.value.trim();
  const newCustPhone2 = phone2In ? phone2In.value.trim() : '';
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
    targetContract.customerPhone2 = newCustPhone2;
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
    if (targetSale.type === 'تقسيط') targetSale.customerPhone2 = newCustPhone2;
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
        <td class="p-2.5 text-center space-x-2 space-x-reverse whitespace-nowrap">
          <button onclick="openEditSupplierItemModal('${sup.id}', '${it.id}')" class="text-amber-500 hover:text-amber-400" title="تعديل الصنف (يتطلب باسورد)"><i class="fa-solid fa-pen-to-square"></i></button>
          <button onclick="deleteSupplierItem('${sup.id}', '${it.id}')" class="text-rose-500 hover:text-rose-400" title="حذف الصنف (يتطلب باسورد)"><i class="fa-solid fa-trash-can"></i></button>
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
      <div class="flex flex-wrap gap-2">
        <button onclick="openAddShipmentModal('${sup.id}')" class="px-3 py-1.5 bg-purple-600 text-white rounded-xl text-xs font-bold shadow">
          <i class="fa-solid fa-boxes-packing"></i> تنزيل توريد
        </button>
        <button onclick="paySupplierPrompt('${sup.id}')" class="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold shadow">
          <i class="fa-solid fa-hand-holding-dollar"></i> سداد دفعة
        </button>
        <button onclick="openEditSupplierProfileModal('${sup.id}')" class="px-3 py-1.5 bg-amber-500/15 hover:bg-amber-500 text-amber-600 dark:text-amber-300 hover:text-white border border-amber-500/30 rounded-xl text-xs font-bold transition" title="تعديل بيانات المورد">
          <i class="fa-solid fa-pen-to-square"></i> تعديل المورد
        </button>
        <button onclick="deleteSupplierProfile('${sup.id}')" class="px-3 py-1.5 bg-rose-500/15 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-500/30 rounded-xl text-xs font-bold transition" title="حذف المورد بالكامل">
          <i class="fa-solid fa-trash-can"></i> حذف المورد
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
            <th class="p-2.5 text-center">إجراءات</th>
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
  const nIn = document.getElementById('newSupNameInput');
  const pIn = document.getElementById('newSupPhoneInput');
  const aIn = document.getElementById('newSupAddressInput');
  if (!nIn || !pIn) return;
  const name = nIn.value.trim();
  const phone = pIn.value.trim();
  const address = aIn ? aIn.value.trim() : '';
  if (!name || !phone) { alert('يرجى كتابة اسم المورد ورقم الهاتف.'); return; }

  const suppliers = getDetailedSuppliers();
  const newSup = { id: 'SUP-' + (suppliers.length + 1) + '-' + Date.now().toString().slice(-3), name, phone, address, items: [] };
  suppliers.push(newSup);
  setDetailedSuppliers(suppliers);
  selectedSupplierId = newSup.id;
  nIn.value = ''; pIn.value = ''; if (aIn) aIn.value = '';
  closeModal('addNewSupplierProfileModal');
  renderSuppliersTable();
  showToast(`تم إنشاء حساب المورد (${name})`, 'success');
}

function openEditSupplierProfileModal(supId) {
  requireOwnerAuth(() => {
    const sup = getDetailedSuppliers().find(s => s.id === supId);
    if (!sup) return;
    currentEditingSupplierId = supId;
    document.getElementById('editSupNameInput').value = sup.name || '';
    document.getElementById('editSupPhoneInput').value = sup.phone || '';
    document.getElementById('editSupAddressInput').value = sup.address || '';
    openModal('editSupplierProfileModal');
  });
}

function handleSaveSupplierProfileEdits() {
  const name = document.getElementById('editSupNameInput').value.trim();
  const phone = document.getElementById('editSupPhoneInput').value.trim();
  const address = document.getElementById('editSupAddressInput').value.trim();
  if (!name || !phone) { alert('يرجى كتابة اسم المورد ورقم الهاتف.'); return; }

  const suppliers = getDetailedSuppliers();
  const sup = suppliers.find(s => s.id === currentEditingSupplierId);
  if (sup) {
    sup.name = name;
    sup.phone = phone;
    sup.address = address;
    setDetailedSuppliers(suppliers);
    closeModal('editSupplierProfileModal');
    renderSuppliersTable();
    renderInventoryTable();
    showToast('تم تعديل بيانات المورد بنجاح ✅', 'success');
  }
}

function deleteSupplierProfile(supId) {
  requireOwnerAuth(() => {
    const suppliers = getDetailedSuppliers().filter(s => s.id !== supId);
    setDetailedSuppliers(suppliers);
    selectedSupplierId = suppliers.length > 0 ? suppliers[0].id : null;
    renderSuppliersTable();
    renderInventoryTable();
    renderDashboard();
    showToast('تم حذف المورد وجميع توريداته بنجاح 🗑️', 'success');
  });
}

function openAddShipmentModal(supId) {
  selectedSupplierId = supId;
  const sup = getDetailedSuppliers().find(s => s.id === supId);
  if (!sup) return;
  const nameElem = document.getElementById('shipmentSupplierName');
  if (nameElem) nameElem.innerText = sup.name;
  currentSupplierShipmentCart = [];
  renderSupplierCartTable();

  const dt = getFormattedDateTimeNow();
  const dateIn = document.getElementById('supplierCartDateInput');
  if (dateIn) dateIn.value = dt.date;
  const paidIn = document.getElementById('supplierCartPaidInput');
  if (paidIn) paidIn.value = '0';

  openModal('addSupplierShipmentModal');
}

function addItemToSupplierCart() {
  const nIn = document.getElementById('shipItemNameInput');
  const qIn = document.getElementById('shipItemQtyInput');
  const pIn = document.getElementById('shipItemPriceInput');
  const bIn = document.getElementById('shipItemBarcodeInput');
  if (!nIn || !qIn || !pIn) return;
  const name = nIn.value.trim();
  const qty = parseInt(qIn.value);
  const price = parseFloat(pIn.value);
  const barcode = (bIn && bIn.value.trim()) ? bIn.value.trim() : '';

  if (!name || isNaN(qty) || qty < 1 || isNaN(price) || price <= 0) { alert('يرجى إدخال اسم الصنف، الكمية، وسعر الشراء.'); return; }

  currentSupplierShipmentCart.push({
    id: 'ITM-' + Date.now() + '-' + Math.floor(Math.random() * 100),
    name,
    barcode: barcode || ('BAR-' + Math.floor(100000 + Math.random() * 900000)),
    qty,
    unitPrice: price,
    total: qty * price
  });
  nIn.value = ''; qIn.value = '1'; pIn.value = ''; if (bIn) bIn.value = '';
  renderSupplierCartTable();
}

function renderSupplierCartTable() {
  const tbody = document.getElementById('supplierCartTbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  let grandTotal = 0;

  currentSupplierShipmentCart.forEach((it, idx) => {
    grandTotal += it.total;
    tbody.innerHTML += `
      <tr>
        <td class="p-2 font-bold text-slate-900 dark:text-white">${it.name}</td>
        <td class="p-2 font-mono text-xs text-cyan-600 dark:text-cyan-400">${it.barcode}</td>
        <td class="p-2 text-center font-bold">${it.qty}</td>
        <td class="p-2">${it.unitPrice.toLocaleString()} ج</td>
        <td class="p-2 font-bold">${it.total.toLocaleString()} ج</td>
        <td class="p-2 text-center"><button onclick="removeSupplierCartItem(${idx})" class="text-rose-500"><i class="fa-solid fa-xmark"></i></button></td>
      </tr>
    `;
  });

  if (currentSupplierShipmentCart.length === 0) tbody.innerHTML = '<tr><td colspan="6" class="p-4 text-center text-slate-400">السلة فارغة. أضف أصناف الفاتورة أولاً.</td></tr>';
  const gTot = document.getElementById('supplierCartGrandTotal');
  if (gTot) gTot.innerText = `${grandTotal.toLocaleString()} ج.م`;
}

function removeSupplierCartItem(idx) { currentSupplierShipmentCart.splice(idx, 1); renderSupplierCartTable(); }

function handleSaveMultiItemSupplierInvoice() {
  if (currentSupplierShipmentCart.length === 0) { alert('يرجى إضافة صنف واحد على الأقل.'); return; }
  const suppliers = getDetailedSuppliers();
  const sup = suppliers.find(s => s.id === selectedSupplierId);
  if (!sup) return;

  const dateIn = document.getElementById('supplierCartDateInput');
  const paidIn = document.getElementById('supplierCartPaidInput');
  const dt = getFormattedDateTimeNow();
  const dateStr = (dateIn && dateIn.value) ? dateIn.value : dt.date;
  let totalPaid = paidIn ? (parseFloat(paidIn.value) || 0) : 0;

  let grandTotal = 0;
  currentSupplierShipmentCart.forEach(it => grandTotal += it.total);

  if (totalPaid > 0) {
    logActionToActiveShift('supplier', 'سداد لمورد', `${sup.name} (فاتورة توريد)`, totalPaid);
  }

  let remainingPaid = totalPaid;
  currentSupplierShipmentCart.forEach(it => {
    const sharePaid = grandTotal > 0 ? Math.min(it.total, Math.round(remainingPaid * (it.total / grandTotal))) : 0;
    sup.items.push({ id: it.id, name: it.name, barcode: it.barcode, qty: it.qty, unitPrice: it.unitPrice, total: it.total, paid: sharePaid, remaining: Math.max(0, it.total - sharePaid), date: dateStr });
  });

  setDetailedSuppliers(suppliers);
  closeModal('addSupplierShipmentModal');
  renderSuppliersTable();
  renderInventoryTable();
  renderDashboard();
  showToast('تم تنزيل الفاتورة وتحديث المخزن بنجاح.', 'success');
}

function openEditSupplierItemModal(supId, itemId) {
  requireOwnerAuth(() => {
    const sup = getDetailedSuppliers().find(s => s.id === supId);
    const item = sup ? (sup.items || []).find(it => it.id === itemId) : null;
    if (!item) return;

    currentEditingSupplierId = supId;
    currentEditingSupplierItemId = itemId;
    document.getElementById('editSupItemNameInput').value = item.name || '';
    document.getElementById('editSupItemQtyInput').value = item.qty || 1;
    document.getElementById('editSupItemPriceInput').value = item.unitPrice || 0;
    document.getElementById('editSupItemPaidInput').value = item.paid || 0;
    document.getElementById('editSupItemDateInput').value = item.date || '';
    openModal('editSupplierItemModal');
  });
}

function handleSaveSupplierItemEdits() {
  const name = document.getElementById('editSupItemNameInput').value.trim();
  const qty = parseInt(document.getElementById('editSupItemQtyInput').value) || 0;
  const unitPrice = parseFloat(document.getElementById('editSupItemPriceInput').value) || 0;
  const paid = parseFloat(document.getElementById('editSupItemPaidInput').value) || 0;
  const date = document.getElementById('editSupItemDateInput').value;

  if (!name || qty < 1 || unitPrice < 0) { alert('يرجى إدخال بيانات صحيحة للصنف.'); return; }

  const suppliers = getDetailedSuppliers();
  const sup = suppliers.find(s => s.id === currentEditingSupplierId);
  const item = sup ? (sup.items || []).find(it => it.id === currentEditingSupplierItemId) : null;
  if (item) {
    item.name = name;
    item.qty = qty;
    item.unitPrice = unitPrice;
    item.total = qty * unitPrice;
    item.paid = paid;
    item.remaining = Math.max(0, item.total - paid);
    if (date) item.date = date;

    setDetailedSuppliers(suppliers);
    closeModal('editSupplierItemModal');
    renderSuppliersTable();
    renderInventoryTable();
    renderDashboard();
    showToast('تم تعديل حركة التوريد وتحديث المخزن بنجاح ✅', 'success');
  }
}

function deleteSupplierItem(supId, itemId) {
  requireOwnerAuth(() => {
    const suppliers = getDetailedSuppliers();
    const sup = suppliers.find(s => s.id === supId);
    if (!sup) return;
    sup.items = (sup.items || []).filter(it => it.id !== itemId);
    setDetailedSuppliers(suppliers);
    renderSuppliersTable();
    renderInventoryTable();
    renderDashboard();
    showToast('تم حذف البند بنجاح.', 'success');
  });
}

function paySupplierPrompt(supId) {
  const suppliers = getDetailedSuppliers();
  const sup = suppliers.find(s => s.id === supId);
  if (!sup) return;

  let grandTotal = 0, grandPaid = 0;
  (sup.items || []).forEach(it => { grandTotal += (parseFloat(it.total) || 0); grandPaid += (parseFloat(it.paid) || 0); });
  const grandRemaining = Math.max(0, grandTotal - grandPaid);
  if (grandRemaining <= 0) { alert('هذا المورد خالص تماماً.'); return; }

  const amountStr = prompt(`إجمالي المتبقي للمورد (${sup.name}): ${grandRemaining.toLocaleString()} ج.م\nاكتب المبلغ المسدد له الآن:`);
  if (!amountStr) return;
  let paidAmount = parseFloat(amountStr);
  if (isNaN(paidAmount) || paidAmount <= 0) { alert('مبلغ غير صحيح.'); return; }

  logActionToActiveShift('supplier', 'سداد دفعة لمورد', sup.name, paidAmount);

  for (let it of (sup.items || [])) {
    if (paidAmount <= 0) break;
    const rem = Math.max(0, (parseFloat(it.total) || 0) - (parseFloat(it.paid) || 0));
    if (rem > 0) {
      const add = Math.min(rem, paidAmount);
      it.paid = (parseFloat(it.paid) || 0) + add;
      it.remaining = Math.max(0, (parseFloat(it.total) || 0) - it.paid);
      paidAmount -= add;
    }
  }
  setDetailedSuppliers(suppliers);
  renderSuppliersTable();
  renderDashboard();
  showToast('تم تسجيل السداد بنجاح.', 'success');
}

// =================== المخزن (تنبيهات النواقص وحقل/زر تحديث 🔒) ===================
function renderInventoryTable() {
  const inventory = buildDynamicInventory();
  const tbody = document.getElementById('inventoryTableBody');
  if (!tbody) return;
  const searchInput = document.getElementById('inventorySearchInput');
  const search = searchInput ? searchInput.value.trim().toLowerCase() : '';
  tbody.innerHTML = '';

  const filtered = inventory.filter(i => i.name.toLowerCase().includes(search) || (i.barcode && i.barcode.toLowerCase().includes(search)) || i.supplierName.toLowerCase().includes(search));
  if (filtered.length === 0) { tbody.innerHTML = '<tr><td colspan="7" class="p-6 text-center text-slate-500">لا توجد أصناف مطابقة في المخزن.</td></tr>'; return; }

  const visibleRows = search ? filtered : (showAllInventoryRows ? filtered : filtered.slice(0, 50));

  visibleRows.forEach((item, idx) => {
    const isOut = item.currentQty <= 0;
    const isLow = item.currentQty > 0 && item.currentQty <= 3;
    const inputId = `invPriceUpdateInput_${idx}_${String(item.itemId || idx).replace(/[^a-zA-Z0-9_-]/g, '_')}`;
    const encodedName = encodeURIComponent(item.name);

    tbody.innerHTML += `
      <tr class="${isOut ? 'bg-rose-500/5' : (isLow ? 'bg-amber-500/5' : '')}">
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">
          <div class="flex flex-wrap items-center gap-1.5">
            <span>${item.name}</span>
            ${isOut ? `<span class="px-2 py-0.5 rounded-lg bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[10px] font-black">نفذ تماماً</span>` : (isLow ? `<span class="px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-black">نواقص بالمخزن</span>` : '')}
          </div>
        </td>
        <td class="p-2.5 font-mono text-xs text-slate-500 dark:text-slate-400">${item.barcode}</td>
        <td class="p-2.5 text-xs text-slate-600 dark:text-slate-400">${item.supplierName}</td>
        <td class="p-2.5 text-center font-black ${isOut ? 'text-rose-600 dark:text-rose-400' : (isLow ? 'text-amber-600 dark:text-amber-400' : 'text-blue-600 dark:text-cyan-400')}">${item.currentQty} قطع</td>
        <td class="p-2.5 font-bold">${item.buyPrice.toLocaleString()} ج</td>
        <td class="p-2.5">
          <span class="font-black text-emerald-600 dark:text-emerald-400 text-sm block">${item.cashPrice.toLocaleString()} ج</span>
          <span class="text-[10px] text-slate-400 font-mono block">تحديث: ${item.cashPrice.toLocaleString()} ج</span>
        </td>
        <td class="p-2.5 text-center">
          <div class="inline-flex items-center justify-center gap-1.5">
            <input id="${inputId}" type="number" min="1" step="any" value="${item.cashPrice}" placeholder="سعر جديد" class="w-24 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white text-xs font-bold text-center focus:outline-none focus:border-blue-500">
            <button onclick="updateProductSellingPrice('${encodedName}', ${item.cashPrice}, '${inputId}')" class="px-2.5 py-1 bg-slate-200 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold transition whitespace-nowrap" title="تحديث السعر (يتطلب باسورد المدير)">تحديث 🔒</button>
          </div>
        </td>
      </tr>
    `;
  });

  if (!search && !showAllInventoryRows && filtered.length > 50) {
    tbody.innerHTML += `<tr><td colspan="7" class="p-3 text-center text-[11px] text-slate-400 bg-slate-50 dark:bg-slate-900/50">يتم عرض أول 50 صنفاً من أصل ${filtered.length} صنفاً — اضغط "عرض كل الأصناف" أو استخدم البحث للوصول السريع.</td></tr>`;
  }
}

function updateProductSellingPrice(encodedItemName, currentPrice, inputId = null) {
  const itemName = decodeURIComponent(encodedItemName || '');
  const inputEl = inputId ? document.getElementById(inputId) : null;
  const rawInputVal = inputEl ? parseFloat(inputEl.value) : NaN;

  requireOwnerAuth(() => {
    let p = rawInputVal;
    if (isNaN(p) || p <= 0) {
      const newPriceStr = prompt(`تحديد سعر البيع الكاش للصنف: (${itemName})\nالسعر الحالي: ${currentPrice.toLocaleString()} ج.م`, currentPrice);
      if (!newPriceStr) return;
      p = parseFloat(newPriceStr);
    }
    if (isNaN(p) || p <= 0) { alert('سعر غير صحيح.'); return; }
    const prices = getSellingPrices();
    prices[itemName] = p;
    setSellingPrices(prices);
    renderInventoryTable();
    showToast(`تم تحديث سعر (${itemName}) إلى ${p.toLocaleString()} ج.م بنجاح.`, 'success');
  });
}

// =================== المصاريف ===================
function renderExpensesTable() {
  const expenses = getStoredExpenses();
  const tbody = document.getElementById('expensesTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  if (expenses.length === 0) {
    tbody.innerHTML = '<tr><td colspan="6" class="p-6 text-center text-slate-500">لا توجد مصاريف أو نولون مسجل بعد.</td></tr>';
    return;
  }

  expenses.forEach(exp => {
    tbody.innerHTML += `
      <tr>
        <td class="p-2.5 text-slate-500 dark:text-slate-400 font-mono text-xs">${exp.dateTime || exp.date}</td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">${exp.title}</td>
        <td class="p-2.5"><span class="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px] font-bold">${exp.category}</span></td>
        <td class="p-2.5 font-black text-rose-600 dark:text-rose-400">${(parseFloat(exp.amount) || 0).toLocaleString()} ج.م</td>
        <td class="p-2.5 text-xs text-slate-500 dark:text-slate-400">${exp.notes || '--'}</td>
        <td class="p-2.5 text-center">
          <button onclick="deleteExpenseRecord('${exp.id}')" class="text-rose-500 hover:text-rose-400" title="حذف المصروف (يتطلب باسورد)"><i class="fa-solid fa-trash-can"></i></button>
        </td>
      </tr>
    `;
  });
}

function handleSaveExpense() {
  const titleIn = document.getElementById('expenseTitleInput');
  const catIn = document.getElementById('expenseCategorySelect');
  const amtIn = document.getElementById('expenseAmountInput');
  const dateIn = document.getElementById('expenseDateInput');
  const notesIn = document.getElementById('expenseNotesInput');

  const title = titleIn ? titleIn.value.trim() : '';
  const amount = amtIn ? parseFloat(amtIn.value) : 0;

  if (!title || isNaN(amount) || amount <= 0) { alert('يرجى إدخال بند المصروف والمبلغ بشكل صحيح.'); return; }

  const category = catIn ? catIn.value : 'أخرى';
  const dt = getFormattedDateTimeNow();
  const date = (dateIn && dateIn.value) ? dateIn.value : dt.date;
  const notes = notesIn ? notesIn.value.trim() : '';

  const expenses = getStoredExpenses();
  expenses.unshift({
    id: 'EXP-' + Date.now(),
    title,
    category,
    amount,
    date,
    dateTime: `${date} (${dt.time})`,
    notes
  });
  setStoredExpenses(expenses);

  logActionToActiveShift('expense', `مصروف (${category})`, title, amount);

  titleIn.value = ''; amtIn.value = ''; if (notesIn) notesIn.value = '';
  closeModal('addExpenseModal');
  renderExpensesTable();
  renderDashboard();
  showToast('تم تسجيل المصروف وخصمه من الرصيد بنجاح.', 'success');
}

function deleteExpenseRecord(id) {
  requireOwnerAuth(() => {
    const expenses = getStoredExpenses().filter(e => e.id !== id);
    setStoredExpenses(expenses);
    renderExpensesTable();
    renderDashboard();
    showToast('تم حذف المصروف بنجاح.', 'success');
  });
}

// =================== دليل العملاء وحملات الدعاية عبر الواتساب ===================
function getPromoTemplateText() {
  const saved = localStorage.getItem(STORAGE_KEY_PROMO_TEMPLATE);
  if (saved && saved.trim()) return saved;
  return `عروض حصرية ومميزة من معرض أولاد العبد للأجهزة الكهربائية والمنزلية 🏢✨

أهلاً بك يا فندم، يسعدنا تواصلكم الدائم معنا!
تتوفر لدينا أحدث موديلات الثلاجات، الغسالات، الشاشات، والبوتاجازات بأسعار كاش منافسة وأنظمة تقسيط مريحة جداً 💰📦

للاستفسار عن الأسعار الحالية أو حجز جهازك، يسعدنا ردك هنا أو تشريفك بالمعرض 🌸`;
}

function openBroadcastPromoModal() {
  const ta = document.getElementById('promoCustomMessageInput');
  if (ta) ta.value = getPromoTemplateText();
  openModal('broadcastPromoModal');
}

function saveAndApplyPromoMessage() {
  const ta = document.getElementById('promoCustomMessageInput');
  if (!ta || !ta.value.trim()) { alert('يرجى كتابة نص رسالة العرض أولاً.'); return; }
  localStorage.setItem(STORAGE_KEY_PROMO_TEMPLATE, ta.value.trim());
  closeModal('broadcastPromoModal');
  showToast('تم حفظ نص العرض الترويجي بنجاح ✅', 'success');
}

function collectAllUniqueCustomers() {
  const sales = getStoredSales();
  const contracts = getStoredContracts();
  const map = {};

  contracts.forEach((cnt, idx) => {
    const ph = (cnt.customerPhone || '').toString().trim();
    if (!ph) return;
    if (!map[ph]) {
      map[ph] = {
        code: cnt.clientCode || (idx + 1),
        name: cnt.customerName || 'عميل قسط',
        phone: ph,
        phone2: (cnt.customerPhone2 || '').toString().trim(),
        typeLabel: 'تقسيط',
        totalSpent: 0
      };
    } else if (!map[ph].phone2 && cnt.customerPhone2) {
      map[ph].phone2 = cnt.customerPhone2.toString().trim();
    }
    map[ph].totalSpent += (parseFloat(cnt.totalWithInterest) || 0);
  });

  sales.forEach((s, idx) => {
    const ph = (s.customerPhone || '').toString().trim();
    if (!ph) return;
    if (!map[ph]) {
      map[ph] = {
        code: 'C-' + (idx + 1),
        name: s.customerName || 'عميل كاش',
        phone: ph,
        phone2: (s.customerPhone2 || '').toString().trim(),
        typeLabel: s.type || 'كاش',
        totalSpent: 0
      };
    } else if (map[ph].typeLabel !== 'تقسيط') {
      map[ph].typeLabel = s.type || map[ph].typeLabel;
    }
    if (s.type === 'كاش') {
      map[ph].totalSpent += (parseFloat(s.totalPrice) || 0);
    }
  });

  return Object.values(map);
}

function getFilteredCustomersList() {
  const all = collectAllUniqueCustomers();
  const searchInput = document.getElementById('customersSearchInput');
  const q = searchInput ? searchInput.value.trim().toLowerCase() : '';
  if (!q) return all;
  return all.filter(c =>
    (c.name || '').toLowerCase().includes(q) ||
    (c.phone || '').includes(q) ||
    (c.phone2 || '').includes(q) ||
    String(c.code).toLowerCase().includes(q)
  );
}

function updateSelectedCustomersCounter() {
  const badge = document.getElementById('selectedCustomersCountBadge');
  if (badge) badge.innerText = selectedBulkCustomersSet.size;
}

function toggleCustomerBulkSelection(phone, checked) {
  if (checked) selectedBulkCustomersSet.add(phone);
  else selectedBulkCustomersSet.delete(phone);
  updateSelectedCustomersCounter();
}

function selectAllVisibleCustomers(checked) {
  const list = getFilteredCustomersList();
  list.forEach(c => {
    if (checked) selectedBulkCustomersSet.add(c.phone);
    else selectedBulkCustomersSet.delete(c.phone);
  });
  const masterCb = document.getElementById('selectAllCustomersCheckbox');
  if (masterCb) masterCb.checked = checked;
  renderCustomersDirectory();
}

function sendSinglePromoWhatsApp(phone, name) {
  const cleanPhone = (phone || '').toString().replace(/[^0-9]/g, '');
  if (!cleanPhone) { alert('رقم الهاتف غير متاح.'); return; }
  const personalizedMsg = `أهلاً بك يا أستاذ / ${name} 🌟\n\n${getPromoTemplateText()}`;
  window.open(`https://wa.me/2${cleanPhone}?text=${encodeURIComponent(personalizedMsg)}`, '_blank');
}

function startBulkWhatsAppCampaign() {
  const all = collectAllUniqueCustomers();
  const targets = all.filter(c => selectedBulkCustomersSet.has(c.phone));

  if (targets.length === 0) {
    alert('يرجى تحديد عميل واحد على الأقل من القائمة قبل بدء الإرسال الجماعي.');
    return;
  }

  bulkWhatsAppQueueList = targets;
  bulkWhatsAppCurrentIndex = 0;
  renderBulkWhatsAppQueueStep();
  openModal('bulkWhatsAppQueueModal');
}

function renderBulkWhatsAppQueueStep() {
  const total = bulkWhatsAppQueueList.length;
  const idx = bulkWhatsAppCurrentIndex;

  if (idx >= total) {
    closeModal('bulkWhatsAppQueueModal');
    showToast(`تم إتمام حملة الإرسال الجماعي لعدد (${total}) عملاء بنجاح 🎉`, 'success');
    return;
  }

  const currentCust = bulkWhatsAppQueueList[idx];
  const progressPct = Math.round(((idx + 1) / total) * 100);

  const progText = document.getElementById('bulkWaProgressText');
  if (progText) progText.innerText = `${idx + 1} من ${total}`;

  const progBar = document.getElementById('bulkWaProgressBar');
  if (progBar) progBar.style.width = `${progressPct}%`;

  const nameEl = document.getElementById('bulkWaCurrentName');
  if (nameEl) nameEl.innerText = currentCust.name;

  const phoneEl = document.getElementById('bulkWaCurrentPhone');
  if (phoneEl) {
    phoneEl.innerText = currentCust.phone2 ? `${currentCust.phone} / ${currentCust.phone2}` : currentCust.phone;
  }

  const previewEl = document.getElementById('bulkWaPreviewMsg');
  if (previewEl) previewEl.innerText = `أهلاً بك يا أستاذ / ${currentCust.name} 🌟\n\n${getPromoTemplateText()}`;
}

function sendCurrentAndAdvanceBulkQueue() {
  const currentCust = bulkWhatsAppQueueList[bulkWhatsAppCurrentIndex];
  if (currentCust) {
    sendSinglePromoWhatsApp(currentCust.phone, currentCust.name);
  }
  bulkWhatsAppCurrentIndex++;
  renderBulkWhatsAppQueueStep();
}

function skipCurrentInBulkQueue() {
  bulkWhatsAppCurrentIndex++;
  renderBulkWhatsAppQueueStep();
}

function renderCustomersDirectory() {
  const tbody = document.getElementById('customersDirectoryTableBody');
  if (!tbody) return;
  const list = getFilteredCustomersList();
  updateSelectedCustomersCounter();
  tbody.innerHTML = '';

  if (list.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="p-6 text-center text-slate-500">لا يوجد عملاء مطابقون للبحث.</td></tr>';
    return;
  }

  list.forEach(c => {
    const isChecked = selectedBulkCustomersSet.has(c.phone);
    const phonesDisplay = c.phone2 ? `${c.phone}<br><span class="text-[10px] text-cyan-500">${c.phone2}</span>` : c.phone;
    tbody.innerHTML += `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition">
        <td class="p-2.5 text-center">
          <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleCustomerBulkSelection('${c.phone}', this.checked)" class="w-4 h-4 accent-emerald-600 rounded cursor-pointer">
        </td>
        <td class="p-2.5 font-mono font-bold text-blue-600 dark:text-cyan-400">#${c.code}</td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">${c.name}</td>
        <td class="p-2.5 font-mono text-xs">${phonesDisplay}</td>
        <td class="p-2.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${c.typeLabel === 'تقسيط' ? 'bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300' : 'bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'}">${c.typeLabel}</span></td>
        <td class="p-2.5 font-bold text-slate-900 dark:text-white">${c.totalSpent.toLocaleString()} ج.م</td>
        <td class="p-2.5 text-center">
          <button onclick="sendSinglePromoWhatsApp('${c.phone}', '${c.name.replace(/'/g, "\\'")}')" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow">
            <i class="fa-brands fa-whatsapp"></i> إرسال عرض
          </button>
        </td>
      </tr>
    `;
  });
}

// =================== تقفيل الوردية اليومية والأرشيف ===================
function openDailyShiftModal() {
  const activeShift = getActiveShift() || createFreshShiftObject();

  const salesCash = parseFloat(activeShift.directSalesCash) || 0;
  const instCash = parseFloat(activeShift.installmentsCash) || 0;
  const expenses = parseFloat(activeShift.expensesDeducted) || 0;
  const netCash = salesCash + instCash - expenses;

  const sEl = document.getElementById('shiftTodaySalesCash');
  if (sEl) sEl.innerText = `${salesCash.toLocaleString()} ج`;
  const iEl = document.getElementById('shiftTodayInstCash');
  if (iEl) iEl.innerText = `${instCash.toLocaleString()} ج`;
  const eEl = document.getElementById('shiftTodayExpenses');
  if (eEl) eEl.innerText = `${expenses.toLocaleString()} ج`;
  const nEl = document.getElementById('shiftNetDrawerCash');
  if (nEl) nEl.innerText = `${netCash.toLocaleString()} ج.م`;

  const logs = activeShift.logs || [];
  const countEl = document.getElementById('activeShiftLogsCount');
  if (countEl) countEl.innerText = logs.length;

  const logsBox = document.getElementById('activeShiftLogsPreview');
  if (logsBox) {
    if (logs.length === 0) {
      logsBox.innerHTML = `<p class="text-center text-slate-400 py-2">لا توجد حركات مسجلة في الوردية المفتوحة.</p>`;
    } else {
      logsBox.innerHTML = logs.map(l => `
        <div class="flex justify-between items-center p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px]">
          <div>
            <span class="font-mono text-slate-400">${l.time}</span> - 
            <b class="text-slate-900 dark:text-white">${l.type}</b>: 
            <span class="text-slate-500 dark:text-slate-400">${l.desc}</span>
          </div>
          <b class="font-bold ${(l.type || '').includes('مصروف') ? 'text-rose-500' : 'text-emerald-500'}">${(l.amount || 0).toLocaleString()} ج</b>
        </div>
      `).join('');
    }
  }

  openModal('dailyShiftModal');
}

function closeDailyShiftAndArchive() {
  const activeShift = getActiveShift();
  if (!activeShift || activeShift.status !== 'open') {
    alert('لا توجد وردية مفتوحة لإغلاقها.');
    return;
  }

  const dt = getFormattedDateTimeNow();
  const salesCash = parseFloat(activeShift.directSalesCash) || 0;
  const instCash = parseFloat(activeShift.installmentsCash) || 0;
  const expenses = parseFloat(activeShift.expensesDeducted) || 0;
  const netCash = salesCash + instCash - expenses;

  const shiftRecord = {
    id: activeShift.id,
    date: activeShift.date || dt.date,
    openedAt: activeShift.openedAt,
    closedAt: dt.full,
    salesCash,
    instCash,
    expenses,
    netCash,
    logs: activeShift.logs || []
  };

  const archive = getStoredShiftsArchive();
  archive.unshift(shiftRecord);
  setStoredShiftsArchive(archive);

  localStorage.removeItem(STORAGE_KEY_ACTIVE_SHIFT);
  updateShiftButtonUI();

  closeModal('dailyShiftModal');
  renderShiftsArchive();
  showToast(`تم إغلاق وترحيل الوردية (${shiftRecord.id}) للأرشيف بنجاح ✅`, 'success');
}

function renderShiftsArchive() {
  const archive = getStoredShiftsArchive();
  const tbody = document.getElementById('shiftsArchiveTableBody');
  if (!tbody) return;
  tbody.innerHTML = '';

  let totalNet = 0;
  let totalExp = 0;

  archive.forEach(sh => {
    totalNet += (parseFloat(sh.netCash) || 0);
    totalExp += (parseFloat(sh.expenses) || 0);
    const logsCount = (sh.logs || []).length;

    tbody.innerHTML += `
      <tr class="hover:bg-slate-50 dark:hover:bg-slate-900/50 transition">
        <td class="p-2.5 font-mono font-bold text-blue-600 dark:text-cyan-400">${sh.id}</td>
        <td class="p-2.5 text-xs">
          <b class="text-slate-900 dark:text-white">${sh.date}</b>
          <span class="block text-[10px] text-slate-400">بدأ: ${sh.openedAt || '--'} | أقفل: ${sh.closedAt || '--'}</span>
        </td>
        <td class="p-2.5 font-bold text-slate-700 dark:text-slate-300">${(sh.salesCash || 0).toLocaleString()} ج</td>
        <td class="p-2.5 font-bold text-slate-700 dark:text-slate-300">${(sh.instCash || 0).toLocaleString()} ج</td>
        <td class="p-2.5 font-bold text-rose-500">${(sh.expenses || 0).toLocaleString()} ج</td>
        <td class="p-2.5 font-black text-emerald-600 dark:text-emerald-400 text-sm">${(sh.netCash || 0).toLocaleString()} ج</td>
        <td class="p-2.5 text-center">
          <button onclick="openShiftLogsModal('${sh.id}')" class="px-2.5 py-1 bg-blue-100 dark:bg-blue-600/20 text-blue-700 dark:text-cyan-400 rounded-lg text-xs font-bold">
            الحركات (${logsCount})
          </button>
        </td>
      </tr>
    `;
  });

  if (archive.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="p-6 text-center text-slate-500">لا يوجد ورديات مقفلة في الأرشيف بعد.</td></tr>';
  }

  const netEl = document.getElementById('archiveTotalNetCash');
  if (netEl) netEl.innerText = `${totalNet.toLocaleString()} ج.م`;
  const countEl = document.getElementById('archiveTotalShiftsCount');
  if (countEl) countEl.innerText = `${archive.length} وردية`;
  const expEl = document.getElementById('archiveTotalExpensesDeducted');
  if (expEl) expEl.innerText = `${totalExp.toLocaleString()} ج.م`;
}

function openShiftLogsModal(shiftId) {
  const archive = getStoredShiftsArchive();
  const sh = archive.find(s => s.id === shiftId);
  if (!sh) return;

  const idLabel = document.getElementById('vslShiftIdLabel');
  if (idLabel) idLabel.innerText = sh.id;

  const metaLabel = document.getElementById('vslShiftMetaLabel');
  if (metaLabel) metaLabel.innerText = `تاريخ: ${sh.date} | صافي الدرج: ${(sh.netCash || 0).toLocaleString()} ج.م`;

  const tbody = document.getElementById('vslShiftLogsTbody');
  if (tbody) {
    const logs = sh.logs || [];
    if (logs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" class="p-5 text-center text-slate-400">لا توجد حركات مسجلة في هذه الوردية.</td></tr>';
    } else {
      tbody.innerHTML = logs.map(l => `
        <tr>
          <td class="p-2.5 font-mono text-xs text-slate-400">${l.time}</td>
          <td class="p-2.5 font-bold text-slate-900 dark:text-white">${l.type}</td>
          <td class="p-2.5 text-xs">${l.desc}</td>
          <td class="p-2.5 font-bold ${(l.type || '').includes('مصروف') ? 'text-rose-500' : 'text-emerald-500'}">${(l.amount || 0).toLocaleString()} ج.م</td>
        </tr>
      `).join('');
    }
  }

  openModal('viewShiftLogsModal');
}

function exportShiftsArchiveToExcel() {
  const archive = getStoredShiftsArchive();
  if (archive.length === 0) { alert('لا يوجد تقفيلات ورديات لتصديرها.'); return; }
  const rows = [];
  archive.forEach(sh => {
    (sh.logs || []).forEach(l => {
      rows.push({
        'رقم الوردية': sh.id,
        'التاريخ': sh.date,
        'وقت الإغلاق': sh.closedAt,
        'وقت الحركة': l.time,
        'نوع الحركة': l.type,
        'البيان': l.desc,
        'المبلغ (ج.م)': l.amount || 0,
        'صافي الوردية (ج.م)': sh.netCash || 0
      });
    });
  });

  if (rows.length === 0) {
    archive.forEach(sh => {
      rows.push({
        'رقم الوردية': sh.id,
        'التاريخ': sh.date,
        'وقت الإغلاق': sh.closedAt,
        'كاش بيع مباشر': sh.salesCash || 0,
        'تحصيل أقساط': sh.instCash || 0,
        'مصاريف': sh.expenses || 0,
        'صافي الدرج (ج.م)': sh.netCash || 0
      });
    });
  }

  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "أرشيف_الورديات");
  XLSX.writeFile(wb, `ارشيف_الورديات_معرض_اولاد_العبد_${getFormattedDateTimeNow().date}.xlsx`);
}

// =================== التقرير السنوي ===================
function renderAnnualReportsView() {
  const yearSelect = document.getElementById('annualReportYearSelect');
  const year = yearSelect ? yearSelect.value : '2026';
  const searchInput = document.getElementById('annualReportSearchInput');
  const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const sales = getStoredSales();
  const inventory = buildDynamicInventory();
  const matrix = {};

  inventory.forEach(inv => {
    matrix[inv.name] = { name: inv.name, monthsQty: Array(12).fill(0), totalQty: 0, totalRev: 0 };
  });

  sales.forEach(s => {
    const dStr = s.rawDate || s.date || '';
    if (!dStr.startsWith(year)) return;
    const parts = dStr.split('-');
    if (parts.length < 2) return;
    const monthIndex = parseInt(parts[1], 10) - 1;
    if (monthIndex < 0 || monthIndex > 11) return;

    const qty = parseInt(s.quantity) || 1;
    const rev = parseFloat(s.totalPrice) || 0;
    const cleanName = s.rawDeviceName || (s.deviceName ? s.deviceName.split(' (عدد')[0] : 'صنف عام');

    if (!matrix[cleanName]) {
      matrix[cleanName] = { name: cleanName, monthsQty: Array(12).fill(0), totalQty: 0, totalRev: 0 };
    }
    matrix[cleanName].monthsQty[monthIndex] += qty;
    matrix[cleanName].totalQty += qty;
    matrix[cleanName].totalRev += rev;
  });

  const rows = Object.values(matrix).filter(row => !searchTerm || row.name.toLowerCase().includes(searchTerm));
  rows.sort((a, b) => b.totalQty - a.totalQty);

  const tbody = document.getElementById('annualReportTableBody');
  const tfoot = document.getElementById('annualReportTableFoot');
  if (!tbody || !tfoot) return;
  tbody.innerHTML = '';

  let grandTotalRevenue = 0, grandTotalPieces = 0;
  const colTotalsQty = Array(12).fill(0);

  if (rows.length === 0) {
    tbody.innerHTML = '<tr><td colspan="15" class="p-6 text-center text-slate-500">لا توجد بيانات مبيعات مسجلة لهذه السنة.</td></tr>';
  } else {
    rows.forEach(r => {
      grandTotalRevenue += r.totalRev;
      grandTotalPieces += r.totalQty;
      let monthCellsHtml = '';
      for (let m = 0; m < 12; m++) {
        const qVal = r.monthsQty[m];
        colTotalsQty[m] += qVal;
        monthCellsHtml += `<td class="p-2 font-mono text-xs ${qVal > 0 ? 'font-bold text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-900/40' : 'text-slate-400'}">${qVal > 0 ? qVal : '-'}</td>`;
      }
      tbody.innerHTML += `
        <tr class="hover:bg-slate-50 dark:hover:bg-slate-900/60 transition">
          <td class="p-2.5 text-right font-bold text-slate-900 dark:text-white sticky right-0 bg-white dark:bg-[#0e1628] z-10 border-l border-slate-200 dark:border-slate-800">${r.name}</td>
          ${monthCellsHtml}
          <td class="p-2.5 font-black text-blue-600 dark:text-cyan-400 text-sm bg-slate-100 dark:bg-slate-950/60">${r.totalQty}</td>
          <td class="p-2.5 font-bold text-emerald-600 dark:text-emerald-400 text-xs bg-slate-100 dark:bg-slate-950/60 whitespace-nowrap">${r.totalRev.toLocaleString()} ج</td>
        </tr>
      `;
    });
  }

  let footMonthCells = '';
  for (let m = 0; m < 12; m++) footMonthCells += `<td class="p-2 font-mono text-xs text-amber-600 dark:text-amber-400">${colTotalsQty[m]}</td>`;

  tfoot.innerHTML = `
    <tr>
      <td class="p-3 text-right text-slate-900 dark:text-white sticky right-0 bg-slate-200 dark:bg-slate-900 z-10">الإجمالي الشهري للقطع</td>
      ${footMonthCells}
      <td class="p-3 text-blue-600 dark:text-cyan-400 text-sm">${grandTotalPieces}</td>
      <td class="p-3 text-emerald-600 dark:text-emerald-400 text-xs whitespace-nowrap">${grandTotalRevenue.toLocaleString()} ج.م</td>
    </tr>
  `;

  const revElem = document.getElementById('annualTotalRevenueVal');
  if (revElem) revElem.innerText = `${grandTotalRevenue.toLocaleString()} ج.م`;
  const pcsElem = document.getElementById('annualTotalPiecesVal');
  if (pcsElem) pcsElem.innerText = `${grandTotalPieces} قطعة`;
  const topElem = document.getElementById('annualTopProductVal');
  if (topElem) topElem.innerText = (rows.length > 0 && rows[0].totalQty > 0) ? `${rows[0].name} (${rows[0].totalQty})` : '--';

  let bestMonthIdx = -1, bestMonthMax = 0;
  for (let m = 0; m < 12; m++) { if (colTotalsQty[m] > bestMonthMax) { bestMonthMax = colTotalsQty[m]; bestMonthIdx = m; } }
  const monthNames = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const bestElem = document.getElementById('annualBestMonthVal');
  if (bestElem) bestElem.innerText = bestMonthIdx >= 0 ? `${monthNames[bestMonthIdx]} (${bestMonthMax})` : '--';
}

function exportAnnualReportToExcel() {
  const yearSelect = document.getElementById('annualReportYearSelect');
  const year = yearSelect ? yearSelect.value : '2026';
  const sales = getStoredSales();
  const rows = [];

  sales.forEach(s => {
    const dStr = s.rawDate || s.date || '';
    if (dStr.startsWith(year)) {
      rows.push({
        'التاريخ': dStr,
        'رقم الفاتورة': s.id,
        'العميل': s.customerName,
        'الهاتف': s.customerPhone,
        'الأجهزة المباعة': s.deviceName,
        'العدد': s.quantity || 1,
        'نظام البيع': s.type,
        'الإجمالي (ج.م)': s.totalPrice || 0
      });
    }
  });

  if (rows.length === 0) { alert(`لا توجد مبيعات في سنة ${year} لتصديرها.`); return; }
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, `مبيعات_${year}`);
  XLSX.writeFile(wb, `تقرير_مبيعات_${year}_معرض_اولاد_العبد.xlsx`);
}

function exportInventoryToExcel() {
  const inv = buildDynamicInventory();
  if (inv.length === 0) { alert('المخزن فارغ ولا يوجد أصناف لتصديرها.'); return; }
  const data = inv.map(d => ({
    'الباركود': d.barcode,
    'اسم الجهاز والموديل': d.name,
    'المورد': d.supplierName,
    'الرصيد المتاح بالمخزن': d.currentQty,
    'سعر الشراء (ج.م)': d.buyPrice,
    'سعر البيع الكاش (ج.م)': d.cashPrice,
    'إجمالي قيمة المخزون كاش': d.currentQty * d.cashPrice
  }));
  const ws = XLSX.utils.json_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "جرد_المخزن");
  XLSX.writeFile(wb, `جرد_مخزن_معرض_اولاد_العبد_${getFormattedDateTimeNow().date}.xlsx`);
}

// =================== قوالب رسائل الواتساب ===================
function openChooseWhatsAppModal(contractId) {
  const cnt = getStoredContracts().find(c => c.id === contractId);
  if (!cnt) return;
  currentContractForWhatsApp = cnt;
  const el = document.getElementById('waModalCustomerName');
  if (el) el.innerText = `العميل: ${cnt.customerName} (متبقي: ${(cnt.remainingAmount || 0).toLocaleString()} ج.م)`;
  openModal('chooseWhatsAppTemplateModal');
}

function executeSendWhatsAppTemplate(type) {
  if (!currentContractForWhatsApp) return;
  const cnt = currentContractForWhatsApp;
  const cleanPhone = (cnt.customerPhone || '').toString().replace(/[^0-9]/g, '');
  const nextPending = (cnt.installments || []).find(i => i.status !== 'مدفوع بالكامل');
  const instInfo = nextPending ? `القسط رقم (#${nextPending.number}) بمبلغ (${nextPending.amount.toLocaleString()} ج.م) بتاريخ استحقاق (${nextPending.dueDate})` : 'آخر مستحقات التعاقد';

  let msg = '';
  if (type === 'friendly') {
    msg = `أهلاً بك يا أستاذ / ${cnt.customerName} 🌸\nنذكرك بلطف بموعد سداد ${instInfo} الخاص بأجهزة (${cnt.deviceName}).\nإجمالي المتبقي: ${(cnt.remainingAmount || 0).toLocaleString()} ج.م.\nشاكرين لتعاونكم الدائم مع معرض أولاد العبد.`;
  } else if (type === 'formal') {
    msg = `إشعار رسمي بالمستحقات المالية ⚖️\nمعرض أولاد العبد للأجهزة الكهربائية والمنزلية\nعناية العميل الفاضل: ${cnt.customerName}\nنحيطكم علماً بحلول استحقاق ${instInfo}.\nنرجو التفضل بمراجعة المعرض والسداد في الموعد لتجنب التأخير.`;
  } else {
    msg = `إنذار نهائي وحاسم 🛑\nمعرض أولاد العبد للأجهزة الكهربائية والمنزلية\nالسيد العميل: ${cnt.customerName} (والضامن المحترم: ${cnt.guarantorName || '--'})\nننبه بضرورة سداد ${instInfo} المتأخرة فوراً.\nإجمالي المتبقي: ${(cnt.remainingAmount || 0).toLocaleString()} ج.م.\nفي حال عدم السداد سيتم اتخاذ الإجراءات القانونية والإدارية اللازمة.`;
  }

  closeModal('chooseWhatsAppTemplateModal');
  window.open(`https://wa.me/2${cleanPhone}?text=${encodeURIComponent(msg)}`, '_blank');
}

// =================== طباعة الإيصالات والتقارير ===================
function windowPrintReceiptHTML(htmlContent) {
  const area = document.getElementById('printableReceiptArea');
  if (!area) return;
  area.innerHTML = htmlContent;
  area.classList.remove('hidden');
  window.print();
  setTimeout(() => { area.classList.add('hidden'); area.innerHTML = ''; }, 500);
}

function printCurrentViewedSaleInvoice() {
  if (!currentViewedSaleIdForPrint) return;
  const sale = getStoredSales().find(s => s.id === currentViewedSaleIdForPrint);
  if (!sale) return;

  const items = parseItemsFromRecord(sale);
  const phonesLine = sale.customerPhone2 ? `${sale.customerPhone} / ${sale.customerPhone2}` : sale.customerPhone;
  const rowsHtml = items.map(it => `
    <tr>
      <td style="padding: 4px; border-bottom: 1px dashed #ccc;">${it.name}</td>
      <td style="padding: 4px; border-bottom: 1px dashed #ccc; text-align: center;">${it.qty}</td>
      <td style="padding: 4px; border-bottom: 1px dashed #ccc; text-align: left;">${(it.total || 0).toLocaleString()}</td>
    </tr>
  `).join('');

  const html = `
    <div style="text-align: center; font-size: 13px; line-height: 1.5; direction: rtl;">
      <h2 style="margin: 0; font-size: 16px; font-weight: bold;">معرض أولاد العبد</h2>
      <p style="margin: 2px 0; font-size: 11px;">فاتورة مبيعات (${sale.type}) 🧾</p>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: right; font-size: 11px;">
        <p style="margin: 2px 0;"><b>رقم الفاتورة:</b> #${sale.id}</p>
        <p style="margin: 2px 0;"><b>الوقت والتاريخ:</b> ${sale.date}</p>
        <p style="margin: 2px 0;"><b>اسم العميل:</b> ${sale.customerName}</p>
        <p style="margin: 2px 0;"><b>الهاتف:</b> ${phonesLine}</p>
      </div>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: right;">
        <thead>
          <tr>
            <th style="border-bottom: 1px solid #000; padding: 3px;">الصنف</th>
            <th style="border-bottom: 1px solid #000; padding: 3px; text-align: center;">العدد</th>
            <th style="border-bottom: 1px solid #000; padding: 3px; text-align: left;">الإجمالي</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="padding: 4px 0; font-size: 13px; font-weight: bold;">
        <p style="margin: 2px 0;">إجمالي الفاتورة: <span>${(sale.totalPrice || 0).toLocaleString()} ج.م</span></p>
        <p style="margin: 2px 0; font-size: 11px; font-weight: normal;">المدفوع فوراً: ${(sale.paidImmediately || 0).toLocaleString()} ج.م</p>
      </div>
      <div style="border-bottom: 1px dashed #666; margin: 10px 0;"></div>
      <p style="font-size: 10px; margin: 4px 0;">شكراً لتعاملكم مع معرض أولاد العبد 🏢</p>
    </div>
  `;
  windowPrintReceiptHTML(html);
}

function printDailyShiftReport() {
  const activeShift = getActiveShift() || createFreshShiftObject();
  const dt = getFormattedDateTimeNow();
  const salesCash = parseFloat(activeShift.directSalesCash) || 0;
  const instCash = parseFloat(activeShift.installmentsCash) || 0;
  const expenses = parseFloat(activeShift.expensesDeducted) || 0;
  const netCash = salesCash + instCash - expenses;

  const html = `
    <div style="text-align: center; font-size: 13px; line-height: 1.5; direction: rtl;">
      <h2 style="margin: 0; font-size: 16px; font-weight: bold;">معرض أولاد العبد</h2>
      <p style="margin: 2px 0; font-size: 11px;">تقرير تقفيل وجرد الوردية (${activeShift.id}) 📊</p>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <div style="text-align: right; font-size: 11px;">
        <p style="margin: 2px 0;"><b>بدأ الوردية:</b> ${activeShift.openedAt}</p>
        <p style="margin: 2px 0;"><b>وقت الطباعة:</b> ${dt.full}</p>
        <p style="margin: 2px 0;"><b>كاش بيع مباشر:</b> ${salesCash.toLocaleString()} ج.م</p>
        <p style="margin: 2px 0;"><b>تحصيل أقساط:</b> ${instCash.toLocaleString()} ج.م</p>
        <p style="margin: 2px 0;"><b>مصاريف ونولون:</b> -${expenses.toLocaleString()} ج.م</p>
      </div>
      <div style="border-bottom: 1px solid #000; margin: 8px 0;"></div>
      <p style="font-size: 14px; font-weight: bold;">الصافي الفعلي بالدرج: <span>${netCash.toLocaleString()} ج.م</span></p>
    </div>
  `;
  windowPrintReceiptHTML(html);
}

// =================== ماسح الباركود بالكاميرا ===================
function openBarcodeScanner(targetId) {
  currentTargetInputIdForScanner = targetId;
  const textElem = document.getElementById('scannerInstructionText');
  if (textElem) textElem.innerText = targetId === 'home_inquiry' ? 'وجه الكاميرا نحو باركود الجهاز لمعرفة السعر والرصيد' : 'وجه الكاميرا نحو الباركود للمسح التلقائي';
  openModal('barcodeScannerModal');

  if (typeof Html5Qrcode !== 'undefined') {
    if (html5QrCodeScannerInstance) { html5QrCodeScannerInstance.stop().catch(() => {}); }
    html5QrCodeScannerInstance = new Html5Qrcode("barcode-scanner-box");
    html5QrCodeScannerInstance.start({ facingMode: "environment" }, { fps: 10, qrbox: { width: 220, height: 150 } }, (decodedText) => { handleScannedBarcodeResult(decodedText); }, () => {}).catch(() => { alert('يرجى السماح بصلاحية الكاميرا للمسح.'); closeBarcodeScanner(); });
  } else { alert('مكتبة الكاميرا غير مدعومة على هذا المتصفح.'); closeBarcodeScanner(); }
}

function handleScannedBarcodeResult(code) {
  closeBarcodeScanner();
  if (currentTargetInputIdForScanner === 'home_inquiry') handleProductBarcodeInquiry(code);
  else {
    const inp = document.getElementById(currentTargetInputIdForScanner);
    if (inp) inp.value = code;
    showToast(`تم قراءة الباركود: ${code}`, 'success');
  }
}

function closeBarcodeScanner() {
  if (html5QrCodeScannerInstance) { html5QrCodeScannerInstance.stop().then(() => { html5QrCodeScannerInstance.clear(); html5QrCodeScannerInstance = null; }).catch(() => {}); }
  closeModal('barcodeScannerModal');
}

function handleProductBarcodeInquiry(barcode) {
  const inventory = buildDynamicInventory();
  const item = inventory.find(d => d.barcode.toLowerCase() === barcode.trim().toLowerCase() || d.name.toLowerCase().includes(barcode.trim().toLowerCase()));
  const content = document.getElementById('deviceInquiryResultContent');
  if (!content) return;

  if (!item) {
    lastInquiredDeviceObject = null;
    content.innerHTML = `<div class="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-center space-y-1"><i class="fa-solid fa-triangle-exclamation text-rose-500 text-lg"></i><h4 class="text-xs font-bold text-slate-900 dark:text-white">الباركود غير مسجل بالمخزن</h4><p class="text-[11px] font-mono text-rose-500">${barcode}</p></div>`;
  } else {
    lastInquiredDeviceObject = item;
    content.innerHTML = `<div class="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-2.5 text-xs"><div class="flex justify-between items-start border-b border-slate-200 dark:border-slate-800 pb-2"><h4 class="font-black text-slate-900 dark:text-white text-sm">${item.name}</h4><span class="px-2 py-0.5 rounded font-bold ${item.currentQty > 0 ? 'bg-blue-100 dark:bg-blue-600/20 text-blue-700 dark:text-cyan-300' : 'bg-rose-100 dark:bg-rose-600/20 text-rose-700 dark:text-rose-400'}">${item.currentQty > 0 ? 'متاح: ' + item.currentQty : 'نفذت الكمية'}</span></div><div class="flex justify-between"><span class="text-slate-500">المورد:</span><b class="text-slate-900 dark:text-white">${item.supplierName}</b></div><div class="flex justify-between"><span class="text-slate-500">سعر الشراء:</span><b class="text-slate-900 dark:text-white">${item.buyPrice.toLocaleString()} ج.م</b></div><div class="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-800"><span class="text-emerald-600 dark:text-emerald-400 font-bold">سعر البيع كاش:</span><b class="text-emerald-600 dark:text-emerald-400 text-base font-black">${item.cashPrice.toLocaleString()} ج.م</b></div></div>`;
  }
  openModal('deviceInquiryModal');
}

function proceedToSellInquiredDevice() {
  if (!lastInquiredDeviceObject) return;
  closeModal('deviceInquiryModal');
  openModal('newSaleModal');
  applyDeviceFromStock(lastInquiredDeviceObject.itemId);
  addItemToSaleCart();
}
