<!DOCTYPE html>
<html lang="ar" dir="rtl" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>معرض أولاد العبد للأجهزة الكهربائية والمنزلية</title>
  <link rel="manifest" href="manifest.json">
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;500;600;700;800;900&display=swap" rel="stylesheet">
  <script src="https://unpkg.com/html5-qrcode"></script>
  <script src="https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: { fontFamily: { sans: ['Cairo', 'sans-serif'] } }
      }
    }
  </script>
  <style>
    body { font-family: 'Cairo', sans-serif; transition: background-color 0.3s ease, color 0.3s ease; }
    .custom-scrollbar::-webkit-scrollbar { width: 4px; height: 4px; }
    .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: #334155; border-radius: 4px; }
    .light .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
    #barcode-scanner-box video { width: 100% !important; height: auto !important; border-radius: 1.25rem; }
    .dark .glass-card { background: linear-gradient(135deg, rgba(19, 29, 51, 0.75) 0%, rgba(13, 20, 36, 0.85) 100%); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
    .glass-card { background: #ffffff; backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
    .ambient-glow-blue { position: absolute; width: 320px; height: 320px; background: radial-gradient(circle, rgba(59, 130, 246, 0.12) 0%, rgba(0,0,0,0) 70%); pointer-events: none; filter: blur(50px); }

    @media print {
      body * { visibility: hidden; }
      #printableReceiptArea, #printableReceiptArea * { visibility: visible; }
      #printableReceiptArea { position: absolute; left: 0; top: 0; width: 80mm; background: white; color: black; padding: 10px; font-family: 'Cairo', sans-serif; }
    }
  </style>
</head>
<body class="bg-slate-100 text-slate-800 dark:bg-[#080c15] dark:text-slate-100 min-h-screen pb-16 md:pb-0 flex flex-col md:flex-row relative selection:bg-blue-600 selection:text-white">

  <div class="ambient-glow-blue top-0 right-10 hidden dark:block"></div>

  <!-- حاوية الإشعارات -->
  <div id="toastNotificationBox" class="fixed top-5 left-1/2 -translate-x-1/2 z-[100] transition-all duration-300 transform -translate-y-24 opacity-0 pointer-events-none flex items-center gap-3 px-5 py-3.5 rounded-2xl shadow-2xl border backdrop-blur-md max-w-sm w-[90%] md:w-auto">
    <div id="toastIconBox" class="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"></div>
    <div>
      <h4 id="toastTitle" class="text-xs font-bold leading-tight"></h4>
      <p id="toastMessage" class="text-[11px] mt-0.5 leading-tight"></p>
    </div>
  </div>

  <!-- شاشة تسجيل الدخول -->
  <div id="authLoginOverlay" class="fixed inset-0 z-[90] bg-slate-950/95 backdrop-blur-xl flex items-center justify-center p-4">
    <div class="w-full max-w-sm bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 rounded-3xl p-6 shadow-2xl space-y-4">
      <div class="text-center space-y-1">
        <div class="w-14 h-14 mx-auto rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white text-xl shadow-lg">
          <i class="fa-solid fa-plug"></i>
        </div>
        <h2 class="text-base font-black text-slate-900 dark:text-white">معرض أولاد العبد</h2>
        <p class="text-xs text-slate-500 dark:text-slate-400">تسجيل الدخول إلى النظام</p>
      </div>
      <div class="space-y-3">
        <div>
          <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">اسم المستخدم</label>
          <input type="text" id="loginUsernameInput" placeholder="emad أو mohab" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-700 rounded-2xl p-3 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500">
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">كلمة المرور</label>
          <input type="password" id="loginPasswordInput" placeholder="••••" onkeydown="if(event.key==='Enter') handleUserLogin()" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-700 rounded-2xl p-3 text-xs text-slate-900 dark:text-white outline-none focus:border-blue-500">
        </div>
        <button onclick="handleUserLogin()" class="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-500 hover:brightness-110 text-white rounded-2xl text-xs font-black shadow-lg transition">
          دخول
        </button>
      </div>
    </div>
  </div>

  <!-- القائمة الجانبية -->
  <aside id="sidebar" class="fixed inset-y-0 right-0 z-50 w-64 bg-white/95 dark:bg-[#0a0f1d]/95 backdrop-blur-xl border-l border-slate-200 dark:border-slate-800/80 flex flex-col shrink-0 transform translate-x-full md:translate-x-0 transition-transform duration-300 md:static shadow-2xl">
    <div class="p-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <div class="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 p-0.5 shadow-lg shadow-blue-500/20">
          <div class="w-full h-full bg-white dark:bg-[#0a0f1d] rounded-2xl flex items-center justify-center text-blue-600 dark:text-cyan-400">
            <i class="fa-solid fa-plug text-lg"></i>
          </div>
        </div>
        <div>
          <h2 class="text-sm font-black text-slate-900 dark:text-white tracking-wide">أولاد العبد</h2>
          <p class="text-[10px] text-blue-600 dark:text-cyan-400 font-bold">للأجهزة الكهربائية</p>
        </div>
      </div>
      <button onclick="toggleSidebar()" class="md:hidden text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 rounded-xl"><i class="fa-solid fa-xmark text-lg"></i></button>
    </div>

    <!-- تبديل الوضع وتغيير الباسورد -->
    <div class="px-3 pt-3 flex gap-1.5">
      <button onclick="toggleThemeMode()" class="flex-1 flex items-center justify-between px-3 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900/90 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 transition">
        <span class="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5" id="themeStatusText">
          <i class="fa-solid fa-moon text-indigo-400"></i> الوضع الليلي
        </span>
        <span class="text-[10px] px-2 py-0.5 rounded-lg bg-blue-600 text-white font-bold" id="themeSwitchIcon">☀️</span>
      </button>
      <button onclick="changeOwnerPasswordModal()" class="px-3 py-2 rounded-2xl bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800/60 text-xs font-bold transition" title="إدارة كلمات مرور الحسابات">
        <i class="fa-solid fa-key"></i>
      </button>
    </div>

    <!-- الحساب الحالي وتسجيل الخروج -->
    <div class="px-3 pt-2 flex items-center justify-between gap-2 text-[11px]">
      <span id="currentUserBadge" class="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-bold truncate flex-1 border border-slate-200 dark:border-slate-800">
        غير مسجل
      </span>
      <button onclick="logoutCurrentUser()" class="px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800/60 font-bold transition" title="تسجيل خروج">
        <i class="fa-solid fa-right-from-bracket"></i>
      </button>
    </div>

    <!-- كارت إدارة الإكسيل والوردية وتصفير النظام -->
    <div class="p-3 mx-3 my-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/30 space-y-2 shadow-sm">
      <div class="flex items-center justify-between text-xs">
        <span class="text-emerald-700 dark:text-emerald-400 font-bold flex items-center gap-1.5"><i class="fa-solid fa-file-excel"></i> قاعدة البيانات</span>
        <span class="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
      </div>
      <div class="grid grid-cols-2 gap-1.5 text-[11px]">
        <button onclick="document.getElementById('excelFileInput').click()" class="py-2 px-2 rounded-xl bg-white dark:bg-slate-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-600/30 text-emerald-700 dark:text-emerald-300 border border-slate-200 dark:border-slate-700 font-bold flex items-center justify-center gap-1 transition">
          <i class="fa-solid fa-folder-open"></i> استرجاع Excel
        </button>
        <button onclick="exportCurrentDatabaseToExcel(true)" class="py-2 px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1 transition shadow">
          <i class="fa-solid fa-floppy-disk"></i> حفظ Excel
        </button>
      </div>
      <button onclick="toggleShiftActivationState()" id="shiftToggleStatusBtn" class="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition shadow">
        <i class="fa-solid fa-play"></i> تفعيل وردية جديدة (0 ج)
      </button>
      <button onclick="openDailyShiftModal()" class="w-full py-1.5 bg-blue-600/10 hover:bg-blue-600/20 text-blue-600 dark:text-cyan-400 border border-blue-500/30 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition">
        <i class="fa-solid fa-calculator"></i> جرد وتقفيل الدرج الآن
      </button>
      <button onclick="resetAllSystemDataProtected()" class="w-full py-1.5 bg-rose-600/15 hover:bg-rose-600 text-rose-600 dark:text-rose-400 hover:text-white border border-rose-500/30 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1.5 transition">
        <i class="fa-solid fa-rotate-left"></i> إعادة تهيئة البيانات (تصفير)
      </button>
      <input type="file" id="excelFileInput" accept=".xlsx, .xls" class="hidden" onchange="importDatabaseFromExcelFile(event)">
    </div>

    <!-- روابط القائمة الجانبية -->
    <nav class="flex-1 px-3 pb-4 space-y-1 overflow-y-auto custom-scrollbar text-xs font-semibold">
      <button onclick="switchView('dashboard')" id="nav-dashboard" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl bg-blue-100 text-blue-700 dark:bg-blue-600/20 dark:text-cyan-400 border border-blue-200 dark:border-blue-500/30 font-bold transition">
        <i class="fa-solid fa-chart-pie w-4 text-center"></i>
        <span>الصفحة الرئيسية</span>
      </button>
      <button onclick="switchView('reports')" id="nav-reports" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
        <i class="fa-solid fa-calendar-days w-4 text-center"></i>
        <span>تقارير المبيعات الشهرية</span>
      </button>
      <button onclick="switchView('suppliers')" id="nav-suppliers" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
        <i class="fa-solid fa-truck-ramp-box w-4 text-center"></i>
        <span>الموردين والمشتريات</span>
      </button>
      <button onclick="switchView('installments')" id="nav-installments" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
        <i class="fa-solid fa-calendar-check w-4 text-center"></i>
        <span>سجل وإدارة الأقساط</span>
      </button>
      <button onclick="switchView('inventory')" id="nav-inventory" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
        <i class="fa-solid fa-boxes-stacked w-4 text-center"></i>
        <span>مخزن الأجهزة والأرصدة</span>
      </button>
      <button onclick="switchView('sales')" id="nav-sales" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
        <i class="fa-solid fa-receipt w-4 text-center"></i>
        <span>فواتير وعقود البيع</span>
      </button>
      <button onclick="switchView('expenses')" id="nav-expenses" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
        <i class="fa-solid fa-money-bill-transfer w-4 text-center"></i>
        <span>المصاريف والشحن</span>
      </button>
      <button onclick="switchView('customers')" id="nav-customers" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
        <i class="fa-solid fa-users-viewfinder w-4 text-center"></i>
        <span>دليل العملاء وحملات الواتساب</span>
      </button>
      <button onclick="switchView('shifts-archive')" id="nav-shifts-archive" class="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 transition">
        <i class="fa-solid fa-clock-rotate-left w-4 text-center"></i>
        <span>أرشيف الورديات والتقفيل</span>
      </button>
    </nav>
  </aside>

  <div id="sidebarOverlay" onclick="toggleSidebar()" class="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 hidden md:hidden"></div>

  <!-- المحتوى الرئيسي -->
  <main class="flex-1 p-3.5 md:p-6 max-w-6xl w-full mx-auto space-y-5">

    <header class="flex md:hidden items-center justify-between p-3.5 glass-card border border-slate-200 dark:border-slate-800/80 rounded-2xl shadow-xl">
      <div class="flex items-center gap-2">
        <button onclick="toggleSidebar()" class="text-slate-600 dark:text-slate-300 p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition"><i class="fa-solid fa-bars text-lg"></i></button>
        <button onclick="toggleThemeMode()" class="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs" id="mobileThemeToggleBtn">🌙</button>
      </div>
      <div class="flex items-center gap-2">
        <span class="w-2 h-2 rounded-full bg-cyan-400"></span>
        <h1 class="text-xs font-black text-slate-900 dark:text-white">معرض أولاد العبد</h1>
      </div>
      <button onclick="openModal('newSaleModal')" class="px-3.5 py-1.5 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-xl text-xs font-bold text-white flex items-center gap-1.5 shadow-lg shadow-blue-500/25">
        <i class="fa-solid fa-plus"></i> بيع
      </button>
    </header>

    <!-- VIEW 1: الرئيسية -->
    <section id="view-dashboard" class="space-y-4">
      <div class="relative overflow-hidden rounded-3xl glass-card border border-slate-200 dark:border-slate-700/60 p-5 md:p-7 shadow-2xl space-y-6">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <div class="flex items-center gap-2 mb-1.5">
              <span class="px-2.5 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-500/10 border border-cyan-200 dark:border-cyan-500/30 text-cyan-600 dark:text-cyan-400 text-[11px] font-bold">
                <i class="fa-solid fa-circle-dot text-[8px] ml-1"></i> حركة الصندوق اليومي
              </span>
              <button onclick="toggleCashBoxPrivacy()" id="toggleCashEyeBtn" class="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-bold flex items-center gap-1.5 transition border border-slate-200 dark:border-slate-700">
                <i class="fa-solid fa-eye-slash" id="cashEyeIcon"></i>
                <span id="cashEyeText">إخفاء</span>
              </button>
            </div>
            <div class="flex items-baseline gap-2.5 mt-1">
              <h3 class="text-3xl md:text-4xl font-black text-emerald-600 dark:text-emerald-400 tracking-tight cash-sensitive-val" id="dashTotalSalesVal">0 ج.م</h3>
              <span class="text-xs text-slate-500 dark:text-slate-400 font-semibold">رصيد الخزينة الصافي</span>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            <button onclick="exportCurrentDatabaseToExcel(true)" class="flex-1 md:flex-none px-3.5 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-600 text-emerald-700 dark:text-emerald-300 dark:hover:text-white border border-emerald-300 dark:border-emerald-500/40 text-xs font-bold flex items-center justify-center gap-2 transition">
              <i class="fa-solid fa-file-excel"></i> حفظ إكسيل
            </button>
            <button onclick="openBarcodeScanner('home_inquiry')" class="flex-1 md:flex-none px-3.5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 text-blue-600 dark:text-cyan-400 border border-slate-200 dark:border-slate-700 text-xs font-bold flex items-center justify-center gap-2 transition">
              <i class="fa-solid fa-barcode"></i> فحص باركود
            </button>
            <button onclick="openModal('newSaleModal')" class="w-full md:w-auto px-5 py-2.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:brightness-110 text-white text-xs font-black shadow-xl shadow-blue-600/30 flex items-center justify-center gap-2 transition transform active:scale-95">
              <i class="fa-solid fa-cart-shopping"></i> فاتورة بيع جديدة
            </button>
          </div>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-[#0b101e]/80 border border-slate-200 dark:border-slate-800">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] text-slate-500 dark:text-slate-400 font-bold">المحصل فعلياً</span>
              <div class="w-7 h-7 rounded-xl bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xs"><i class="fa-solid fa-vault"></i></div>
            </div>
            <b class="text-base md:text-xl font-black text-emerald-600 dark:text-emerald-400 block cash-sensitive-val" id="dashCashCollectedVal">0 ج.م</b>
          </div>
          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-[#0b101e]/80 border border-slate-200 dark:border-slate-800">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] text-slate-500 dark:text-slate-400 font-bold">أقساط بالخارج</span>
              <div class="w-7 h-7 rounded-xl bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xs"><i class="fa-solid fa-hand-holding-dollar"></i></div>
            </div>
            <b class="text-base md:text-xl font-black text-amber-600 dark:text-amber-300 block cash-sensitive-val" id="dashInstallmentsRemainingVal">0 ج.م</b>
          </div>
          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-[#0b101e]/80 border border-slate-200 dark:border-slate-800">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] text-slate-500 dark:text-slate-400 font-bold">ديون للموردين</span>
              <div class="w-7 h-7 rounded-xl bg-rose-100 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center text-xs"><i class="fa-solid fa-truck"></i></div>
            </div>
            <b class="text-base md:text-xl font-black text-rose-600 dark:text-rose-400 block cash-sensitive-val" id="dashSuppliersDebtsVal">0 ج.م</b>
          </div>
          <div class="p-4 rounded-2xl bg-slate-50 dark:bg-[#0b101e]/80 border border-slate-200 dark:border-slate-800">
            <div class="flex items-center justify-between mb-2">
              <span class="text-[11px] text-slate-500 dark:text-slate-400 font-bold">المصاريف والهوالك</span>
              <div class="w-7 h-7 rounded-xl bg-purple-100 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center text-xs"><i class="fa-solid fa-receipt"></i></div>
            </div>
            <b class="text-base md:text-xl font-black text-purple-600 dark:text-purple-300 block cash-sensitive-val" id="dashTotalExpensesVal">0 ج.م</b>
          </div>
        </div>

        <div class="p-4 rounded-2xl bg-[#0b101e]/90 border border-slate-800 flex justify-between items-center text-xs shadow-md">
          <span class="text-slate-300 font-semibold flex items-center gap-2">
            <i class="fa-solid fa-sack-dollar text-emerald-400 text-sm"></i> صافي الأرباح التقديرية (بعد خصم تكلفة البضائع والمصاريف):
          </span>
          <b class="text-base md:text-lg font-black text-emerald-400 cash-sensitive-val" id="dashNetProfitVal">0 ج.م</b>
        </div>
      </div>

      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 class="text-xs md:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <i class="fa-solid fa-fire text-amber-500"></i> الأجهزة الأكثر طلباً وسحباً
          </h3>
          <div class="flex items-center gap-2">
            <span class="text-xs text-slate-500 dark:text-slate-400">الشهر:</span>
            <input type="month" id="selectedReportMonthInput" onchange="renderDashboard()" class="bg-slate-50 dark:bg-[#0b101e] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-1 text-xs text-slate-900 dark:text-white outline-none focus:border-cyan-500">
          </div>
        </div>
        <div id="topSellingReportContainer" class="space-y-2"></div>
      </div>

      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-3.5 shadow-xl">
        <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 class="text-xs md:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <i class="fa-solid fa-bell text-rose-500"></i> تحصيل الأقساط المستحقة للشهر المحدد
          </h3>
          <span id="dueCountBadge" class="text-[11px] px-3 py-1 rounded-full bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-500/30 font-bold">0 عميل مستحق</span>
        </div>
        <div class="overflow-x-auto custom-scrollbar">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-400">
              <tr>
                <th class="p-3">العميل</th>
                <th class="p-3">الأجهزة</th>
                <th class="p-3">تاريخ الاستحقاق</th>
                <th class="p-3">المطلوب</th>
                <th class="p-3 text-center">إجراء السداد</th>
              </tr>
            </thead>
            <tbody id="dueInstallmentsTableBody" class="divide-y divide-slate-200 dark:divide-slate-800/70 text-slate-700 dark:text-slate-300"></tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- VIEW 2: تقارير المبيعات -->
    <section id="view-reports" class="hidden space-y-4">
      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 class="text-sm md:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i class="fa-solid fa-calendar-days text-indigo-500 dark:text-indigo-400"></i> تقرير حركة مبيعات الأجهزة السنوي
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">تتبع دقيق لعدد القطع المباعة والمبالغ المحصلة لكل موديل شهرياً.</p>
          </div>
          <div class="flex items-center gap-2 w-full md:w-auto">
            <select id="annualReportYearSelect" onchange="renderAnnualReportsView()" class="bg-slate-50 dark:bg-[#0b101e] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-white font-bold outline-none">
              <option value="2026" selected>سنة 2026</option>
              <option value="2027">سنة 2027</option>
              <option value="2028">سنة 2028</option>
            </select>
            <button onclick="exportAnnualReportToExcel()" class="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow">
              <i class="fa-solid fa-file-excel"></i> تصدير إكسيل
            </button>
          </div>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-xs text-center">
          <div class="p-3 bg-slate-50 dark:bg-[#0b101e] rounded-2xl border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] text-slate-500 dark:text-slate-400 block font-semibold">إجمالي مبيعات السنة</span>
            <b id="annualTotalRevenueVal" class="text-sm md:text-base font-black text-emerald-600 dark:text-emerald-400 mt-1 block">0 ج.م</b>
          </div>
          <div class="p-3 bg-slate-50 dark:bg-[#0b101e] rounded-2xl border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] text-blue-600 dark:text-cyan-400 block font-semibold">إجمالي عدد القطع المباعة</span>
            <b id="annualTotalPiecesVal" class="text-sm md:text-base font-black text-blue-600 dark:text-cyan-300 mt-1 block">0 قطعة</b>
          </div>
          <div class="p-3 bg-slate-50 dark:bg-[#0b101e] rounded-2xl border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] text-amber-600 dark:text-amber-400 block font-semibold">الجهاز الأكثر مبيعاً</span>
            <b id="annualTopProductVal" class="text-xs md:text-sm font-bold text-amber-600 dark:text-amber-300 mt-1 block truncate">--</b>
          </div>
          <div class="p-3 bg-slate-50 dark:bg-[#0b101e] rounded-2xl border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] text-indigo-600 dark:text-indigo-400 block font-semibold">الشهر الأعلى نشاطاً</span>
            <b id="annualBestMonthVal" class="text-xs md:text-sm font-bold text-indigo-600 dark:text-indigo-300 mt-1 block">--</b>
          </div>
        </div>
        <div>
          <input type="text" id="annualReportSearchInput" oninput="renderAnnualReportsView()" placeholder="بحث باسم الجهاز أو الموديل داخل التقرير..." class="w-full bg-slate-50 dark:bg-[#0b101e] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs text-slate-900 dark:text-white outline-none focus:border-indigo-500 transition">
        </div>
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl custom-scrollbar">
          <table class="w-full text-center text-xs">
            <thead class="bg-slate-100 dark:bg-slate-900/90 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800 text-[11px]">
              <tr>
                <th class="p-3 text-right sticky right-0 bg-slate-100 dark:bg-slate-900 z-10 min-w-[170px]">اسم الجهاز والموديل</th>
                <th class="p-2">ش 1</th><th class="p-2">ش 2</th><th class="p-2">ش 3</th>
                <th class="p-2">ش 4</th><th class="p-2">ش 5</th><th class="p-2">ش 6</th>
                <th class="p-2">ش 7</th><th class="p-2">ش 8</th><th class="p-2">ش 9</th>
                <th class="p-2">ش 10</th><th class="p-2">ش 11</th><th class="p-2">ش 12</th>
                <th class="p-3 bg-slate-200 dark:bg-slate-950 text-blue-600 dark:text-cyan-300">القطع</th>
                <th class="p-3 bg-slate-200 dark:bg-slate-950 text-emerald-600 dark:text-emerald-300">المبيعات</th>
              </tr>
            </thead>
            <tbody id="annualReportTableBody" class="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300"></tbody>
            <tfoot id="annualReportTableFoot" class="bg-slate-100 dark:bg-slate-900 font-black border-t-2 border-slate-200 dark:border-slate-700"></tfoot>
          </table>
        </div>
      </div>
    </section>

    <!-- VIEW 3: الموردين والمشتريات -->
    <section id="view-suppliers" class="hidden space-y-4">
      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 class="text-sm md:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i class="fa-solid fa-truck-ramp-box text-purple-600 dark:text-purple-400"></i> كشوف حسابات الموردين وتوريدات البضاعة
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">كشف حساب مفصل لكل مورد مع قائمة البضائع وحركات السداد.</p>
          </div>
          <button onclick="openModal('addNewSupplierProfileModal')" class="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-purple-600/30">
            <i class="fa-solid fa-plus"></i> إضافة مورد جديد
          </button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div class="space-y-2">
            <div class="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 px-1">
              <span>قائمة الموردين</span>
              <span id="suppliersCountBadge" class="text-[10px] bg-slate-200 dark:bg-slate-800 px-2.5 py-0.5 rounded-full text-purple-700 dark:text-purple-300">0 مورد</span>
            </div>
            <div id="suppliersMasterList" class="space-y-2.5 max-h-[600px] overflow-y-auto custom-scrollbar"></div>
          </div>
          <div class="md:col-span-3 space-y-3" id="supplierDetailContainer"></div>
        </div>
      </div>
    </section>

    <!-- VIEW 4: سجل الأقساط -->
    <section id="view-installments" class="hidden space-y-4">
      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 class="text-sm md:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <i class="fa-solid fa-folder-tree text-blue-600 dark:text-cyan-400"></i> سجل ملفات العملاء وعقود الأقساط
          </h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">ملف متكامل لكل عميل مع أرشيف الفواتير ومواعيد الأقساط والتحصيل.</p>
        </div>
        <div>
          <input type="text" id="searchInstallmentInput" oninput="renderInstallmentsTable()" placeholder="ابحث باسم العميل، الهاتف، الضامن، الرقم القومي، أو الكود..." class="w-full bg-slate-50 dark:bg-[#0b101e] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs text-slate-900 dark:text-white outline-none focus:border-cyan-500 transition">
        </div>
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl custom-scrollbar">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="p-3 text-center">كود</th>
                <th class="p-3">العميل والرقم القومي</th>
                <th class="p-3">الضامن والهاتف</th>
                <th class="p-3 text-center">الفواتير</th>
                <th class="p-3">إجمالي العقود</th>
                <th class="p-3 text-emerald-600 dark:text-emerald-400">المسدد</th>
                <th class="p-3 text-rose-600 dark:text-rose-400">المتبقي المطلوب</th>
                <th class="p-3 text-center">اتصال</th>
                <th class="p-3 text-center">الملف</th>
              </tr>
            </thead>
            <tbody id="installmentsContractsTableBody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300"></tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- VIEW 5: المخزن -->
    <section id="view-inventory" class="hidden space-y-4">
      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 class="text-sm md:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i class="fa-solid fa-boxes-stacked text-amber-500 dark:text-amber-400"></i> جرد المخزن وأرصدة الأجهزة
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">الأجهزة التي يصل رصيدها إلى 3 قطع أو أقل يظهر لها تنبيه نواقص فوري (تحديث الأسعار للأدمن فقط).</p>
          </div>
          <button onclick="exportInventoryToExcel()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold flex items-center gap-2 transition shadow">
            <i class="fa-solid fa-file-excel"></i> تصدير المخزن
          </button>
        </div>
        <div class="flex flex-col sm:flex-row gap-2">
          <input type="text" id="inventorySearchInput" oninput="renderInventoryTable()" placeholder="ابحث باسم الجهاز، الموديل، الباركود، أو المورد..." class="flex-1 bg-slate-50 dark:bg-[#0b101e] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs text-slate-900 dark:text-white outline-none focus:border-amber-500 transition">
          <button type="button" onclick="toggleShowAllInventory()" id="toggleAllInventoryBtn" class="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-bold transition whitespace-nowrap">
            عرض كل الأصناف
          </button>
        </div>
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl custom-scrollbar">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="p-3">الجهاز والموديل</th>
                <th class="p-3">الباركود</th>
                <th class="p-3">المورد</th>
                <th class="p-3 text-center">الرصيد المتاح</th>
                <th class="p-3">سعر الشراء</th>
                <th class="p-3 text-emerald-600 dark:text-emerald-400">سعر البيع الكاش المعتمد</th>
                <th class="p-3 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody id="inventoryTableBody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300"></tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- VIEW 6: فواتير البيع -->
    <section id="view-sales" class="hidden space-y-4">
      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 class="text-sm md:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <i class="fa-solid fa-receipt text-blue-600 dark:text-cyan-400"></i> فواتير المبيعات المسجلة
          </h3>
          <button onclick="openModal('newSaleModal')" class="px-4 py-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold transition shadow flex items-center gap-2">
            <i class="fa-solid fa-plus"></i> فاتورة بيع جديدة
          </button>
        </div>
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl custom-scrollbar">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="p-3">رقم الفاتورة</th>
                <th class="p-3">التاريخ والوقت</th>
                <th class="p-3">العميل</th>
                <th class="p-3">الأجهزة المباعة</th>
                <th class="p-3">النوع</th>
                <th class="p-3">الإجمالي</th>
                <th class="p-3 text-emerald-600 dark:text-emerald-400">المدفوع فوراً</th>
                <th class="p-3 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody id="salesInvoicesTableBody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300"></tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- VIEW 7: المصاريف -->
    <section id="view-expenses" class="hidden space-y-4">
      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 class="text-sm md:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i class="fa-solid fa-money-bill-transfer text-rose-500 dark:text-rose-400"></i> سجل المصاريف والنثريات والشحن
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">تسجيل نولون السيارات، الشحن، البوفيه، ومصاريف المعرض التشغيلية.</p>
          </div>
          <button onclick="openModal('addExpenseModal')" class="px-4 py-2 bg-gradient-to-r from-rose-600 to-pink-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold transition shadow flex items-center gap-2">
            <i class="fa-solid fa-plus"></i> تسجيل مصروف جديد
          </button>
        </div>
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl custom-scrollbar">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="p-3">التاريخ والوقت</th>
                <th class="p-3">بند المصروف</th>
                <th class="p-3">التصنيف</th>
                <th class="p-3 text-rose-600 dark:text-rose-400">المبلغ</th>
                <th class="p-3">ملاحظات</th>
                <th class="p-3 text-center">حذف</th>
              </tr>
            </thead>
            <tbody id="expensesTableBody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300"></tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- VIEW 8: دليل العملاء -->
    <section id="view-customers" class="hidden space-y-4">
      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 class="text-sm md:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i class="fa-solid fa-bullhorn text-emerald-500"></i> قاعدة بيانات العملاء والعروض الترويجية
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">حدد العملاء وابعت أحدث عروض وأجهزة المعرض عبر واتساب بضغطة واحدة.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <button onclick="openBroadcastPromoModal()" class="flex-1 sm:flex-none px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white border border-slate-300 dark:border-slate-700 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition">
              <i class="fa-solid fa-pen-to-square text-emerald-500"></i> تعديل نص العرض
            </button>
            <button onclick="startBulkWhatsAppCampaign()" class="flex-1 sm:flex-none px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/30 transition">
              <i class="fa-brands fa-whatsapp text-sm"></i> إرسال جماعي للمحددين (<span id="selectedCustomersCountBadge">0</span>)
            </button>
          </div>
        </div>
        <div class="flex flex-col sm:flex-row gap-2">
          <input type="text" id="customersSearchInput" oninput="renderCustomersDirectory()" placeholder="بحث باسم العميل أو رقم الهاتف..." class="flex-1 bg-slate-50 dark:bg-[#0b101e] border border-slate-200 dark:border-slate-800 rounded-2xl p-3 text-xs text-slate-900 dark:text-white outline-none focus:border-emerald-500 transition">
          <button type="button" onclick="selectAllVisibleCustomers(true)" class="px-3.5 py-2.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-2xl text-xs font-bold transition whitespace-nowrap">
            <i class="fa-solid fa-check-double"></i> تحديد الكل
          </button>
          <button type="button" onclick="selectAllVisibleCustomers(false)" class="px-3.5 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-2xl text-xs font-bold transition whitespace-nowrap">
            إلغاء التحديد
          </button>
        </div>
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl custom-scrollbar">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="p-3 text-center w-12">
                  <input type="checkbox" id="selectAllCustomersCheckbox" onchange="selectAllVisibleCustomers(this.checked)" class="w-4 h-4 accent-emerald-600 rounded cursor-pointer">
                </th>
                <th class="p-3">كود</th>
                <th class="p-3">اسم العميل</th>
                <th class="p-3">رقم الهاتف</th>
                <th class="p-3">نوع التعامل</th>
                <th class="p-3">إجمالي المسحوبات</th>
                <th class="p-3 text-center">إرسال فردي</th>
              </tr>
            </thead>
            <tbody id="customersDirectoryTableBody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300"></tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- VIEW 9: أرشيف الورديات -->
    <section id="view-shifts-archive" class="hidden space-y-4">
      <div class="glass-card border border-slate-200 dark:border-slate-800/90 rounded-3xl p-4 md:p-5 space-y-4 shadow-xl">
        <div class="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 class="text-sm md:text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <i class="fa-solid fa-vault text-blue-500"></i> أرشيف تقفيلات الوردية وسجل الحركات اليومية
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">مراجعة تاريخية للدرج وكل حركات البيع والشراء والمصاريف المسجلة داخل كل وردية.</p>
          </div>
          <button onclick="exportShiftsArchiveToExcel()" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl text-xs font-bold flex items-center gap-1.5 shadow">
            <i class="fa-solid fa-file-excel"></i> تصدير إكسيل
          </button>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-3 gap-3 text-center text-xs">
          <div class="p-3 bg-slate-50 dark:bg-[#0b101e] rounded-2xl border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] text-slate-500 block">إجمالي صافي الورديات المودعة</span>
            <b id="archiveTotalNetCash" class="text-base font-black text-emerald-600 dark:text-emerald-400 mt-1 block">0 ج.م</b>
          </div>
          <div class="p-3 bg-slate-50 dark:bg-[#0b101e] rounded-2xl border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] text-slate-500 block">عدد الورديات المقفلة</span>
            <b id="archiveTotalShiftsCount" class="text-base font-black text-blue-600 dark:text-cyan-400 mt-1 block">0 وردية</b>
          </div>
          <div class="col-span-2 md:col-span-1 p-3 bg-slate-50 dark:bg-[#0b101e] rounded-2xl border border-slate-200 dark:border-slate-800">
            <span class="text-[10px] text-slate-500 block">إجمالي المصاريف المخصومة</span>
            <b id="archiveTotalExpensesDeducted" class="text-base font-black text-rose-600 dark:text-rose-400 mt-1 block">0 ج.م</b>
          </div>
        </div>
        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl custom-scrollbar">
          <table class="w-full text-right text-xs">
            <thead class="bg-slate-100 dark:bg-slate-900/90 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th class="p-3">رقم الوردية</th>
                <th class="p-3">الفترة والتاريخ</th>
                <th class="p-3">كاش البيع المباشر</th>
                <th class="p-3">تحصيل الأقساط</th>
                <th class="p-3 text-rose-500">المصاريف</th>
                <th class="p-3 text-emerald-600 font-bold">الصافي الفعلي</th>
                <th class="p-3 text-center">إجراءات</th>
              </tr>
            </thead>
            <tbody id="shiftsArchiveTableBody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-700 dark:text-slate-300"></tbody>
          </table>
        </div>
      </div>
    </section>

  </main>

  <!-- النوافذ المنبثقة والطباعة (نفس المودالات الأصلية) -->
  <div id="dailyShiftModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-lg rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-solid fa-calculator text-blue-500"></i> جرد وتقفيل الوردية الحالية</h3>
        <button onclick="closeModal('dailyShiftModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 rounded-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="space-y-2.5 text-xs">
        <div class="p-3 bg-slate-50 dark:bg-[#080d19] rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <span class="text-slate-600 dark:text-slate-400">كاش المبيعات المباشرة بالوردية:</span>
          <b class="text-emerald-600 dark:text-emerald-400 text-sm font-bold" id="shiftTodaySalesCash">0 ج</b>
        </div>
        <div class="p-3 bg-slate-50 dark:bg-[#080d19] rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <span class="text-slate-600 dark:text-slate-400">أقساط محصلة في الدرج بالوردية:</span>
          <b class="text-emerald-600 dark:text-emerald-400 text-sm font-bold" id="shiftTodayInstCash">0 ج</b>
        </div>
        <div class="p-3 bg-slate-50 dark:bg-[#080d19] rounded-2xl border border-slate-200 dark:border-slate-800 flex justify-between items-center">
          <span class="text-slate-600 dark:text-slate-400">مصاريف ونولون خرجت بالوردية:</span>
          <b class="text-rose-600 dark:text-rose-400 text-sm font-bold" id="shiftTodayExpenses">0 ج</b>
        </div>
        <div class="p-4 bg-blue-50 dark:bg-blue-950/40 rounded-2xl border border-blue-200 dark:border-blue-500/30 flex justify-between items-center">
          <div>
            <span class="block text-slate-500 dark:text-slate-400 text-[11px] font-semibold">الصافي الفعلي الواجب وجوده في الدرج:</span>
            <b class="text-xl font-black text-blue-700 dark:text-cyan-400 mt-0.5 block" id="shiftNetDrawerCash">0 ج.م</b>
          </div>
          <button onclick="printDailyShiftReport()" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow">طباعة تقرير 🖨️</button>
        </div>
        <div class="pt-2">
          <h4 class="text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
            <i class="fa-solid fa-list-check text-cyan-500"></i> سجل الحركات داخل الوردية الحالية (<span id="activeShiftLogsCount">0</span>):
          </h4>
          <div id="activeShiftLogsPreview" class="max-h-40 overflow-y-auto custom-scrollbar space-y-1.5 bg-slate-50 dark:bg-[#080d19] p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800"></div>
        </div>
      </div>
      <div class="flex gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button onclick="closeDailyShiftAndArchive()" class="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow">إغلاق الوردية وحفظها بالأرشيف</button>
        <button onclick="closeModal('dailyShiftModal')" class="px-5 py-2.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إلغاء</button>
      </div>
    </div>
  </div>

  <div id="viewShiftLogsModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-xl rounded-3xl p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-solid fa-clipboard-list text-blue-500"></i> سجل حركات الوردية <span id="vslShiftIdLabel" class="text-cyan-400 font-mono">--</span></h3>
          <p class="text-xs text-slate-400 mt-0.5" id="vslShiftMetaLabel">--</p>
        </div>
        <button onclick="closeModal('viewShiftLogsModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-[#080d19]/60 custom-scrollbar">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr><th class="p-2.5">الوقت</th><th class="p-2.5">نوع الحركة</th><th class="p-2.5">البيان والتفاصيل</th><th class="p-2.5">المبلغ</th></tr>
          </thead>
          <tbody id="vslShiftLogsTbody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-300"></tbody>
        </table>
      </div>
      <button onclick="closeModal('viewShiftLogsModal')" class="w-full py-2.5 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-white rounded-2xl text-xs font-bold">إغلاق</button>
    </div>
  </div>

  <div id="printableReceiptArea" class="hidden"></div>

  <div id="newSaleModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-2xl rounded-3xl p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <h3 class="font-bold text-slate-900 dark:text-white text-base flex items-center gap-2.5"><span class="w-8 h-8 rounded-xl bg-blue-100 dark:bg-blue-600/20 text-blue-600 dark:text-blue-400 flex items-center justify-center text-sm"><i class="fa-solid fa-cart-plus"></i></span> إنشاء فاتورة بيع جديدة</h3>
        <button onclick="closeModal('newSaleModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 rounded-xl transition"><i class="fa-solid fa-xmark text-lg"></i></button>
      </div>
<div><label class="block text-xs mb-1">تاريخ البيع</label><input type="date" id="saleDateInput" onchange="if(this.value)document.getElementById('instStartDate').value=addMonths(this.value,1)" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-700 rounded-2xl p-2.5 text-xs"></div>
      <div>
        <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">نظام البيع *</label>
        <select id="saleTypeSelect" onchange="toggleInstallmentFields()" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-700 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-blue-500 font-bold">
          <option value="cash" selected>بيع كاش</option>
          <option value="installment">بيع بالتقسيط</option>
        </select>
      </div>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">اسم العميل *</label><input type="text" id="saleCustomerName" placeholder="مثال: محمود محمد" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-blue-500 transition"></div>
        <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">هاتف العميل *</label><input type="tel" id="saleCustomerPhone" placeholder="010xxxxxxxx" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-blue-500 transition"></div>
      </div>
      <div id="guarantorAndNationalIdBox" class="space-y-3 bg-slate-100 dark:bg-slate-900/60 p-4 rounded-3xl border border-slate-200 dark:border-slate-800 hidden">
        <div><label class="block text-xs font-semibold text-blue-600 dark:text-cyan-400 mb-1">الرقم القومي للعميل</label><input type="text" id="saleCustomerNationalId" maxlength="14" class="w-full bg-white dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-cyan-500"></div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <div><label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">اسم الضامن</label><input type="text" id="saleGuarantorName" class="w-full bg-white dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-cyan-500"></div>
          <div><label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">هاتف الضامن</label><input type="tel" id="saleGuarantorPhone" class="w-full bg-white dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-cyan-500"></div>
          <div><label class="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">الرقم القومي للضامن</label><input type="text" id="saleGuarantorNationalId" maxlength="14" class="w-full bg-white dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-cyan-500"></div>
        </div>
      </div>
      <div class="bg-slate-50 dark:bg-[#080d19] p-4 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3.5 relative">
        <div class="relative">
          <label class="block text-xs font-semibold text-blue-600 dark:text-cyan-400 mb-1.5">ابحث عن صنف من المخزن *</label>
          <div class="relative">
            <input type="text" id="saleDeviceInput" oninput="handleDeviceSearchInput(this.value)" onfocus="handleDeviceSearchInput(this.value)" autocomplete="off" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-700/80 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-cyan-500 pr-10 transition">
            <span class="absolute right-3.5 top-3.5 text-slate-400"><i class="fa-solid fa-magnifying-glass"></i></span>
          </div>
          <div id="deviceSearchResultsList" class="absolute z-50 right-0 left-0 mt-1.5 bg-white dark:bg-[#0b101e] border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl max-h-48 overflow-y-auto custom-scrollbar hidden"></div>
          <p id="selectedDeviceBadge" class="text-xs text-slate-500 dark:text-slate-400 mt-1"></p>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">الكمية المطلوبة</label><input type="number" id="saleItemQtyInput" value="1" min="1" oninput="calculateInstallmentMath()" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-cyan-500 text-center font-black"></div>
          <div><label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">سعر القطعة كاش (ج.م)</label><input type="number" id="saleItemPriceInput" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-emerald-600 dark:text-emerald-400 text-xs outline-none focus:border-cyan-500 font-bold"></div>
        </div>
        <div>
          <label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">السيريال نمبر للأجهزة (اختياري)</label>
          <div class="flex gap-2">
            <input type="text" id="saleItemSerialInput" class="flex-1 bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-cyan-500">
            <button type="button" onclick="openBarcodeScanner('saleItemSerialInput')" class="px-3.5 py-2.5 bg-slate-200 dark:bg-slate-800 text-blue-600 dark:text-cyan-400 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs"><i class="fa-solid fa-camera"></i></button>
          </div>
        </div>
        <button type="button" onclick="addItemToSaleCart()" class="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold shadow-lg shadow-blue-600/25 flex items-center justify-center gap-2 transition"><i class="fa-solid fa-plus"></i> إضافة الجهاز للسلة</button>
      </div>
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-[#080d19]/60 custom-scrollbar">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-100 dark:bg-slate-900/80 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr><th class="p-2.5">الجهاز</th><th class="p-2.5">السيريال</th><th class="p-2.5 text-center">العدد</th><th class="p-2.5">السعر</th><th class="p-2.5">الإجمالي</th><th class="p-2.5 text-center">حذف</th></tr>
          </thead>
          <tbody id="saleCartTbody" class="divide-y divide-slate-200 dark:divide-slate-800/80 text-slate-800 dark:text-slate-300"></tbody>
        </table>
      </div>
      <div class="flex justify-between items-center p-3 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
        <span class="font-bold text-slate-700 dark:text-slate-300">إجمالي الأجهزة بالسلة (كاش):</span>
        <b id="saleCartGrandTotalDisplay" class="text-sm font-black text-emerald-600 dark:text-emerald-400">0 ج.م</b>
      </div>
      <div id="installmentFieldsBox" class="space-y-3 bg-blue-50 dark:bg-gradient-to-r dark:from-blue-950/30 dark:to-indigo-950/30 p-4 rounded-3xl border border-blue-200 dark:border-blue-500/20 hidden">
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="block text-xs text-slate-700 dark:text-slate-300 mb-1">المقدم المدفوع (ج.م)</label><input type="number" id="instDownPayment" value="0" oninput="calculateInstallmentMath()" class="w-full bg-white dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-emerald-600 dark:text-emerald-400 font-bold text-xs outline-none focus:border-blue-500"></div>
          <div><label class="block text-xs text-slate-700 dark:text-slate-300 mb-1">مدة التقسيط (شهور)</label><input type="number" id="instMonths" value="10" min="1" oninput="calculateInstallmentMath()" class="w-full bg-white dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white font-bold text-xs outline-none focus:border-blue-500"></div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="block text-xs text-slate-700 dark:text-slate-300 mb-1">نسبة الفائدة الكلية (%)</label><input type="number" id="instInterestRate" value="35" oninput="calculateInstallmentMath()" class="w-full bg-white dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-blue-600 dark:text-cyan-400 font-bold text-xs outline-none focus:border-blue-500"></div>
          <div><label class="block text-xs text-slate-700 dark:text-slate-300 mb-1">تاريخ أول قسط</label><input type="date" id="instStartDate" class="w-full bg-white dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-blue-500"></div>
        </div>
        <div class="p-3 bg-white dark:bg-slate-900/90 rounded-2xl border border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-center text-xs">
          <div><span class="text-slate-500 dark:text-slate-400 block text-[10px]">مبلغ الفائدة المضاف:</span><b id="instCalculatedInterestVal" class="text-amber-600 dark:text-amber-400 text-sm font-black">0 ج.م</b></div>
          <div><span class="text-slate-500 dark:text-slate-400 block text-[10px]">إجمالي العقد بالفوائد:</span><b id="instCalculatedTotal" class="text-slate-900 dark:text-white text-sm font-black">0 ج.م</b></div>
          <div><span class="text-slate-500 dark:text-slate-400 block text-[10px]">القسط الشهري:</span><b id="instCalculatedMonthly" class="text-blue-600 dark:text-cyan-400 text-sm font-black">0 ج / شهر</b></div>
        </div>
      </div>
      <div class="flex gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button type="button" onclick="handleSaveSaleInvoice()" class="flex-1 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:brightness-110 text-white rounded-2xl text-xs font-black shadow-xl shadow-blue-600/30 transition">حفظ الفاتورة</button>
        <button type="button" onclick="closeModal('newSaleModal')" class="px-5 py-3 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold transition">إلغاء</button>
      </div>
    </div>
  </div>

  <div id="addNewSupplierProfileModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-md rounded-3xl p-5 shadow-2xl space-y-4">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2.5"><span class="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-600/20 text-purple-600 dark:text-purple-400 flex items-center justify-center text-sm"><i class="fa-solid fa-truck-ramp-box"></i></span> إضافة حساب مورد جديد</h3>
        <button onclick="closeModal('addNewSupplierProfileModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 rounded-xl"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="space-y-3">
        <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">اسم المورد أو الشركة *</label><input type="text" id="newSupNameInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-purple-500 transition"></div>
        <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">رقم الهاتف *</label><input type="tel" id="newSupPhoneInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-purple-500 transition"></div>
        <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">العنوان أو مكان المخزن</label><input type="text" id="newSupAddressInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-purple-500 transition"></div>
      </div>
      <div class="flex gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button onclick="handleCreateSupplierProfile()" class="flex-1 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-purple-600/30">حفظ المورد</button>
        <button onclick="closeModal('addNewSupplierProfileModal')" class="px-5 py-3 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إلغاء</button>
      </div>
    </div>
  </div>

  <div id="addSupplierShipmentModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-2xl rounded-3xl p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-solid fa-boxes-packing text-purple-600 dark:text-purple-400"></i> تنزيل فاتورة توريد جديدة</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">المورد: <b class="text-purple-600 dark:text-purple-300" id="shipmentSupplierName">--</b></p>
        </div>
        <button onclick="closeModal('addSupplierShipmentModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="bg-slate-50 dark:bg-[#080d19] p-4 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">اسم الصنف والموديل *</label><input type="text" id="shipItemNameInput" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-purple-500"></div>
          <div>
            <label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">الباركود (اختياري)</label>
            <div class="flex gap-2">
              <input type="text" id="shipItemBarcodeInput" class="flex-1 bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs outline-none focus:border-purple-500">
              <button type="button" onclick="openBarcodeScanner('shipItemBarcodeInput')" class="px-3 py-2 bg-slate-200 dark:bg-slate-800 text-cyan-600 dark:text-cyan-400 rounded-2xl border border-slate-300 dark:border-slate-700 text-xs">📷</button>
            </div>
          </div>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">الكمية الموردة *</label><input type="number" id="shipItemQtyInput" value="1" min="1" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs text-center font-bold"></div>
          <div><label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">سعر شراء القطعة (ج.م) *</label><input type="number" id="shipItemPriceInput" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs font-bold"></div>
        </div>
        <button type="button" onclick="addItemToSupplierCart()" class="w-full py-2.5 bg-purple-600/20 hover:bg-purple-600 text-purple-700 dark:text-purple-300 hover:text-white border border-purple-500/30 rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2"><i class="fa-solid fa-plus"></i> إضافة الصنف للفاتورة</button>
      </div>
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-[#080d19]/60 custom-scrollbar">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
            <tr><th class="p-2.5">الصنف</th><th class="p-2.5">الباركود</th><th class="p-2.5 text-center">الكمية</th><th class="p-2.5">سعر الشراء</th><th class="p-2.5">الإجمالي</th><th class="p-2.5 text-center">حذف</th></tr>
          </thead>
          <tbody id="supplierCartTbody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-300"></tbody>
        </table>
      </div>
      <div class="flex justify-between items-center p-3 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs">
        <span class="text-slate-700 dark:text-slate-300 font-bold">إجمالي الفاتورة:</span>
        <b id="supplierCartGrandTotal" class="text-sm font-black text-slate-900 dark:text-white">0 ج.م</b>
      </div>
      <div class="grid grid-cols-2 gap-2.5">
        <div><label class="block text-xs text-slate-700 dark:text-slate-300 mb-1">تاريخ التوريد</label><input type="date" id="supplierCartDateInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs"></div>
        <div><label class="block text-xs text-emerald-600 dark:text-emerald-400 mb-1">المدفوع كاش للمورد (ج.م)</label><input type="number" id="supplierCartPaidInput" value="0" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-emerald-600 dark:text-emerald-300 font-bold text-xs"></div>
      </div>
      <div class="flex gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button onclick="handleSaveMultiItemSupplierInvoice()" class="flex-1 py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-purple-600/30">اعتماد الفاتورة وتنزيلها بالمخزن</button>
        <button onclick="closeModal('addSupplierShipmentModal')" class="px-5 py-3 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إلغاء</button>
      </div>
    </div>
  </div>

  <div id="customerProfileModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-3xl rounded-3xl p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-start border-b border-slate-200 dark:border-slate-800 pb-3">
        <div>
          <div class="flex items-center gap-2">
            <span id="cpModalClientCode" class="text-xs px-3 py-0.5 rounded-full bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-cyan-400 border border-blue-200 dark:border-blue-500/30 font-bold font-mono">كود: #1</span>
            <h3 id="cpModalCustomerName" class="text-base font-black text-slate-900 dark:text-white">--</h3>
          </div>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">هاتف: <a id="cpModalCustomerPhoneLink" href="#" class="text-blue-600 dark:text-blue-400 underline">--</a> | الرقم القومي: <span id="cpModalNationalId" class="text-slate-700 dark:text-slate-300 font-mono">--</span></p>
          <p id="cpModalGuarantorDetails" class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5"></p>
        </div>
        <button onclick="closeModal('customerProfileModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark text-lg"></i></button>
      </div>
      <div class="grid grid-cols-3 gap-2.5 text-center text-xs">
        <div class="p-3 bg-slate-50 dark:bg-[#080d19] rounded-2xl border border-slate-200 dark:border-slate-800"><span class="text-[10px] text-slate-500 dark:text-slate-400 block font-semibold">إجمالي مشترياته</span><b id="cpModalGrandTotal" class="text-sm font-black text-slate-900 dark:text-white mt-0.5 block">0 ج.م</b></div>
        <div class="p-3 bg-slate-50 dark:bg-[#080d19] rounded-2xl border border-emerald-200 dark:border-emerald-500/20"><span class="text-[10px] text-emerald-600 dark:text-emerald-400 block font-semibold">المسدد منه</span><b id="cpModalGrandPaid" class="text-sm font-black text-emerald-600 dark:text-emerald-300 mt-0.5 block">0 ج.م</b></div>
        <div class="p-3 bg-slate-50 dark:bg-[#080d19] rounded-2xl border border-rose-200 dark:border-rose-500/20"><span class="text-[10px] text-rose-600 dark:text-rose-400 block font-semibold">المتبقي المطلوب</span><b id="cpModalGrandRemaining" class="text-sm font-black text-rose-600 dark:text-rose-300 mt-0.5 block">0 ج.م</b></div>
      </div>
      <div class="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2">
        <span class="text-xs font-bold text-slate-700 dark:text-slate-300">فواتير وعقود العميل:</span>
        <button onclick="openNewSaleForThisCustomer()" class="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow"><i class="fa-solid fa-plus"></i> فاتورة جديدة لهذا العميل</button>
      </div>
      <div id="cpModalInvoicesTabs" class="flex gap-2 overflow-x-auto pb-1 custom-scrollbar"></div>
      <div id="cpModalSelectedInvoiceContainer" class="space-y-3"></div>
    </div>
  </div>

  <div id="collectInstallmentModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-md rounded-3xl p-5 shadow-2xl space-y-4">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <div><h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-solid fa-hand-holding-dollar text-emerald-600 dark:text-emerald-400"></i> تحصيل دفعة قسط</h3><p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5" id="colModalCustomerName">--</p></div>
        <button onclick="closeModal('collectInstallmentModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="bg-slate-50 dark:bg-[#080d19] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5 text-xs">
        <p class="text-slate-700 dark:text-slate-300 font-semibold" id="colModalInstallmentDesc">--</p>
        <div class="flex justify-between text-slate-500 dark:text-slate-400 pt-1"><span>قيمة القسط: <b class="text-slate-900 dark:text-white" id="colModalFullAmount">0 ج</b></span><span>المتبقي المطلوب: <b class="text-amber-600 dark:text-amber-400" id="colModalRequiredAmount">0 ج</b></span></div>
      </div>
      <div><label class="block text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-1">المبلغ المسدد الآن بالدرج (ج.م) *</label><input type="number" id="colModalPaidInput" oninput="updateCollectModalPreview()" class="w-full bg-slate-50 dark:bg-[#080d19] border border-emerald-400 dark:border-emerald-500/40 rounded-2xl p-3 text-slate-900 dark:text-white text-base font-black text-center outline-none focus:border-emerald-500"></div>
      <div id="colModalActionChoiceBox" class="p-3 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs hidden">
        <span class="text-amber-600 dark:text-amber-300 font-bold block">خيارات العجز في حالة السداد الجزئي:</span>
        <label class="flex items-center gap-2 cursor-pointer"><input type="radio" name="partialActionType" value="keep_open" checked onchange="updateCollectModalPreview()" class="accent-blue-500"><span class="text-slate-700 dark:text-slate-300">إبقاء القسط مفتوحاً لحين سداد الباقي</span></label>
        <label class="flex items-center gap-2 cursor-pointer"><input type="radio" name="partialActionType" value="rollover" onchange="updateCollectModalPreview()" class="accent-blue-500"><span class="text-slate-700 dark:text-slate-300">ترحيل باقي المبلغ تلقائياً على القسط القادم</span></label>
      </div>
      <p id="colModalPreviewText" class="text-xs text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-950/40 p-3 rounded-2xl border border-slate-200 dark:border-slate-800/80 leading-relaxed"></p>
      <div class="flex gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button onclick="confirmCollectInstallment()" class="flex-1 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-emerald-600/30">تأكيد استلام المبلغ</button>
        <button onclick="closeModal('collectInstallmentModal')" class="px-5 py-3 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إلغاء</button>
      </div>
    </div>
  </div>

  <div id="chooseWhatsAppTemplateModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-md rounded-3xl p-5 shadow-2xl space-y-4">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <div><h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-brands fa-whatsapp text-emerald-500 dark:text-emerald-400 text-base"></i> إرسال تذكير عبر واتساب</h3><p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5" id="waModalCustomerName">--</p></div>
        <button onclick="closeModal('chooseWhatsAppTemplateModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="space-y-2.5">
        <button onclick="executeSendWhatsAppTemplate('friendly')" class="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-emerald-50 dark:bg-slate-900 dark:hover:bg-emerald-950/40 border border-slate-200 dark:border-slate-800 text-right transition"><b class="text-xs text-slate-900 dark:text-white block">رسالة تذكير ودية 🌸</b><span class="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">تذكير لطيف بموعد القسط وموقف الحساب.</span></button>
        <button onclick="executeSendWhatsAppTemplate('formal')" class="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-amber-50 dark:bg-slate-900 dark:hover:bg-amber-950/40 border border-slate-200 dark:border-slate-800 text-right transition"><b class="text-xs text-slate-900 dark:text-white block">إشعار رسمي بالاستحقاق ⚠️</b><span class="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">مطالبة رسمية بالسداد مع بيان تفصيلي بالأقساط.</span></button>
        <button onclick="executeSendWhatsAppTemplate('urgent')" class="w-full p-3.5 rounded-2xl bg-slate-50 hover:bg-rose-50 dark:bg-slate-900 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-800 text-right transition"><b class="text-xs text-slate-900 dark:text-white block">إنذار نهائي شديد اللهجة 🛑</b><span class="text-[10px] text-slate-500 dark:text-slate-400 block mt-1">إنذار قبل اتخاذ الإجراءات القانونية تجاه العميل والضامن.</span></button>
      </div>
    </div>
  </div>

  <div id="barcodeScannerModal" class="fixed inset-0 bg-black/90 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-sm rounded-3xl p-4 shadow-2xl space-y-3">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2"><h3 class="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2"><i class="fa-solid fa-camera text-blue-600 dark:text-cyan-400"></i> ماسح الكاميرا وقارئ الباركود</h3><button onclick="closeBarcodeScanner()" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button></div>
      <div id="barcode-scanner-box" class="overflow-hidden rounded-2xl bg-black border border-slate-200 dark:border-slate-800 min-h-[220px]"></div>
      <p id="scannerInstructionText" class="text-[11px] text-slate-500 dark:text-slate-400 text-center">وجه الكاميرا نحو الباركود للمسح التلقائي</p>
      <button onclick="closeBarcodeScanner()" class="w-full py-2.5 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إغلاق الكاميرا</button>
    </div>
  </div>

  <div id="deviceInquiryModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-sm rounded-3xl p-5 shadow-2xl space-y-4">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-2"><h3 class="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-1.5"><i class="fa-solid fa-circle-info text-blue-600 dark:text-cyan-400"></i> بيانات الجهاز المفحوص</h3><button onclick="closeModal('deviceInquiryModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button></div>
      <div id="deviceInquiryResultContent"></div>
      <div class="flex gap-2">
        <button onclick="proceedToSellInquiredDevice()" class="flex-1 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 text-white rounded-2xl text-xs font-bold shadow-lg shadow-blue-600/30">بيع هذا الجهاز فوراً 🛒</button>
        <button onclick="closeModal('deviceInquiryModal')" class="px-5 py-3 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إغلاق</button>
      </div>
    </div>
  </div>

  <div id="viewSingleInvoiceModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-lg rounded-3xl p-5 shadow-2xl space-y-4">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3">
        <div><h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-solid fa-receipt text-blue-600 dark:text-cyan-400"></i> تفاصيل الفاتورة <span id="vsimInvoiceId" class="text-blue-600 dark:text-cyan-400 font-mono">--</span></h3><p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5" id="vsimClientMeta">--</p></div>
        <button onclick="closeModal('viewSingleInvoiceModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-2xl bg-slate-50 dark:bg-[#080d19]/60 custom-scrollbar">
        <table class="w-full text-right text-xs">
          <thead class="bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800"><tr><th class="p-2.5 text-center">العدد</th><th class="p-2.5">الصنف</th><th class="p-2.5">السيريال</th><th class="p-2.5">سعر الوحدة</th><th class="p-2.5">الإجمالي</th></tr></thead>
          <tbody id="vsimItemsTbody" class="divide-y divide-slate-200 dark:divide-slate-800 text-slate-800 dark:text-slate-300"></tbody>
        </table>
      </div>
      <div class="flex justify-between items-center p-3 bg-slate-100 dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 text-xs"><span class="text-slate-700 dark:text-slate-300 font-bold">إجمالي الفاتورة:</span><b id="vsimGrandTotal" class="text-sm font-black text-emerald-600 dark:text-emerald-400">0 ج.م</b></div>
      <div class="flex gap-2">
        <button onclick="printCurrentViewedSaleInvoice()" class="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs font-bold transition flex items-center justify-center gap-2 shadow"><i class="fa-solid fa-print"></i> طباعة إيصال الفاتورة (80mm)</button>
        <button onclick="closeModal('viewSingleInvoiceModal')" class="px-5 py-3 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-white rounded-2xl text-xs font-bold transition">إغلاق</button>
      </div>
    </div>
  </div>

  <div id="editSaleInvoiceModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-lg rounded-3xl p-5 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto custom-scrollbar">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3"><h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-solid fa-pen-to-square text-amber-500 dark:text-amber-400"></i> تعديل بيانات الفاتورة <span id="editInvoiceIdLabel" class="text-blue-600 dark:text-cyan-400 font-mono">--</span></h3><button onclick="closeModal('editSaleInvoiceModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="block text-xs text-slate-700 dark:text-slate-300 mb-1">اسم العميل *</label><input type="text" id="editCustomerNameInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs"></div>
          <div><label class="block text-xs text-slate-700 dark:text-slate-300 mb-1">هاتف العميل *</label><input type="tel" id="editCustomerPhoneInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs"></div>
        </div>
        <div><label class="block text-xs mb-1">تاريخ البيع</label><input type="date" id="editSaleDateInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-700 rounded-2xl p-2.5 text-xs"></div><div><label class="block text-xs mb-1">تاريخ أول قسط (للتقسيط)</label><input type="date" id="editStartDateInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-700 rounded-2xl p-2.5 text-xs"></div><div id="editItemsBox" class="space-y-2"></div>
        <div><label class="block text-xs text-slate-600 dark:text-slate-400 mb-1">إجمالي الكاش للأصناف</label><input type="number" id="editCashTotalInput" readonly class="w-full bg-slate-100 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-emerald-600 dark:text-emerald-400 text-xs font-bold"></div>
        <div id="editInstallmentBox" class="space-y-2.5 bg-slate-50 dark:bg-[#080d19] p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 hidden">
          <div class="grid grid-cols-3 gap-2">
            <div><label class="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">المقدم</label><input type="number" id="editDownPaymentInput" oninput="calculateEditInvoiceMath()" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-xl p-1.5 text-emerald-600 dark:text-emerald-400 text-xs font-bold"></div>
            <div><label class="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">نسبة الفائدة %</label><input type="number" id="editInterestRateInput" oninput="calculateEditInvoiceMath()" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-xl p-1.5 text-blue-600 dark:text-cyan-400 text-xs font-bold"></div>
            <div><label class="block text-[10px] text-slate-500 dark:text-slate-400 mb-1">الشهور</label><input type="number" id="editMonthsInput" oninput="calculateEditInvoiceMath()" class="w-full bg-white dark:bg-[#0e1628] border border-slate-300 dark:border-slate-800 rounded-xl p-1.5 text-slate-900 dark:text-white text-xs text-center font-bold"></div>
          </div>
          <div class="flex justify-between items-center text-xs pt-1 border-t border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
            <span>الفائدة: <b class="text-amber-500" id="editCalculatedInterest">0 ج</b></span>
            <span>الإجمالي: <b class="text-slate-900 dark:text-white" id="editCalculatedTotal">0 ج</b></span>
            <span>القسط: <b class="text-blue-600 dark:text-cyan-400" id="editCalculatedMonthly">0 ج</b></span>
          </div>
        </div>
      </div>
      <div class="flex gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button onclick="handleSaveInvoiceEdits()" class="flex-1 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-amber-600/30">حفظ التعديلات</button>
        <button onclick="closeModal('editSaleInvoiceModal')" class="px-5 py-3 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إلغاء</button>
      </div>
    </div>
  </div>

  <div id="addExpenseModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-md rounded-3xl p-5 shadow-2xl space-y-4">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3"><h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-solid fa-money-bill-transfer text-rose-500 dark:text-rose-400"></i> تسجيل مصروف أو نولون جديد</h3><button onclick="closeModal('addExpenseModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="space-y-3">
        <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">بند المصروف أو الوصف *</label><input type="text" id="expenseTitleInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-rose-500 transition"></div>
        <div class="grid grid-cols-2 gap-2.5">
          <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">التصنيف</label><select id="expenseCategorySelect" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs"><option value="نقل وشحن">نقل وشحن ونولون</option><option value="بوفيه وضيافة">بوفيه ومشروبات</option><option value="صيانة وهوالك">صيانة وتلفيات</option><option value="كهرباء ومرافق">كهرباء وفواتير</option><option value="أخرى">مصاريف أخرى</option></select></div>
          <div><label class="block text-xs font-semibold text-rose-600 dark:text-rose-400 mb-1">المبلغ (ج.م) *</label><input type="number" id="expenseAmountInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-rose-600 dark:text-rose-400 font-bold text-xs outline-none focus:border-rose-500"></div>
        </div>
        <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">التاريخ</label><input type="date" id="expenseDateInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs"></div>
        <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">ملاحظات إضافية</label><input type="text" id="expenseNotesInput" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-2.5 text-slate-900 dark:text-white text-xs"></div>
      </div>
      <div class="flex gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button onclick="handleSaveExpense()" class="flex-1 py-3 bg-gradient-to-r from-rose-600 to-pink-600 hover:brightness-110 text-white rounded-2xl text-xs font-bold transition shadow-lg shadow-rose-600/30">تسجيل وخصم المصروف</button>
        <button onclick="closeModal('addExpenseModal')" class="px-5 py-3 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إلغاء</button>
      </div>
    </div>
  </div>

  <div id="broadcastPromoModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-md rounded-3xl p-5 shadow-2xl space-y-4">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3"><h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-brands fa-whatsapp text-emerald-500 text-base"></i> تجهيز رسالة العرض الترويجي</h3><button onclick="closeModal('broadcastPromoModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button></div>
      <div><label class="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">نص العرض الترويجي:</label><textarea id="promoCustomMessageInput" rows="5" class="w-full bg-slate-50 dark:bg-[#080d19] border border-slate-300 dark:border-slate-800 rounded-2xl p-3 text-slate-900 dark:text-white text-xs outline-none focus:border-emerald-500 leading-relaxed"></textarea></div>
      <div class="flex gap-2">
        <button onclick="saveAndApplyPromoMessage()" class="flex-1 py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl text-xs font-bold shadow">حفظ الرسالة</button>
        <button onclick="closeModal('broadcastPromoModal')" class="px-5 py-3 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-2xl text-xs font-bold">إلغاء</button>
      </div>
    </div>
  </div>

  <div id="bulkWhatsAppQueueModal" class="fixed inset-0 bg-black/80 backdrop-blur-md z-50 hidden flex items-center justify-center p-3.5">
    <div class="bg-white dark:bg-[#0e1628] border border-slate-200 dark:border-slate-700/80 w-full max-w-md rounded-3xl p-5 shadow-2xl space-y-4">
      <div class="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-3"><h3 class="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2"><i class="fa-brands fa-whatsapp text-emerald-500 text-base"></i> حملة الإرسال الجماعي للعملاء</h3><button onclick="closeModal('bulkWhatsAppQueueModal')" class="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1"><i class="fa-solid fa-xmark"></i></button></div>
      <div class="space-y-1.5">
        <div class="flex justify-between text-xs font-bold"><span class="text-slate-600 dark:text-slate-300">التقدم في القائمة:</span><span class="text-emerald-600 dark:text-emerald-400" id="bulkWaProgressText">1 من 10</span></div>
        <div class="w-full h-2.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden"><div id="bulkWaProgressBar" class="h-full bg-emerald-500 transition-all duration-300" style="width: 10%;"></div></div>
      </div>
      <div class="p-4 bg-slate-50 dark:bg-[#080d19] rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
        <h4 id="bulkWaCurrentName" class="text-base font-black text-slate-900 dark:text-white">--</h4>
        <p id="bulkWaCurrentPhone" class="font-mono text-blue-600 dark:text-cyan-400 font-bold">--</p>
        <div class="p-2.5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 max-h-28 overflow-y-auto whitespace-pre-line" id="bulkWaPreviewMsg"></div>
      </div>
      <div class="flex flex-col gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
        <button onclick="sendCurrentAndAdvanceBulkQueue()" id="bulkWaSendNextBtn" class="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:brightness-110 text-white rounded-2xl text-xs font-black shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition"><i class="fa-brands fa-whatsapp text-base"></i> إرسال لهذا العميل والانتقال للتالي ⬅️</button>
        <div class="flex gap-2">
          <button onclick="skipCurrentInBulkQueue()" class="flex-1 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold transition">تخطي هذا العميل ⏭️</button>
          <button onclick="closeModal('bulkWhatsAppQueueModal')" class="px-4 py-2 bg-rose-500/10 text-rose-500 border border-rose-500/30 rounded-xl text-xs font-bold">إنهاء الحملة</button>
        </div>
      </div>
    </div>
  </div>

  <script src="excel-engine.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
  <script src="app.js"></script>
</body>
</html>
