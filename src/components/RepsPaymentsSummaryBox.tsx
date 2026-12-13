import React, { useState, useEffect, useMemo } from 'react';
import { Wallet, UserCheck, Calendar, Filter, X, ChevronLeft, ChevronDown, Receipt, FolderKanban, AlertCircle, Phone, CheckCircle2, Printer, FileSpreadsheet, Download, ExternalLink, FileText } from 'lucide-react';
import { SalesRepresentative, PaymentRecord, InstallmentContract, CustomerList, Language } from '../types';
import { silentIframePrint, openUniversalPdfPrintWindow, directPrintReceipt, DEFAULT_DUPLICATE_RECEIPT_WARNING } from '../lib/bluetoothPrinter';
import { RepReceiptModal, RepReceiptData, directPrintRepReceipt } from './RepReceiptModal';
import { ReceiptModal, ReceiptData } from './ReceiptModal';
import { numberToArabicWords } from '../lib/tafqeet';
import { getPaymentFormattedDateAndTime, getLocalDateString, resolveEffectiveListId } from '../lib/dateUtils';
import { getPaymentReceiptBalances } from '../lib/paymentCalculator';
import { normalizeEntityName } from '../lib/nameHelpers';
import { registerBackHandler } from '../lib/backButtonManager';
import { exportToExcelFile } from '../lib/excelExportHelper';
import { DateField } from './DateField';

interface RepsPaymentsSummaryBoxProps {
  currentRep: SalesRepresentative | null;
  reps: SalesRepresentative[];
  payments: PaymentRecord[];
  contracts: InstallmentContract[];
  customerLists: CustomerList[];
  selectedListId?: string;
  initialStartDate?: string;
  initialEndDate?: string;
  lang: Language;
  onClose?: () => void;
}

export const RepsPaymentsSummaryBox: React.FC<RepsPaymentsSummaryBoxProps> = ({
  currentRep,
  reps,
  payments,
  contracts,
  customerLists,
  selectedListId,
  initialStartDate,
  initialEndDate,
  lang,
  onClose,
}) => {
  const isAr = lang === 'ar';
  const isAdmin = !currentRep || currentRep.role === 'admin';
  const isSupervisorOrAdmin = !currentRep || currentRep.role === 'admin' || currentRep.role === 'supervisor';

  // Internal list selection state - defaults to 'all' so supervisors/admins see all their accessible lists immediately
  const [boxListId, setBoxListId] = useState<string>('all');

  // Always default to today (or passed filter dates) instead of stale previous-day localStorage dates
  const [startDate, setStartDate] = useState<string>(() =>
    initialStartDate !== undefined ? initialStartDate : getLocalDateString()
  );
  const [endDate, setEndDate] = useState<string>(() =>
    initialEndDate !== undefined ? initialEndDate : getLocalDateString()
  );

  useEffect(() => {
    try {
      localStorage.removeItem('alkarrar_repsbox_start_date');
      localStorage.removeItem('alkarrar_repsbox_end_date');
    } catch (e) {}
  }, []);

  // Selected rep detail modal state
  const [selectedRepDetails, setSelectedRepDetails] = useState<SalesRepresentative | null>(null);

  // Rep Receipt Modal state
  const [activeRepReceipt, setActiveRepReceipt] = useState<RepReceiptData | null>(null);
  const [isRepReceiptModalOpen, setIsRepReceiptModalOpen] = useState<boolean>(false);

  // Single Customer Payment Receipt Modal state
  const [activePaymentReceipt, setActivePaymentReceipt] = useState<ReceiptData | null>(null);
  const [isPaymentReceiptModalOpen, setIsPaymentReceiptModalOpen] = useState<boolean>(false);

  // Mobile Back Button handling for rep details sub-modal (LIFO stack)
  useEffect(() => {
    if (!selectedRepDetails) return;
    return registerBackHandler(() => {
      setSelectedRepDetails(null);
      return true;
    });
  }, [selectedRepDetails]);

  // Date quick preset handler
  const setQuickPreset = (preset: 'today' | 'yesterday' | 'month' | 'all') => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    const todayStr = `${yyyy}-${mm}-${dd}`;

    if (preset === 'today') {
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === 'yesterday') {
      const yDate = new Date();
      yDate.setDate(yDate.getDate() - 1);
      const yY = yDate.getFullYear();
      const yM = String(yDate.getMonth() + 1).padStart(2, '0');
      const yD = String(yDate.getDate()).padStart(2, '0');
      const yStr = `${yY}-${yM}-${yD}`;
      setStartDate(yStr);
      setEndDate(yStr);
    } else if (preset === 'month') {
      const firstDayStr = `${yyyy}-${mm}-01`;
      setStartDate(firstDayStr);
      setEndDate(todayStr);
    } else {
      setStartDate('');
      setEndDate('');
    }
  };

  const normalizeLookupName = (name?: string | null): string => {
    return normalizeEntityName(name)
      .replace(/[\u064B-\u065F\u0670]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي');
  };

  const getPaymentAmount = (p: any): number => {
    return Number(p?.amountPaid) || Number(p?.amount_paid) || Number(p?.amount) || 0;
  };

  // Filter lists based on representative permissions (strictly respected for all accounts)
  const visibleLists = customerLists.filter((list) => {
    if (!currentRep || !currentRep.allowedListIds || currentRep.allowedListIds.includes('all')) {
      return true;
    }
    return currentRep.allowedListIds.includes(list.id);
  });

  const handlePrintRepReceipt = (
    rep: SalesRepresentative,
    totalCollected: number,
    paymentsCount: number = 0,
    rawPaymentsList: PaymentRecord[] = []
  ) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const printDate = getLocalDateString(now);

    const fromDateDisplay = startDate ? startDate : (isAr ? 'البداية' : 'All Past');
    const toDateDisplay = endDate ? endDate : (isAr ? 'اليوم' : 'Today');

    const formattedPaymentsList = rawPaymentsList.map((p) => {
      const { dateStr, timeStr, cleanNote } = getPaymentFormattedDateAndTime(p, isAr);

      return {
        customerName: p.customerName || (isAr ? 'زبون' : 'Customer'),
        amount: getPaymentAmount(p),
        dateStr: dateStr,
        timeStr: timeStr,
        note: cleanNote,
      };
    });

    const repReceipt: RepReceiptData = {
      repName: rep.name,
      fromDateStr: fromDateDisplay,
      toDateStr: toDateDisplay,
      paymentsCount: paymentsCount || rawPaymentsList.length,
      totalCollected: totalCollected,
      amountInWords: numberToArabicWords(totalCollected),
      printedBy: currentRep?.name || 'المدير',
      dateStr: printDate,
      timeStr: timeStr,
      paymentsList: formattedPaymentsList,
    };

    // Direct Instant Print without preview modal (same as collection receipt)
    directPrintRepReceipt(repReceipt);
  };

  const handlePrintAllRepsSummary = (
    totalCollectedAll: number,
    statsList: typeof activeRepStats
  ) => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    const printDate = getLocalDateString(now);

    const fromDateDisplay = startDate ? startDate : (isAr ? 'البداية' : 'All Past');
    const toDateDisplay = endDate ? endDate : (isAr ? 'اليوم' : 'Today');

    const summaryReceipt: RepReceiptData = {
      shopTitle: '',
      repName: 'جميع المندوبين',
      fromDateStr: fromDateDisplay,
      toDateStr: toDateDisplay,
      paymentsCount: statsList.reduce((acc, curr) => acc + curr.paymentsCount, 0),
      totalCollected: totalCollectedAll,
      amountInWords: numberToArabicWords(totalCollectedAll),
      isAllRepsSummary: true,
      allRepsSummaryList: statsList.map((s) => ({
        repName: s.rep.name,
        paymentsCount: s.paymentsCount,
        totalCollected: s.totalCollected,
      })),
      printedBy: currentRep?.name || 'المدير',
      dateStr: printDate,
      timeStr: timeStr,
    };

    // Direct Instant Print without preview modal
    directPrintRepReceipt(summaryReceipt);
  };

  const handlePrintSinglePayment = (payment: PaymentRecord) => {
    const normName = payment.customerName ? normalizeEntityName(payment.customerName) : '';
    const contract = contracts.find((c) => c.id === payment.contractId) || (normName ? contracts.find((c) => normalizeEntityName(c.customerName) === normName) : undefined);
    const { dateStr, timeStr } = getPaymentFormattedDateAndTime(payment, isAr);
    const snapshot = getPaymentReceiptBalances(payment, contract, payments);

    const normListName = contract?.listName ? String(contract.listName).trim().toLowerCase() : '';
    const linkedList = visibleLists.find((l) => 
      (contract?.listId && String(l.id) === String(contract.listId)) ||
      (normListName && l.name && String(l.name).trim().toLowerCase() === normListName)
    );
    const receiptTemplate = (linkedList as any)?.receiptTemplate || (linkedList as any)?.receipt_template || 'template_1';

    const receipt: ReceiptData = {
      shopTitle: 'الكرار للموبايل',
      receiptNo: receiptTemplate === 'template_2' ? '' : payment.id.slice(-6),
      customerName: payment.customerName || contract?.customerName || 'زبون',
      itemName: receiptTemplate === 'template_2' ? '' : (contract?.itemName || 'قسط'),
      totalPrice: snapshot.totalPrice || Number(contract?.totalPrice || 0),
      totalPaid: snapshot.totalPaid,
      remainingBalance: snapshot.remainingBalance,
      paidAmount: snapshot.paidAmount,
      amountInWords: numberToArabicWords(snapshot.paidAmount),
      dateStr: dateStr,
      timeStr: timeStr,
      isDuplicate: true,
      warningNote: DEFAULT_DUPLICATE_RECEIPT_WARNING,
      template: receiptTemplate,
    };

    // Direct Instant Print for single collection receipt
    directPrintReceipt(receipt as any);
  };

  const [isExportingRepsExcel, setIsExportingRepsExcel] = useState(false);

  const handleExportAllRepsExcel = async () => {
    if (isExportingRepsExcel) return;
    setIsExportingRepsExcel(true);
    try {
      const summaryHeaders = [
        isAr ? 'اسم المندوب' : 'Rep Name',
        isAr ? 'عدد التسديدات' : 'Payments Count',
        isAr ? 'إجمالي التحصيلات' : 'Total Collected',
        isAr ? 'الديون المتبقية بالذمة' : 'Remaining Debts',
      ];
      const summaryRows: (string | number)[][] = activeRepStats.map((rs) => [
        rs.rep.name,
        rs.paymentsCount,
        rs.totalCollected,
        rs.totalDebt,
      ]);
      summaryRows.push([
        isAr ? 'المجموع الكلي' : 'Grand Total',
        activeRepStats.reduce((s, r) => s + r.paymentsCount, 0),
        grandTotal,
        grandTotalDebt,
      ]);

      const detailHeaders = [
        isAr ? 'المندوب' : 'Rep Name',
        isAr ? 'اسم الزبون' : 'Customer Name',
        isAr ? 'المبلغ' : 'Amount',
        isAr ? 'التاريخ والوقت' : 'Date & Time',
        isAr ? 'الملاحظة' : 'Note',
      ];
      const detailRows: (string | number)[][] = [];
      activeRepStats.forEach((rs) => {
        rs.repPayments.forEach((p) => {
          const { dateStr, timeStr, cleanNote } = getPaymentFormattedDateAndTime(p, isAr);
          detailRows.push([
            rs.rep.name,
            p.customerName || '',
            getPaymentAmount(p),
            `${dateStr} ${timeStr}`.trim(),
            cleanNote || '',
          ]);
        });
      });

      await exportToExcelFile({
        filename: `تسديدات_المندوبين_${startDate || 'بداية'}_${endDate || 'اليوم'}`,
        sheets: [
          {
            sheetName: isAr ? 'ملخص المندوبين' : 'Reps Summary',
            headers: summaryHeaders,
            rows: summaryRows,
          },
          {
            sheetName: isAr ? 'تفاصيل تسديدات المندوبين' : 'Rep Payments Detail',
            headers: detailHeaders,
            rows: detailRows,
          },
        ],
        title: isAr ? 'كشف تسديدات المندوبين' : 'Reps Payments Summary',
      });
    } finally {
      setIsExportingRepsExcel(false);
    }
  };

  const handleExportSingleRepExcel = async (rep: SalesRepresentative, repPayments: PaymentRecord[], totalCollected: number) => {
    if (isExportingRepsExcel) return;
    setIsExportingRepsExcel(true);
    try {
      const headers = [
        isAr ? 'التسلسل' : '#',
        isAr ? 'اسم الزبون' : 'Customer Name',
        isAr ? 'المبلغ المستلم' : 'Amount',
        isAr ? 'التاريخ والوقت' : 'Date & Time',
        isAr ? 'الملاحظة' : 'Note',
      ];
      const rows: (string | number)[][] = repPayments.map((p, idx) => {
        const { dateStr, timeStr, cleanNote } = getPaymentFormattedDateAndTime(p, isAr);
        return [
          idx + 1,
          p.customerName || '',
          getPaymentAmount(p),
          `${dateStr} ${timeStr}`.trim(),
          cleanNote || '',
        ];
      });
      rows.push(['', isAr ? 'المجموع الكلي' : 'Total', totalCollected, `${repPayments.length} ${isAr ? 'تسديد' : 'payments'}`, '']);
      await exportToExcelFile({
        filename: `تسديدات_${(rep.name || 'المندوب').replace(/[\\/:*?"<>|]/g, '_')}_${startDate || 'بداية'}_${endDate || 'اليوم'}`,
        sheets: [{ sheetName: rep.name || 'Rep', headers, rows }],
        title: isAr ? `تسديدات المندوب ${rep.name}` : `Rep ${rep.name} Payments`,
      });
    } finally {
      setIsExportingRepsExcel(false);
    }
  };

  const visibleListIds = new Set(visibleLists.map((l) => String(l.id).trim()));
  const hasAllListAccess = !currentRep || !currentRep.allowedListIds || currentRep.allowedListIds.includes('all');

  // Lookup maps for contracts (trimmed IDs + normalized Arabic customer names)
  const contractByIdMap = new Map<string, InstallmentContract>();
  const contractByNameMap = new Map<string, InstallmentContract>();
  (contracts || []).forEach((c) => {
    if (!c) return;
    if (c.id) contractByIdMap.set(String(c.id).trim(), c);
    if (c.customerName) {
      const norm = normalizeLookupName(c.customerName);
      if (norm && !contractByNameMap.has(norm)) {
        contractByNameMap.set(norm, c);
      }
    }
  });

  const resolveContractForPayment = (p: PaymentRecord): InstallmentContract | null => {
    const pCid = p.contractId ? String(p.contractId).trim() : '';
    if (pCid) {
      return contractByIdMap.get(pCid) || null;
    }
    if (p.customerName) {
      return contractByNameMap.get(normalizeLookupName(p.customerName)) || null;
    }
    return null;
  };

  // Filter contracts based on visible lists and boxListId
  const visibleContracts = (contracts || []).filter((c) => {
    if (!c) return false;
    const effListId = resolveEffectiveListId(c, undefined, customerLists);
    if (!hasAllListAccess && effListId && !visibleListIds.has(effListId)) return false;
    if (boxListId && boxListId !== 'all' && effListId !== boxListId) return false;
    return true;
  });

  // Deduplicate & filter payments accurately (matches customer payments log 1:1)
  const seenPaymentIds = new Set<string>();
  const visiblePayments = (Array.isArray(payments) ? payments : []).filter((p) => {
    if (!p) return false;
    if (p.id) {
      if (
        p.id.startsWith('contract_') ||
        p.id.startsWith('emp_') ||
        p.id.startsWith('item_') ||
        p.id.startsWith('fund_')
      ) {
        return false;
      }
      if (seenPaymentIds.has(p.id)) return false;
      seenPaymentIds.add(p.id);
    }

    const amt = getPaymentAmount(p);
    if (amt <= 0) return false;

    const matchedContract = resolveContractForPayment(p);
    const effListId =
      resolveEffectiveListId(p, contracts, customerLists) ||
      (matchedContract ? resolveEffectiveListId(matchedContract, undefined, customerLists) : null);

    if (!hasAllListAccess) {
      if (effListId && !visibleListIds.has(effListId)) return false;
      if (!effListId && matchedContract?.listId && !visibleListIds.has(String(matchedContract.listId).trim())) {
        return false;
      }
    }

    if (boxListId && boxListId !== 'all') {
      if (effListId !== boxListId) return false;
    }

    // Date range filter
    if (startDate || endDate) {
      const pDateStr = getLocalDateString(p.paymentDate || p.createdAt);
      if (!pDateStr) return false;
      if (startDate && pDateStr < startDate) return false;
      if (endDate && pDateStr > endDate) return false;
    }

    return true;
  });

  // Target reps list to display:
  // 1. Admin: all reps
  // 2. Supervisor: reps with access or activity in permitted lists
  // 3. Regular Rep: strictly own box only
  const displayReps = useMemo(() => {
    if (!currentRep || currentRep.role === 'admin') {
      return reps;
    }
    if (currentRep.role === 'supervisor') {
      if (!currentRep.allowedListIds || currentRep.allowedListIds.includes('all')) {
        return reps;
      }
      return reps.filter((r) => {
        if (r.id === currentRep.id) return true;
        if (r.name && currentRep.name && normalizeLookupName(r.name) === normalizeLookupName(currentRep.name)) return true;
        const hasOverlap = (r.allowedListIds || []).some((lId) => lId === 'all' || visibleListIds.has(String(lId).trim()));
        return hasOverlap;
      });
    }
    // Regular Rep: strictly own box only
    const matched = reps.filter(
      (r) =>
        (r.id && currentRep.id && r.id === currentRep.id) ||
        (r.name && currentRep.name && normalizeLookupName(r.name) === normalizeLookupName(currentRep.name))
    );
    return matched.length > 0 ? matched : [currentRep];
  }, [reps, currentRep, visibleListIds]);

  // Build exclusive payment assignment map so no payment is ever dropped or double-counted
  const repByNormName = new Map<string, SalesRepresentative>();
  displayReps.filter(Boolean).forEach((r) => {
    const key = normalizeLookupName(r.name);
    if (key && !repByNormName.has(key)) {
      repByNormName.set(key, r);
    }
  });

  const paymentsByRepKey = new Map<string, PaymentRecord[]>();
  const unmatchedBuckets = new Map<string, { label: string; payments: PaymentRecord[] }>();
  const currentNormName = normalizeLookupName(currentRep?.name);

  visiblePayments.forEach((p) => {
    const matchedContract = resolveContractForPayment(p);
    const rawRepName = (p.repName && p.repName.trim())
      ? p.repName.trim()
      : (matchedContract?.repName ? matchedContract.repName.trim() : '');
    const normOwner = normalizeLookupName(rawRepName);

    if (!isSupervisorOrAdmin && currentRep) {
      if (normOwner && currentNormName && normOwner === currentNormName) {
        const list = paymentsByRepKey.get(currentRep.id) || [];
        list.push(p);
        paymentsByRepKey.set(currentRep.id, list);
      }
      return;
    }

    const matchedRep = normOwner ? repByNormName.get(normOwner) : undefined;
    if (matchedRep) {
      const list = paymentsByRepKey.get(matchedRep.id) || [];
      list.push(p);
      paymentsByRepKey.set(matchedRep.id, list);
    } else {
      // Preserve payments recorded by deleted/renamed reps or without rep name so total always matches 100%
      const bucketKey = normOwner ? `unmatched_${normOwner}` : 'unmatched__none';
      const existing = unmatchedBuckets.get(bucketKey);
      if (existing) {
        existing.payments.push(p);
      } else {
        unmatchedBuckets.set(bucketKey, {
          label: rawRepName || (isAr ? 'تحصيلات أخرى (بدون مندوب)' : 'Other / Unassigned'),
          payments: [p],
        });
      }
    }
  });

  // Compute total payments and remaining debts for each rep
  const baseRepStats = displayReps.filter(Boolean).map((rep) => {
    const repNormName = normalizeLookupName(rep?.name);
    const repPayments = paymentsByRepKey.get(rep.id) || [];

    const repContracts = (visibleContracts || []).filter((c) => {
      if (!c) return false;
      if (!isSupervisorOrAdmin && currentRep) {
        return Boolean(c.repName && currentNormName && normalizeLookupName(c.repName) === currentNormName);
      }
      if (c.repName && repNormName && normalizeLookupName(c.repName) === repNormName) return true;
      const effListId = resolveEffectiveListId(c, undefined, customerLists);
      if (rep.allowedListIds && !rep.allowedListIds.includes('all') && effListId && rep.allowedListIds.includes(effListId)) {
        return true;
      }
      return false;
    });

    const activeDebts = repContracts.filter((c) => (Number(c.remainingBalance) || 0) > 0);
    const totalDebt = activeDebts.reduce((sum, c) => sum + (Number(c.remainingBalance) || 0), 0);
    const totalCollected = repPayments.reduce((sum, p) => sum + getPaymentAmount(p), 0);
    const paymentsCount = repPayments.length;

    return {
      rep,
      repPayments,
      activeDebts,
      totalDebt,
      totalCollected,
      paymentsCount,
    };
  });

  const unmatchedRepStats = isSupervisorOrAdmin
    ? Array.from(unmatchedBuckets.entries()).map(([bucketKey, bucket]) => {
        const syntheticRep: SalesRepresentative = {
          id: bucketKey,
          name: bucket.label,
          phone: '',
          code: '',
          role: 'rep',
          canEdit: false,
          canDelete: false,
          canMoveCustomer: false,
          canSell: false,
          allowedListIds: ['all'],
        };
        const totalCollected = bucket.payments.reduce((sum, p) => sum + getPaymentAmount(p), 0);
        return {
          rep: syntheticRep,
          repPayments: bucket.payments,
          activeDebts: [] as InstallmentContract[],
          totalDebt: 0,
          totalCollected,
          paymentsCount: bucket.payments.length,
        };
      })
    : [];

  const repStats = [...baseRepStats, ...unmatchedRepStats];

  // Only display boxes that have collections in the selected period (or if it's the rep's own box)
  const activeRepStats = repStats.filter((rs) => {
    // 1. If not admin/supervisor (regular rep), always show his box even if 0, or if he has collections
    if (!isSupervisorOrAdmin) {
      return true;
    }

    // 2. For admin/supervisor, hide reps who have 0 collections in this period unless it's their own user box
    if (rs.repPayments.length === 0) {
      return Boolean(currentRep && rs.rep.id === currentRep.id);
    }

    return true;
  });

  // Calculate grand total of all visible payments and debts
  const grandTotal = activeRepStats.reduce((sum, rs) => sum + rs.totalCollected, 0);
  const totalPaymentsCount = activeRepStats.reduce((sum, rs) => sum + rs.paymentsCount, 0);
  const grandTotalDebt = activeRepStats.reduce((sum, rs) => sum + rs.totalDebt, 0);

  // Get stats for currently selected rep in modal
  const activeRepStat = selectedRepDetails
    ? repStats.find((rs) => rs.rep.id === selectedRepDetails.id || rs.rep.name === selectedRepDetails.name)
    : null;

  const content = (
    <div
      className={`bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl sm:rounded-3xl p-2 sm:p-3.5 md:p-4 shadow-2xl dir-rtl space-y-2 sm:space-y-3 flex flex-col overflow-hidden w-full max-w-full lg:max-w-7xl xl:max-w-[1600px] 2xl:max-w-[1800px] mx-auto ${
        onClose ? 'h-[95vh] max-h-[95vh]' : 'h-full max-h-full'
      }`}
    >
      {/* Date Range Selection Bar - Responsive across mobile and desktop */}
      <div className="bg-slate-50 dark:bg-slate-900/70 p-2 sm:p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 space-y-2 shrink-0">
        {/* Single Row on Mobile: List Selector + From Date + To Date (+ Close Button) */}
        <div className="flex items-center gap-1 sm:gap-2 w-full">
          {/* Customer List Selector */}
          <div className="relative flex-1 min-w-0 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg sm:rounded-xl px-1.5 sm:px-2.5 py-1 sm:py-1.5 shadow-2xs flex items-center justify-between gap-1">
            <div className="flex items-center gap-1 min-w-0 truncate">
              <FolderKanban className="w-3 h-3 xs:w-3.5 xs:h-3.5 text-amber-500 shrink-0" />
              <span className="text-[10px] xs:text-[11px] sm:text-xs font-black text-slate-800 dark:text-slate-200 truncate">
                {boxListId === 'all'
                  ? (isAr ? 'كل القوائم' : 'All Lists')
                  : (visibleLists.find((l) => l.id === boxListId)?.name || (isAr ? 'قائمة' : 'List'))}
              </span>
            </div>
            <select
              value={boxListId}
              onChange={(e) => setBoxListId(e.target.value)}
              className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
              title={isAr ? 'تصفية حسب القائمة' : 'Filter by List'}
            >
              <option value="all">
                {isAr ? `كل القوائم (${visibleLists.length})` : `All Lists (${visibleLists.length})`}
              </option>
              {visibleLists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3 h-3 text-slate-400 shrink-0 pointer-events-none" />
          </div>

          {/* From Date */}
          <div className="flex-1 min-w-0">
            <DateField
              value={startDate}
              onChange={setStartDate}
              prefixLabel={isAr ? 'من:' : 'From:'}
              prefixDotClass="bg-emerald-500"
              showIcon={false}
              isAr={isAr}
              title={isAr ? 'من تاريخ' : 'From Date'}
              className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg sm:rounded-xl px-1.5 sm:px-2.5 py-1 sm:py-1.5 shadow-2xs"
              labelClassName="text-[10px] xs:text-[11px] sm:text-xs font-black text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
              textClassName="font-mono font-bold text-[10px] xs:text-[11px] sm:text-xs text-slate-900 dark:text-slate-100 tracking-tight whitespace-nowrap text-left"
            />
          </div>

          {/* To Date */}
          <div className="flex-1 min-w-0">
            <DateField
              value={endDate}
              onChange={setEndDate}
              prefixLabel={isAr ? 'إلى:' : 'To:'}
              prefixDotClass="bg-teal-500"
              showIcon={false}
              isAr={isAr}
              title={isAr ? 'إلى تاريخ' : 'To Date'}
              className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg sm:rounded-xl px-1.5 sm:px-2.5 py-1 sm:py-1.5 shadow-2xs"
              labelClassName="text-[10px] xs:text-[11px] sm:text-xs font-black text-teal-700 dark:text-teal-400 whitespace-nowrap"
              textClassName="font-mono font-bold text-[10px] xs:text-[11px] sm:text-xs text-slate-900 dark:text-slate-100 tracking-tight whitespace-nowrap text-left"
            />
          </div>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 sm:p-1.5 rounded-lg sm:rounded-xl bg-white dark:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shrink-0 shadow-2xs"
              title={isAr ? 'إغلاق' : 'Close'}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Quick Presets in Single Horizontal Row */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setQuickPreset('today')}
            className={`flex-1 min-w-[70px] text-center py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer shadow-2xs ${
              startDate && startDate === endDate && startDate === getLocalDateString()
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {isAr ? 'اليوم' : 'Today'}
          </button>
          <button
            type="button"
            onClick={() => setQuickPreset('yesterday')}
            className="flex-1 min-w-[70px] text-center py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs"
          >
            {isAr ? 'أمس' : 'Yesterday'}
          </button>
          <button
            type="button"
            onClick={() => setQuickPreset('month')}
            className="flex-1 min-w-[80px] text-center py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs"
          >
            {isAr ? 'هذا الشهر' : 'This Month'}
          </button>
          <button
            type="button"
            onClick={() => setQuickPreset('all')}
            className={`flex-1 min-w-[70px] text-center py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer shadow-2xs ${
              !startDate && !endDate
                ? 'bg-emerald-600 text-white'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {isAr ? 'الكل' : 'All'}
          </button>
          {(startDate || endDate) && (
            <button
              type="button"
              onClick={() => setQuickPreset('all')}
              className="py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-800 cursor-pointer flex items-center justify-center gap-1 shrink-0 transition-all shadow-2xs"
            >
              <X className="w-3 h-3" />
              <span>{isAr ? 'إلغاء' : 'Reset'}</span>
            </button>
          )}

          {activeRepStats.length > 0 && (
            <div className="flex items-center gap-1.5 mr-auto shrink-0">
              <button
                type="button"
                onClick={handleExportAllRepsExcel}
                disabled={isExportingRepsExcel}
                className="py-1 px-2.5 rounded-lg text-[11px] sm:text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 transition-all shadow-2xs"
                title={isAr ? 'سحب كشف تسديدات المندوبين كملف Excel' : 'Export Reps Payments Excel'}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{isExportingRepsExcel ? (isAr ? 'جاري...' : 'Exporting...') : (isAr ? 'سحب ملف اكسل' : 'Export Excel')}</span>
              </button>
              <button
                type="button"
                onClick={() => handlePrintAllRepsSummary(grandTotal, activeRepStats)}
                className="py-1 px-2.5 rounded-lg text-[11px] sm:text-xs font-black text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-600 hover:text-white border border-teal-300 dark:border-teal-800 cursor-pointer flex items-center justify-center gap-1.5 shrink-0 transition-all shadow-2xs"
                title={isAr ? 'طباعة كشف إجمالي تسديدات جميع المندوبين' : 'Print All Reps Collections Summary'}
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isAr ? 'طباعة كشف شامل' : 'Print Report'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Grand Total Summary Banner */}
      <div className="px-3.5 py-2.5 rounded-xl bg-gradient-to-l from-emerald-50 to-teal-50 dark:from-emerald-950/50 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
            <Wallet className="w-4 h-4" />
          </div>
          <div>
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block leading-tight">
              {isAr ? 'مجموع تسديدات المندوبين' : 'Total Reps Collections'}
            </span>
            <span className="text-base sm:text-lg font-black text-emerald-700 dark:text-emerald-300 dir-ltr inline-block">
              {grandTotal.toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-emerald-200 dark:border-emerald-800">
            {activeRepStats.length} {isAr ? 'مندوب' : 'reps'}
          </span>
          <span className="text-xs font-black px-2.5 py-1 rounded-lg bg-emerald-600 text-white shadow-2xs">
            {totalPaymentsCount} {isAr ? 'تسديد' : 'payments'}
          </span>
        </div>
      </div>

      {/* Grid of Rep Stat Cards */}
      <div className="overflow-y-auto flex-1 p-0.5">
        {activeRepStats.length === 0 ? (
          <div className="text-center py-12 px-4 bg-slate-50 dark:bg-slate-900/40 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700/80 space-y-2 my-2">
            <Receipt className="w-10 h-10 mx-auto text-slate-400" />
            <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
              {isAr
                ? 'لا توجد تسديدات لأي مندوب في هذه الفترة المحددة'
                : 'No payments recorded for any representative in this selected date range'}
            </p>
            <p className="text-xs text-slate-400">
              {isAr
                ? 'جرب اختيار فترة زمنية أخرى أو إلغاء التصفية'
                : 'Try selecting a different date range or resetting filters'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4 md:gap-5">
            {activeRepStats.map(({ rep, totalCollected, paymentsCount, repPayments }) => {
              const repListsNames = (rep.allowedListIds || []).includes('all')
                ? (isAr ? 'جميع القوائم' : 'All Lists')
                : customerLists
                    .filter((l) => (rep.allowedListIds || []).includes(l.id))
                    .map((l) => l.name)
                    .join(', ') || (isAr ? 'لا توجد قائمة' : 'No lists');

              return (
                <div
                  key={rep.id}
                  onClick={() => {
                    setSelectedRepDetails(rep);
                  }}
                  className="bg-slate-50 dark:bg-slate-900/80 p-4 sm:p-5 rounded-2xl sm:rounded-3xl border-2 border-slate-200 dark:border-slate-700/80 flex flex-col justify-between space-y-3 hover:border-emerald-500 dark:hover:border-emerald-500 hover:shadow-lg transition-all cursor-pointer group"
                >
                  {/* Full-width Rep Identity Row - Never squeezed by buttons */}
                  <div className="flex items-start gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-teal-100 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 flex items-center justify-center font-black text-base shrink-0 shadow-2xs">
                      {rep.name ? rep.name.charAt(0) : 'م'}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 leading-snug break-words group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                        {rep.name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {rep.role === 'admin'
                            ? (isAr ? 'مدير التطبيق' : 'Admin')
                            : rep.role === 'supervisor'
                            ? (isAr ? 'مسؤول' : 'Supervisor')
                            : (isAr ? 'مندوب' : 'Rep')}
                        </span>
                        <span className="text-slate-300 dark:text-slate-600">•</span>
                        <span className="text-xs font-extrabold px-2 py-0.5 rounded-lg bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                          {paymentsCount} {isAr ? 'تسديد' : 'payments'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Total Collected Amount */}
                  <div className="bg-emerald-500/10 dark:bg-emerald-950/40 px-3.5 py-2.5 rounded-2xl border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-black text-slate-700 dark:text-slate-300">
                      {isAr ? 'إجمالي التحصيلات:' : 'Total Collected:'}
                    </span>
                    <span className="text-sm sm:text-base font-black text-emerald-800 dark:text-emerald-300 dir-ltr shrink-0">
                      {totalCollected.toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                    </span>
                  </div>

                  {/* Print & View Details Action Bar */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePrintRepReceipt(rep, totalCollected, paymentsCount, repPayments);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-600 hover:text-white dark:bg-blue-950/80 dark:hover:bg-blue-600 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-800 transition-all cursor-pointer shadow-2xs flex items-center gap-1.5 text-xs font-black active:scale-95 shrink-0"
                      title={isAr ? 'طباعة وصل كشف تحصيلات المندوب' : 'Print Collections Receipt'}
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{isAr ? 'طباعة وصل' : 'Print'}</span>
                    </button>

                    <span className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1 shrink-0 group-hover:translate-x-[-3px] transition-transform font-black">
                      {isAr ? 'عرض سجل التسديدات' : 'View Payments Log'}
                      <ChevronLeft className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 truncate">
                    {repListsNames}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  const repDetailsModalContent = selectedRepDetails && activeRepStat ? (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-1 sm:p-3 dir-rtl">
      <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-[99vw] lg:max-w-4xl h-[96vh] max-h-[96vh] flex flex-col shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Modal Header - Compact & Slim */}
        <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="p-1.5 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 break-words">
              {isAr ? `صندوق المندوب: ${selectedRepDetails.name}` : `Rep Box: ${selectedRepDetails.name}`}
            </h3>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleExportSingleRepExcel(activeRepStat.rep, activeRepStat.repPayments, activeRepStat.totalCollected)}
              disabled={isExportingRepsExcel}
              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-[11px] sm:text-xs font-black inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95"
              title={isAr ? 'سحب تسديدات المندوب كملف Excel' : 'Export Rep Excel'}
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{isAr ? 'سحب ملف اكسل' : 'Excel'}</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrintRepReceipt(activeRepStat.rep, activeRepStat.totalCollected, activeRepStat.paymentsCount, activeRepStat.repPayments)}
              className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] sm:text-xs font-black inline-flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer active:scale-95"
              title={isAr ? 'طباعة وصل تسديدات المندوب' : 'Print Collections Receipt'}
            >
              <Printer className="w-3.5 h-3.5" />
              <span>{isAr ? 'طباعة وصل تسديدات' : 'Print Receipt'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRepDetails(null)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Date Filter Bar - "من تاريخ" و "إلى تاريخ" مقابل بعضهما في نفس السطر */}
        <div className="p-2 sm:p-2.5 bg-slate-100/90 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 space-y-1.5 shrink-0">
          <div className="grid grid-cols-2 gap-2 items-center">
            {/* من تاريخ */}
            <DateField
              value={startDate}
              onChange={setStartDate}
              prefixLabel={isAr ? 'من تاريخ:' : 'From:'}
              prefixDotClass="bg-emerald-500"
              showIcon={false}
              isAr={isAr}
              title={isAr ? 'من تاريخ' : 'From Date'}
              className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-1.5 sm:px-2 py-1 shadow-2xs"
              labelClassName="text-[10px] sm:text-xs font-black text-emerald-700 dark:text-emerald-400 whitespace-nowrap"
              textClassName="font-mono font-bold text-[8.5px] xs:text-[9.5px] sm:text-[11px] text-slate-800 dark:text-slate-100 tracking-tighter whitespace-nowrap text-left"
            />

            {/* إلى تاريخ */}
            <DateField
              value={endDate}
              onChange={setEndDate}
              prefixLabel={isAr ? 'إلى تاريخ:' : 'To:'}
              prefixDotClass="bg-teal-500"
              showIcon={false}
              isAr={isAr}
              title={isAr ? 'إلى تاريخ' : 'To Date'}
              className="bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg px-1.5 sm:px-2 py-1 shadow-2xs"
              labelClassName="text-[10px] sm:text-xs font-black text-teal-700 dark:text-teal-400 whitespace-nowrap"
              textClassName="font-mono font-bold text-[8.5px] xs:text-[9.5px] sm:text-[11px] text-slate-800 dark:text-slate-100 tracking-tighter whitespace-nowrap text-left"
            />
          </div>

          {/* أزرار الفترات السريعة */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => {
                const today = getLocalDateString();
                setStartDate(today);
                setEndDate(today);
              }}
              className={`flex-1 min-w-[65px] text-center py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer shadow-2xs ${
                startDate && startDate === endDate && startDate === getLocalDateString()
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {isAr ? 'اليوم' : 'Today'}
            </button>
            <button
              type="button"
              onClick={() => {
                const y = new Date();
                y.setDate(y.getDate() - 1);
                const yStr = getLocalDateString(y);
                setStartDate(yStr);
                setEndDate(yStr);
              }}
              className="flex-1 min-w-[65px] text-center py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs"
            >
              {isAr ? 'أمس' : 'Yesterday'}
            </button>
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
                setStartDate(getLocalDateString(firstDay));
                setEndDate(getLocalDateString(now));
              }}
              className="flex-1 min-w-[75px] text-center py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer shadow-2xs"
            >
              {isAr ? 'هذا الشهر' : 'Month'}
            </button>
            <button
              type="button"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
              className={`flex-1 min-w-[65px] text-center py-1 px-2 rounded-lg text-[11px] sm:text-xs font-black transition-all cursor-pointer shadow-2xs ${
                !startDate && !endDate
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700'
              }`}
            >
              {isAr ? 'الكل' : 'All'}
            </button>
          </div>
        </div>

        {/* شريط المجموع - مصغر وأنيق ومدمج لتوفير أكبر مساحة ممكنة */}
        <div className="px-3.5 py-1.5 bg-emerald-50/90 dark:bg-emerald-950/40 border-b border-emerald-200/80 dark:border-emerald-800/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-emerald-800 dark:text-emerald-400">
              {isAr ? 'إجمالي المبالغ المستلمة:' : 'Total Received:'}
            </span>
            <span className="text-xs sm:text-sm font-black text-emerald-800 dark:text-emerald-300 dir-ltr">
              {activeRepStat.totalCollected.toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
            </span>
          </div>
          <span className="text-[10px] sm:text-[11px] px-2 py-0.5 rounded-md bg-emerald-600 text-white font-black shadow-2xs">
            {activeRepStat.paymentsCount} {isAr ? 'تسديد' : 'payments'}
          </span>
        </div>

        {/* Modal Content Body - Expanded Scrollable List */}
        <div className="p-2 sm:p-3 overflow-y-auto space-y-2 flex-1">
          {activeRepStat.repPayments.length === 0 ? (
            <div className="text-center py-12 text-slate-400 font-bold text-xs space-y-2 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 my-2">
              <Receipt className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
              <p>{isAr ? 'لا توجد تسديدات مسجلة للمندوب في هذه الفترة' : 'No payments found for this period'}</p>
            </div>
          ) : (
            activeRepStat.repPayments.map((p) => {
              const { cleanNote } = getPaymentFormattedDateAndTime(p, isAr);

              return (
                <div
                  key={p.id}
                  className="bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-400 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm font-black">
                    <span className="text-slate-900 dark:text-slate-100 truncate">{p.customerName}</span>
                    <span className="text-emerald-700 dark:text-emerald-300 dir-ltr font-black shrink-0">
                      {getPaymentAmount(p).toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                    </span>
                  </div>
                  {cleanNote && (
                    <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 font-bold truncate mt-0.5">
                      {cleanNote}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-2.5 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-700 flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => setSelectedRepDetails(null)}
            className="px-4 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-black hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors cursor-pointer shadow-2xs"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <>
      {onClose ? (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 dir-rtl animate-in fade-in duration-150">
          {content}
          {repDetailsModalContent}
        </div>
      ) : (
        <div className="space-y-4">
          {content}
          {repDetailsModalContent}
        </div>
      )}

      {/* Rep Receipt Modal for thermal/PDF/image printing */}
      <RepReceiptModal
        isOpen={isRepReceiptModalOpen}
        receipt={activeRepReceipt}
        onClose={() => {
          setIsRepReceiptModalOpen(false);
          setActiveRepReceipt(null);
        }}
      />

      {/* Single Customer Payment Receipt Modal */}
      <ReceiptModal
        isOpen={isPaymentReceiptModalOpen}
        receipt={activePaymentReceipt}
        onClose={() => {
          setIsPaymentReceiptModalOpen(false);
          setActivePaymentReceipt(null);
        }}
      />
    </>
  );
};
