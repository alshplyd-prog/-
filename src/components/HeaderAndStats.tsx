import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  Receipt,
  Wifi,
  WifiOff,
  History,
  Users,
  UserPlus,
  Boxes,
  ChevronDown,
  ArrowRight,
  Download,
  Upload,
  Globe,
  LogOut,
  Shield,
  User,
  Smartphone,
  FolderKanban,
  Printer,
  Bell,
  CheckCheck,
  AlertCircle,
  CheckCircle2,
  Trash2,
  ShieldAlert,
  Edit2,
  RefreshCw,
  Database,
  Cloud,
  ShieldCheck,
  Sparkles,
  Camera,
  Image as ImageIcon,
  Check,
  Lock,
  Zap,
  Layers,
  ListFilter,
  CalendarClock,
  BellRing,
  FileSpreadsheet
} from 'lucide-react';
import { Language, InstallmentContract, PaymentRecord, ActiveTab, SalesRepresentative, CustomerList, Employee, EmployeeTransaction, PaymentConflictRecord, AppointmentRecord } from '../types';
import { DEFAULT_REPS } from '../data/initialContracts';
import { reconcileAllLocalWithDatabase } from '../lib/postgresClient';
import { requestAllBackgroundAndSyncPermissions } from '../lib/offlineQueue';
import { isAppointmentDueForNotification, requestExternalNotificationPermission, showBrowserNotification, canRepAccessList, resolveEffectiveListId } from '../lib/dateUtils';
import { registerBackHandler } from '../lib/backButtonManager';

interface AppNotificationItem {
  id: string;
  type: 'sale' | 'payment' | 'rep_debt' | 'rep_repay' | 'conflict_pending' | 'conflict_resolved_rep' | 'conflict_resolved_team' | 'excess_payment' | 'appointment_due';
  title: string;
  message: string;
  timestamp: string;
  dateObj: Date;
  customerName?: string;
  contractId?: string;
  repName?: string;
  amount?: number;
  listName?: string;
  conflictId?: string;
  paymentRecord?: PaymentRecord;
  contractRecord?: InstallmentContract;
  neededAmount?: number;
  expectedTotal?: number;
  totalPaidPayments?: number;
}

interface HeaderAndStatsProps {
  currentRep: SalesRepresentative | null;
  reps?: SalesRepresentative[];
  onSelectRep?: (rep: SalesRepresentative) => void;
  onLogoutRep: () => void;
  onOpenRepsModal?: () => void;
  onOpenStatementModal?: () => void;
  onOpenPrinterSettings?: () => void;
  onOpenOfflineConflictsModal?: () => void;
  paymentConflicts?: PaymentConflictRecord[];
  onRejectConflict?: (conflict: PaymentConflictRecord) => void;
  onUpdateRep?: (id: string, updates: Partial<SalesRepresentative>) => Promise<void>;
  onViewSplash?: () => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  contracts: InstallmentContract[];
  payments: PaymentRecord[];
  employees?: Employee[];
  employeeTransactions?: EmployeeTransaction[];
  customerLists?: CustomerList[];
  selectedListId?: string;
  onSelectListId?: (id: string) => void;
  inventoryCount: number;
  lang: Language;
  onToggleLang: () => void;
  onOpenAddModal: () => void;
  onOpenInventoryModal?: () => void;
  isSyncing: boolean;
  syncError: boolean;
  pendingCount?: number;
  onManualSync?: () => void;
  onOpenBackgroundSync?: () => void;
  onOpenPaymentsHistoryWithFilter?: (customerName: string) => void;
  onSettleExcessPayment?: (contractId: string, customerName?: string) => Promise<void> | void;
  onUpdatePayment?: (payment: PaymentRecord, newAmount: number, note?: string) => Promise<void> | void;
  onDeletePayment?: (payment: PaymentRecord) => Promise<void> | void;
  displayedContractsCount?: number;
  onOpenServerQueries?: () => void;
  appointments?: AppointmentRecord[];
  onOpenAppointmentsBox?: () => void;
  inTitleBar?: boolean;
  isSidebarOpen?: boolean;
  onExportCustomersExcel?: () => void;
  isExportingCustomersExcel?: boolean;
  selectedCustomersCount?: number;
  canExportCustomersExcel?: boolean;
}

export const HeaderAndStats: React.FC<HeaderAndStatsProps> = ({
  currentRep,
  reps = [],
  onLogoutRep,
  onOpenRepsModal,
  onOpenStatementModal,
  customerLists = [],
  selectedListId = 'all',
  onSelectListId,
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  inventoryCount,
  lang,
  onToggleLang,
  onOpenAddModal,
  onOpenPrinterSettings,
  onOpenOfflineConflictsModal,
  paymentConflicts = [],
  onRejectConflict,
  isSyncing,
  syncError,
  pendingCount = 0,
  onManualSync,
  onOpenBackgroundSync,
  onOpenPaymentsHistoryWithFilter,
  onSettleExcessPayment,
  onOpenServerQueries,
  contracts = [],
  payments = [],
  employees = [],
  employeeTransactions = [],
  onUpdateRep,
  onViewSplash,
  onUpdatePayment,
  onDeletePayment,
  displayedContractsCount,
  appointments = [],
  onOpenAppointmentsBox,
  inTitleBar = false,
  isSidebarOpen = true,
  onExportCustomersExcel,
  isExportingCustomersExcel = false,
  selectedCustomersCount = 0,
  canExportCustomersExcel = false,
}) => {
  const isAr = lang === 'ar';

  const storageKey = `sami_app_read_notifs_${currentRep?.id || 'admin'}`;

  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isListDropdownOpen, setIsListDropdownOpen] = useState(false);
  const listDropdownRef = useRef<HTMLDivElement>(null);
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const isSearchComposingRef = useRef<boolean>(false);
  const lastPropagatedSearchRef = useRef<string>(searchQuery);
  const searchDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (listDropdownRef.current && !listDropdownRef.current.contains(event.target as Node)) {
        setIsListDropdownOpen(false);
      }
    };
    if (isListDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isListDropdownOpen]);

  // External Device Notification Permission & Testing state
  const [isExternalNotifGranted, setIsExternalNotifGranted] = useState<boolean>(() => {
    return typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted';
  });
  const [notifFeedback, setNotifFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let isMounted = true;
    const checkPerm = async () => {
      try {
        const { isExternalNotificationEnabled } = await import('../lib/capacitorPush');
        const granted = await isExternalNotificationEnabled();
        if (isMounted) setIsExternalNotifGranted(granted);
      } catch (e) {
        if (typeof window !== 'undefined' && 'Notification' in window && isMounted) {
          setIsExternalNotifGranted(Notification.permission === 'granted');
        }
      }
    };
    checkPerm();
    return () => {
      isMounted = false;
    };
  }, [isNotificationsOpen, currentRep?.id]);

  const handleEnableExternalNotifications = async () => {
    try {
      setNotifFeedback(null);
      const granted = await requestExternalNotificationPermission(currentRep);
      setIsExternalNotifGranted(granted);
      if (granted) {
        await showBrowserNotification(
          isAr ? 'الكرار للتقسيط' : 'Al-Karrar Installments',
          isAr
            ? 'تم تفعيل الإشعارات الخارجية على جهازك بنجاح! ستصلك تنبيهات المبيعات والمواعيد والتسديدات.'
            : 'External device notifications enabled successfully!',
          { tag: `enable_notif_${Date.now()}` }
        );
        setNotifFeedback({
          type: 'success',
          text: isAr ? 'تم تفعيل الإشعارات الخارجية على جهازك بنجاح ✓' : 'External notifications enabled ✓',
        });
      } else {
        setNotifFeedback({
          type: 'error',
          text: isAr ? 'يرجى السماح بصلاحية الإشعارات من إعدادات جهازك أو المتصفح' : 'Please allow notification permission in device settings',
        });
      }
    } catch (e) {
      console.warn('handleEnableExternalNotifications error:', e);
    }
  };

  const handleTestExternalNotification = async () => {
    setNotifFeedback(null);
    const { isExternalNotificationEnabled, registerWebPushSubscription } = await import('../lib/capacitorPush');
    const currentlyEnabled = await isExternalNotificationEnabled();
    setIsExternalNotifGranted(currentlyEnabled);
    if (currentlyEnabled && currentRep) {
      registerWebPushSubscription(currentRep).catch(() => {});
    }
    const success = await showBrowserNotification(
      isAr ? '🔔 إشعار خارجي تجريبي' : '🔔 Test External Notification',
      isAr
        ? 'تم استلام الإشعار الخارجي على شاشة جهازك بنجاح! نظام الإشعارات نشط ومستعد.'
        : 'External device notification received successfully!',
      { tag: `test_notif_${Date.now()}` }
    );
    if (success) {
      setNotifFeedback({
        type: 'success',
        text: isAr ? 'تم إرسال الإشعار التجريبي لشريط الإشعارات وشاشة الجهاز ✓' : 'Test notification sent ✓',
      });
    } else if (!currentlyEnabled) {
      setNotifFeedback({
        type: 'error',
        text: isAr ? 'يرجى الضغط على زر تفعيل الآن أولاً للسماح بالإشعارات' : 'Please enable notifications first',
      });
    }
  };

  // Dedicated Quick Edit for Excess Payment from Notification
  const [quickExcessEdit, setQuickExcessEdit] = useState<{
    notifId: string;
    contract: InstallmentContract;
    payment: PaymentRecord;
    excessAmount: number;
    neededToZero: number;
    newAmount: string;
    note: string;
  } | null>(null);
  const [isSavingExcessEdit, setIsSavingExcessEdit] = useState(false);

  useEffect(() => {
    if (!isListDropdownOpen) return;
    return registerBackHandler(() => {
      setIsListDropdownOpen(false);
      return true;
    });
  }, [isListDropdownOpen]);

  useEffect(() => {
    if (!isNotificationsOpen) return;
    return registerBackHandler(() => {
      setIsNotificationsOpen(false);
      return true;
    });
  }, [isNotificationsOpen]);

  useEffect(() => {
    if (!quickExcessEdit) return;
    return registerBackHandler(() => {
      setQuickExcessEdit(null);
      return true;
    });
  }, [quickExcessEdit]);

  useEffect(() => {
    // Only sync external searchQuery changes (e.g. EmptyState "Clear Search") when not actively focused or composing
    if (
      searchQuery !== lastPropagatedSearchRef.current &&
      !isSearchComposingRef.current &&
      typeof document !== 'undefined' &&
      document.activeElement !== searchInputRef.current
    ) {
      lastPropagatedSearchRef.current = searchQuery;
      setLocalSearch(searchQuery);
      if (searchInputRef.current) {
        searchInputRef.current.value = searchQuery;
      }
    }
  }, [searchQuery]);

  useEffect(() => {
    return () => {
      if (searchDebounceTimerRef.current) {
        clearTimeout(searchDebounceTimerRef.current);
      }
    };
  }, []);
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setReadNotifIds(saved ? JSON.parse(saved) : []);
    } catch (e) {
      setReadNotifIds([]);
    }
  }, [storageKey]);

  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotificationsOpen(false);
      }
    };
    if (isNotificationsOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isNotificationsOpen]);

  const saveReadNotifs = (ids: string[]) => {
    setReadNotifIds(ids);
    try {
      localStorage.setItem(storageKey, JSON.stringify(ids));
    } catch (e) {
      // ignore
    }
  };

  const isAdmin = !currentRep || currentRep.role === 'admin';
  const isSupervisorOrAdmin = !currentRep || currentRep.role === 'admin' || currentRep.role === 'supervisor';

  const notifications: AppNotificationItem[] = useMemo(() => {
    const listMap = new Map(customerLists.map((l) => [l.id, l.name]));
    const items: AppNotificationItem[] = [];

    const isAddedByMe = (creatorName?: string) => {
      const cleanCreator = (creatorName || '').trim().toLowerCase();
      const isAdminCreator =
        !cleanCreator ||
        cleanCreator === 'admin' ||
        cleanCreator === 'مدير' ||
        cleanCreator === 'المسؤول' ||
        cleanCreator === 'مدير النظام';

      if (!currentRep || currentRep.role === 'admin') {
        if (isAdminCreator) return true;
        if (currentRep && cleanCreator === currentRep.name.trim().toLowerCase()) return true;
        return false;
      }

      if (cleanCreator === currentRep.name.trim().toLowerCase()) {
        return true;
      }
      return false;
    };

    // Strict list permission checker: anyone who can access a list sees every notification related to it
    const isRepAllowedList = (listId?: string | null, listName?: string | null): boolean => {
      if (!currentRep) return true;
      return canRepAccessList(currentRep, listId, listName, customerLists);
    };

    // 1. New sales alerts: shown strictly to users with access to the customer list
    contracts.forEach((c) => {
      const resolvedListId = resolveEffectiveListId(c, undefined, customerLists);
      const hasAccess = isRepAllowedList(resolvedListId, c.listName);

      const displayRepName =
        c.repName === 'سيد نزار' || c.customerName?.includes('محمد خالد')
          ? 'ضياء المحاسب'
          : c.repName || (isAr ? 'المسؤول' : 'Admin');

      if (hasAccess) {
        const listName = c.listName || (resolvedListId ? listMap.get(resolvedListId) : '') || (isAr ? 'عامة' : 'General');
        items.push({
          id: `sale-${c.id}`,
          type: 'sale',
          title: isAr ? 'إشعار مبيع جديد' : 'New Sale Added',
          message: isAr
            ? `تم إضافة مبيع للزبون "${c.customerName}" في قائمة (${listName}) بمبلغ ${Number(c.totalPrice || 0).toLocaleString('en-US')} د.ع بواسطة ${displayRepName}`
            : `New sale added for "${c.customerName}" in list (${listName}) of ${Number(c.totalPrice || 0).toLocaleString('en-US')} IQD by ${displayRepName}`,
          timestamp: c.createdAt || new Date().toISOString(),
          dateObj: new Date(c.createdAt || Date.now()),
          customerName: c.customerName,
          repName: displayRepName,
          amount: c.totalPrice,
          listName,
        });
      }
    });

    // 2. Alert for employee debt (loan) or return debt (repay):
    // STRICTLY only show to the account owner (employee/rep himself)
    const normAr = (s?: string) =>
      String(s || '').trim().toLowerCase().replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
    const empMap = new Map(employees.map((e) => [e.id, e]));
    employeeTransactions.forEach((tx) => {
      const displayTxRepName =
        tx.repName === 'سيد نزار'
          ? 'ضياء المحاسب'
          : tx.repName || (isAr ? 'المسؤول' : 'Admin');

      const emp = empMap.get(tx.employeeId);
      const empName = (tx as any).employeeName || emp?.name || (isAr ? 'مندوب / موظف' : 'Employee');

      const isMyEmployeeRecord =
        Boolean(currentRep) &&
        (tx.employeeId === currentRep?.id ||
          tx.employeeId === `rep-emp-${currentRep?.id}` ||
          tx.employeeId === `rep_${currentRep?.id}` ||
          emp?.id === currentRep?.id ||
          emp?.repId === currentRep?.id ||
          (Boolean((tx as any).employeeName || emp?.name) &&
            normAr((tx as any).employeeName || emp?.name) === normAr(currentRep?.name)));

      if (isMyEmployeeRecord) {
        const isLoan = tx.type === 'loan';
        items.push({
          id: `rep-tx-${tx.id}`,
          type: isLoan ? 'rep_debt' : 'rep_repay',
          title: isLoan
            ? (isAr ? 'إشعار سلفة / دين جديد' : 'New Debt / Loan Alert')
            : (isAr ? 'إشعار سداد / راجع دين' : 'Debt Return / Repay Alert'),
          message: isLoan
            ? (isAr
              ? `تم تسجيل دين (سلفة) على المندوب/الموظف "${empName}" بمبلغ ${Number(tx.amount || 0).toLocaleString('en-US')} د.ع بواسطة ${displayTxRepName} ${tx.notes || tx.note ? `(${tx.notes || tx.note})` : ''}`
              : `Debt (Loan) of ${Number(tx.amount || 0).toLocaleString('en-US')} IQD recorded for "${empName}" by ${displayTxRepName} ${tx.notes || tx.note ? `(${tx.notes || tx.note})` : ''}`)
            : (isAr
              ? `تم استلام راجع دين (سداد) من المندوب/الموظف "${empName}" بمبلغ ${Number(tx.amount || 0).toLocaleString('en-US')} د.ع بواسطة ${displayTxRepName} ${tx.notes || tx.note ? `(${tx.notes || tx.note})` : ''}`
              : `Debt return of ${Number(tx.amount || 0).toLocaleString('en-US')} IQD received from "${empName}" by ${displayTxRepName} ${tx.notes || tx.note ? `(${tx.notes || tx.note})` : ''}`),
          timestamp: tx.createdAt || new Date().toISOString(),
          dateObj: new Date(tx.createdAt || Date.now()),
          repName: empName,
          amount: tx.amount,
        });
      }
    });

    // 3. Payment Conflicts Alerts: shown to everyone opening the list ("والباقي لكل واحد فاتح القائمه")
    paymentConflicts.forEach((conflict) => {
      const targetContract = contracts.find((con) =>
        conflict.contractId
          ? con.id === conflict.contractId
          : Boolean(conflict.customerName && con.customerName && con.customerName.trim().toLowerCase() === conflict.customerName.trim().toLowerCase())
      );
      const conflictListId = resolveEffectiveListId(conflict, contracts, customerLists);
      const conflictListName = (conflict as any).listName || targetContract?.listName;
      const isMyConflict = Boolean(currentRep && conflict.repName === currentRep.name);
      const hasConflictAccess = isMyConflict || isRepAllowedList(conflictListId, conflictListName);

      if (!hasConflictAccess) return;

      const dateVal = conflict.resolvedAt || conflict.createdAt || new Date().toISOString();
      const dateObj = new Date(dateVal);

      if (conflict.status === 'pending_review') {
        items.push({
          id: `conflict-pending-${conflict.id}`,
          type: 'conflict_pending',
          title: isAr ? 'تنبيه: دفعة معلقة وتحت المراجعة' : 'Alert: Pending Offline Payment Conflict',
          message: isAr
            ? `تم استقبال تسديد من المندوب "${conflict.repName}" للزبون "${conflict.customerName}" بمبلغ (${Number(conflict.attemptedAmount).toLocaleString('en-US')} د.ع) يتجاوز باقي الدين الحقيقي (${Number(conflict.actualRemainingBalance).toLocaleString('en-US')} د.ع). يرجى المراجعة والتصفية.`
            : `Payment of ${Number(conflict.attemptedAmount).toLocaleString('en-US')} IQD from rep "${conflict.repName}" for "${conflict.customerName}" exceeds actual remaining balance (${Number(conflict.actualRemainingBalance).toLocaleString('en-US')} IQD).`,
          timestamp: dateVal,
          dateObj: isNaN(dateObj.getTime()) ? new Date() : dateObj,
          repName: conflict.repName,
          amount: conflict.attemptedAmount,
          conflictId: conflict.id,
        });
      } else if (conflict.status === 'resolved') {
        const acceptedAmt = typeof conflict.acceptedAmount === 'number' ? conflict.acceptedAmount : conflict.actualRemainingBalance;
        const excessAmt = typeof conflict.excessAmount === 'number' ? conflict.excessAmount : Math.max(0, conflict.attemptedAmount - acceptedAmt);
        items.push({
          id: `conflict-res-team-${conflict.id}`,
          type: 'conflict_resolved_team',
          title: isAr ? 'إشعار تسوية: تم تصفير الحساب وتحديد حوزة المندوب' : 'Settlement Notice: Account Settled & Rep Custody Defined',
          message: conflict.note
            ? conflict.note
            : (isAr
                ? `تم تسوية حساب الزبون "${conflict.customerName}" وتصفير الحساب بنجاح. المبلغ الفائض في حوزة المندوب "${conflict.repName}": (${Number(excessAmt).toLocaleString('en-US')} د.ع).`
                : `Customer "${conflict.customerName}" account settled. Excess amount in custody of rep "${conflict.repName}": (${Number(excessAmt).toLocaleString('en-US')} IQD).`),
          timestamp: dateVal,
          dateObj: isNaN(dateObj.getTime()) ? new Date() : dateObj,
          repName: conflict.repName,
          amount: acceptedAmt,
          conflictId: conflict.id,
        });
      }
    });

    // 4. Excess Payments Alerts (where remaining balance is 0 but recorded sum is excess)
    contracts.forEach((c) => {
      const contractPayments = payments.filter((p) => p.contractId === c.id || p.customerName === c.customerName);
      if (contractPayments.length === 0) return;

      const expectedInstallmentTotal = Math.max(0, (c.totalPrice || 0) - (c.advancePayment || 0));
      const totalPaidPayments = contractPayments.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);

      const excessAmount = totalPaidPayments - expectedInstallmentTotal;

      if (excessAmount > 0 && expectedInstallmentTotal > 0) {
        const sortedPayments = [...contractPayments].sort(
          (a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime()
        );
        const lastPayment = sortedPayments[0];
        if (!lastPayment) return;

        const otherPaymentsSum = totalPaidPayments - (Number(lastPayment.amountPaid) || 0);
        const neededToZero = Math.max(0, expectedInstallmentTotal - otherPaymentsSum);

        const repNameOfPayment = lastPayment.repName || c.repName || (isAr ? 'المندوب' : 'Rep');

        const isMyContract = Boolean(currentRep && (c.repName === currentRep.name || lastPayment.repName === currentRep.name));
        const cListId = resolveEffectiveListId(c, undefined, customerLists);
        const hasAccess = isMyContract || isRepAllowedList(cListId, c.listName);

        if (hasAccess) {
          items.push({
            id: `excess-payment-${c.id}-${lastPayment.id}`,
            type: 'excess_payment',
            title: isAr ? 'تنبيه: دفعة زائدة (الباقي 0)' : 'Alert: Excess Payment (Remaining 0)',
            message: isAr
              ? `الزبون "${c.customerName}" لديه دفعة زائدة بقيمة (${Number(excessAmount).toLocaleString('en-US')} د.ع). سجلها المندوب "${repNameOfPayment}". يرجى تسوية الدفعة لحذف الفائض (${Number(excessAmount).toLocaleString('en-US')} د.ع) وتصفير الحساب أو تعديلها.`
              : `Customer "${c.customerName}" has an excess payment of ${Number(excessAmount).toLocaleString('en-US')} IQD recorded by "${repNameOfPayment}". Please settle or edit this payment.`,
            timestamp: lastPayment.createdAt || lastPayment.paymentDate || new Date().toISOString(),
            dateObj: new Date(lastPayment.createdAt || lastPayment.paymentDate || Date.now()),
            customerName: c.customerName,
            contractId: c.id,
            repName: repNameOfPayment,
            amount: excessAmount,
            paymentRecord: lastPayment,
            contractRecord: c,
            neededAmount: neededToZero,
            expectedTotal: expectedInstallmentTotal,
            totalPaidPayments: totalPaidPayments,
          });
        }
      }
    });

    // 4. Appointments due alerts (المواعيد المستحقة والتنبيهات: الأسبوعي والشهري دائمي، والمخصص يحذف بعد 3 أيام، وإذا الباقي 0 يحذف أي نوع)
    if (appointments && appointments.length > 0) {
      const now = new Date();

      appointments.forEach((app) => {
        // Check if representative has access to this appointment's contract/list
        const matchedApptContract = contracts.find((c) => c.id === app.contractId || (app.customerName && c.customerName.trim().toLowerCase() === app.customerName.trim().toLowerCase()));
        const apptListId = resolveEffectiveListId(app, contracts, customerLists);
        const apptListName = app.listName || matchedApptContract?.listName;
        const hasListAccess = isRepAllowedList(apptListId, apptListName);

        if (hasListAccess && isAppointmentDueForNotification(app, contracts, now)) {
          const timeLabel = app.appointmentTime || app.dueTime ? ` [الساعة ${app.appointmentTime || app.dueTime}]` : '';
          items.push({
            id: `appt-due-${app.id}`,
            type: 'appointment_due',
            title: isAr ? `موعد مستحق: ${app.customerName}` : `Due Appointment: ${app.customerName}`,
            message: isAr
              ? `حان موعد الزبون "${app.customerName}"${app.note || app.notes ? ` - ${app.note || app.notes}` : ''}${timeLabel}`
              : `Appointment due for "${app.customerName}"${app.note || app.notes ? ` - ${app.note || app.notes}` : ''}${timeLabel}`,
            timestamp: app.appointmentDate || app.dueDate || new Date().toISOString(),
            dateObj: new Date(app.appointmentDate || app.dueDate || Date.now()),
            customerName: app.customerName,
            contractId: app.contractId,
            listName: app.listName,
            repName: app.createdByName || app.createdByRepName,
          });
        }
      });
    }

    // Filter out notifications older than 3 days (3 * 24 * 60 * 60 * 1000 ms), but keep all active pending conflicts & excess payments & due appointments
    const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const recentItems = items.filter((item) => {
      if (item.type === 'conflict_pending' || item.type === 'excess_payment' || item.type === 'appointment_due') return true;
      const itemMs = item.dateObj.getTime();
      if (isNaN(itemMs)) return true;
      return nowMs - itemMs <= threeDaysMs;
    });

    recentItems.sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());
    return recentItems.slice(0, 40);
  }, [contracts, payments, employeeTransactions, employees, customerLists, currentRep, isSupervisorOrAdmin, isAdmin, isAr, paymentConflicts, appointments]);

  const unreadCount = notifications.filter((n) => !readNotifIds.includes(n.id)).length;
  const pendingConflictsCount = paymentConflicts.filter((c) => c.status === 'pending_review').length;

  const hasFullAccess = !currentRep || !currentRep.allowedListIds || currentRep.allowedListIds.includes('all');

  const visibleLists = customerLists.filter((list) => {
    if (hasFullAccess) return true;
    return currentRep.allowedListIds?.includes(list.id);
  });

  const listCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const list of customerLists) {
      counts[list.id] = contracts.filter(
        (c) => c.listId === list.id || (c.listName && c.listName.trim() === list.name.trim())
      ).length;
    }
    return counts;
  }, [contracts, customerLists]);

  const selectedListObj = useMemo(() => {
    if (selectedListId === 'all') return null;
    return customerLists.find((l) => l.id === selectedListId) || null;
  }, [selectedListId, customerLists]);

  const selectedListLabel = useMemo(() => {
    if (selectedListId === 'all' || !selectedListObj) {
      return isAr ? 'جميع القوائم' : 'All Lists';
    }
    return selectedListObj.name;
  }, [selectedListId, selectedListObj, isAr]);

  const activeSectionBadge =
    activeTab === 'funds'
      ? isAr
        ? 'الصناديق والخزائن'
        : 'Funds & Treasury'
      : activeTab === 'employees'
      ? isAr
        ? 'صندوق الديون والسلف'
        : 'Debts & Loans'
      : activeTab === 'inventory'
      ? isAr
        ? 'المخزن والمواد'
        : 'Inventory'
      : isAr
      ? 'الزبائن'
      : 'Customers';

  return (
    <div
      className={
        inTitleBar
          ? 'w-full min-w-0 dir-rtl'
          : 'bg-white/95 dark:bg-slate-800/95 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-700/90 sticky top-0 z-40 shadow-xs dir-rtl'
      }
    >
      <div className={inTitleBar ? 'w-full px-0.5' : 'w-full px-2 sm:px-4 md:px-5 py-2'}>
        {/* Toolbar Opposite Window Controls: List Selector + Search + Sync + Notifications + Logout */}
        <div className="flex flex-wrap lg:flex-nowrap items-center justify-between gap-1.5 sm:gap-2">
          {/* Right side (Start in RTL): List Selector + Search (shifted left past the sidebar when in title bar) */}
          {(activeTab === 'customers' || activeTab === 'home') ? (
            <div
              className={`flex items-center gap-1.5 flex-1 min-w-0 transition-all duration-200 ${
                inTitleBar
                  ? isSidebarOpen
                    ? 'rtl:sm:mr-52 rtl:md:mr-64 ltr:sm:ml-52 ltr:md:ml-64'
                    : 'rtl:sm:mr-14 ltr:sm:ml-14'
                  : ''
              }`}
              style={inTitleBar ? ({ WebkitAppRegion: 'no-drag' } as React.CSSProperties) : undefined}
            >
              {/* Customer List Selector (اختيار قائمة) */}
              {onSelectListId && (
                <div className="relative w-44 sm:w-52 md:w-56 shrink-0" ref={listDropdownRef}>
                  <button
                    type="button"
                    onClick={() => setIsListDropdownOpen((prev) => !prev)}
                    className={`w-full flex items-center justify-between px-2.5 py-1 rounded-xl border text-[11px] font-black transition-all cursor-pointer shadow-2xs ${
                      inTitleBar
                        ? selectedListId !== 'all'
                          ? 'bg-teal-600 text-white border-teal-300'
                          : 'bg-[#092826] hover:bg-[#07201f] text-teal-50 border-teal-500/60'
                        : selectedListId !== 'all'
                          ? 'bg-[#134e4a] text-white border-teal-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <Layers className={`w-3.5 h-3.5 shrink-0 ${inTitleBar || selectedListId !== 'all' ? 'text-teal-200' : 'text-teal-600'}`} />
                      <span className={`font-bold ${inTitleBar || selectedListId !== 'all' ? 'text-teal-200' : 'text-slate-500 dark:text-slate-400'}`}>
                        {isAr ? 'اختيار قائمة:' : 'List:'}
                      </span>
                      <span className={`font-black truncate ${inTitleBar || selectedListId !== 'all' ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                        {selectedListLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span
                        className={`text-[9.5px] px-1.5 py-0.5 rounded-md font-extrabold ${
                          inTitleBar || selectedListId !== 'all'
                            ? 'bg-teal-950/80 text-teal-100'
                            : 'bg-slate-200/70 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {selectedListId === 'all' ? contracts.length : (listCounts[selectedListId] || 0)}
                      </span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-200 ${
                          inTitleBar || selectedListId !== 'all' ? 'text-teal-200' : 'text-slate-400'
                        } ${isListDropdownOpen ? 'rotate-180' : ''}`}
                      />
                    </div>
                  </button>

                  {/* Dropdown Menu */}
                  {isListDropdownOpen && (
                    <div className="absolute top-full right-0 left-0 mt-1.5 z-50 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl p-1.5 max-h-72 overflow-y-auto space-y-1 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-2.5 py-1 text-[10px] font-black text-slate-400 border-b border-slate-100 dark:border-slate-700/60 mb-1">
                        {isAr ? 'اختيار قائمة الزبائن' : 'Select Customer List'}
                      </div>

                      {/* All Lists Option */}
                      <button
                        type="button"
                        onClick={() => {
                          onSelectListId('all');
                          setIsListDropdownOpen(false);
                        }}
                        className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-xs text-right cursor-pointer transition-colors ${
                          selectedListId === 'all'
                            ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-black border border-teal-200 dark:border-teal-800/80'
                            : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold'
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <Layers className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span>{isAr ? 'جميع القوائم' : 'All Lists'}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-extrabold">
                            {contracts.length}
                          </span>
                          {selectedListId === 'all' && <Check className="w-3.5 h-3.5 text-teal-600" />}
                        </div>
                      </button>

                      <div className="h-px bg-slate-100 dark:bg-slate-700 my-1" />

                      {/* Individual Lists */}
                      {visibleLists.length === 0 ? (
                        <div className="px-3 py-2 text-center text-xs text-slate-400 font-bold">
                          {isAr ? 'لا توجد قوائم مخصصة' : 'No lists available'}
                        </div>
                      ) : (
                        visibleLists.map((list) => {
                          const isSelected = selectedListId === list.id;
                          const count = listCounts[list.id] || 0;
                          return (
                            <button
                              key={list.id}
                              type="button"
                              onClick={() => {
                                onSelectListId(list.id);
                                setIsListDropdownOpen(false);
                              }}
                              className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-xs text-right cursor-pointer transition-colors ${
                                isSelected
                                  ? 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-black border border-teal-200 dark:border-teal-800/80'
                                  : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 font-bold'
                              }`}
                            >
                              <div className="flex items-center gap-2 truncate">
                                <span className="w-2 h-2 rounded-full bg-teal-500 shrink-0" />
                                <span className="truncate">{list.name}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-extrabold">
                                  {count}
                                </span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-teal-600" />}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Search Input */}
              <div className="relative flex-1 min-w-[140px] max-w-md">
                <div className={`absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none flex items-center justify-center ${inTitleBar ? 'text-teal-200/80' : 'text-slate-400'}`}>
                  <Search className="w-3.5 h-3.5" />
                </div>
                <input
                  ref={searchInputRef}
                  type="text"
                  defaultValue={searchQuery}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  onCompositionStart={() => {
                    isSearchComposingRef.current = true;
                  }}
                  onCompositionEnd={(e) => {
                    isSearchComposingRef.current = false;
                    const val = e.currentTarget.value;
                    setLocalSearch(val);
                    if (searchDebounceTimerRef.current) {
                      clearTimeout(searchDebounceTimerRef.current);
                    }
                    searchDebounceTimerRef.current = setTimeout(() => {
                      lastPropagatedSearchRef.current = val;
                      onSearchChange(val);
                    }, 100);
                  }}
                  onChange={(e) => {
                    const val = e.currentTarget.value;
                    setLocalSearch(val);
                    const isComposingNow = Boolean((e.nativeEvent as InputEvent)?.isComposing || isSearchComposingRef.current);
                    if (searchDebounceTimerRef.current) {
                      clearTimeout(searchDebounceTimerRef.current);
                    }
                    searchDebounceTimerRef.current = setTimeout(() => {
                      const latestVal = searchInputRef.current ? searchInputRef.current.value : val;
                      lastPropagatedSearchRef.current = latestVal;
                      onSearchChange(latestVal);
                    }, isComposingNow ? 260 : 180);
                  }}
                  placeholder={isAr ? 'البحث عن زبون أو رقم هاتف...' : 'Search customer or phone...'}
                  className={`w-full pr-8 pl-7 py-1 rounded-xl border text-[11px] font-bold focus:outline-none text-right shadow-2xs transition-all ${
                    inTitleBar
                      ? 'border-teal-500/60 bg-[#092826] hover:bg-[#07201f] focus:bg-[#07201f] text-white placeholder:text-teal-200/70 focus:border-teal-300'
                      : 'border-slate-300/80 dark:border-slate-700/80 bg-slate-50/90 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-900 text-slate-900 dark:text-slate-100 focus:border-teal-500'
                  }`}
                />
                {localSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      if (searchDebounceTimerRef.current) {
                        clearTimeout(searchDebounceTimerRef.current);
                      }
                      isSearchComposingRef.current = false;
                      lastPropagatedSearchRef.current = '';
                      setLocalSearch('');
                      if (searchInputRef.current) {
                        searchInputRef.current.value = '';
                        searchInputRef.current.focus();
                      }
                      onSearchChange('');
                    }}
                    className={`absolute left-2 top-1/2 -translate-y-1/2 p-0.5 cursor-pointer flex items-center justify-center ${
                      inTitleBar ? 'text-teal-200 hover:text-white' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                    }`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div
              className={`flex items-center gap-2 min-w-0 transition-all duration-200 ${
                inTitleBar
                  ? isSidebarOpen
                    ? 'rtl:sm:mr-52 rtl:md:mr-64 ltr:sm:ml-52 ltr:md:ml-64'
                    : 'rtl:sm:mr-14 ltr:sm:ml-14'
                  : ''
              }`}
              style={inTitleBar ? ({ WebkitAppRegion: 'no-drag' } as React.CSSProperties) : undefined}
            >
              <span
                className={`px-3 py-1 rounded-xl border text-[11px] font-black ${
                  inTitleBar
                    ? 'bg-[#092826] text-teal-100 border-teal-500/60'
                    : 'bg-teal-50 dark:bg-teal-950/70 text-[#134e4a] dark:text-teal-200 border-teal-200 dark:border-teal-800'
                }`}
              >
                {activeSectionBadge}
              </span>
            </div>
          )}

          {/* Drag Spacer in Title Bar */}
          {inTitleBar && (
            <div
              className="hidden xl:block flex-1 h-7 min-w-[16px]"
              style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
            />
          )}

          {/* Left side (Opposite Window Close Buttons): Sync + Conflicts + Notifications + Logout */}
          <div
            className="flex items-center gap-1.5 shrink-0 mr-auto"
            style={inTitleBar ? ({ WebkitAppRegion: 'no-drag' } as React.CSSProperties) : undefined}
          >
            {/* Network / Sync Status Pill */}
            <div
              className="select-none inline-flex items-center cursor-pointer shrink-0"
              onClick={() => {
                if (onOpenBackgroundSync) {
                  onOpenBackgroundSync();
                } else if (onManualSync) {
                  onManualSync();
                }
              }}
              title={isAr ? 'المزامنة بالخلفية وحالة الاتصال - اضغط للإعدادات والفحص' : 'Background Sync & Connection - Click for settings & test'}
            >
              {pendingCount > 0 ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-1 rounded-xl bg-amber-500 hover:bg-amber-600 text-white animate-pulse shadow-xs transition-all whitespace-nowrap">
                  <RefreshCw className={`w-3 h-3 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isAr ? `معلق (${pendingCount})` : `${pendingCount} P.`}</span>
                </span>
              ) : syncError ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-1 rounded-xl bg-rose-600/90 text-white border border-rose-400/60 shadow-2xs hover:bg-rose-500 transition-all whitespace-nowrap">
                  <WifiOff className="w-3 h-3" />
                  <span>{isAr ? 'محلي' : 'Offline'}</span>
                </span>
              ) : isSyncing ? (
                <span className="inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-1 rounded-xl bg-sky-600/90 text-white animate-pulse border border-sky-400/60 shadow-2xs whitespace-nowrap">
                  <RefreshCw className="w-3 h-3 animate-spin" />
                  <span>{isAr ? 'مزامنة...' : 'Sync...'}</span>
                </span>
              ) : (
                <span
                  className={`inline-flex items-center gap-1 text-[10.5px] font-extrabold px-2 py-1 rounded-xl border shadow-2xs transition-all whitespace-nowrap ${
                    inTitleBar
                      ? 'bg-emerald-600/25 text-emerald-200 border-emerald-400/50 hover:bg-emerald-600/40'
                      : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800 hover:bg-emerald-200 dark:hover:bg-emerald-900'
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <Wifi className="w-3 h-3" />
                  <span>{isAr ? 'متصل' : 'Live'}</span>
                </span>
              )}
            </div>

            {/* Prominent Offline Payment Conflicts Alert Badge for Managers */}
            {pendingConflictsCount > 0 && onOpenOfflineConflictsModal && (
              <button
                type="button"
                onClick={onOpenOfflineConflictsModal}
                className="shrink-0 px-2 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[10.5px] font-black flex items-center gap-1 shadow-md animate-pulse transition-all cursor-pointer whitespace-nowrap"
                title={isAr ? 'يوجد دفعات معلقة تتطلب المراجعة والتصفية' : 'Pending payment conflicts require review'}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>{isAr ? `معلقة (${pendingConflictsCount})` : `Conflicts (${pendingConflictsCount})`}</span>
              </button>
            )}

            {/* Export Customers Excel Button (Opposite Notifications in Title Bar) */}
            {(activeTab === 'customers' || activeTab === 'home') &&
              canExportCustomersExcel &&
              onExportCustomersExcel && (
                <button
                  type="button"
                  onClick={onExportCustomersExcel}
                  disabled={isExportingCustomersExcel}
                  className={`shrink-0 px-2.5 py-1 rounded-xl border text-[11px] font-black flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                    inTitleBar
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400/70'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500'
                  }`}
                  title={
                    selectedCustomersCount > 0
                      ? isAr
                        ? 'سحب الزبائن المحددين كملف Excel'
                        : 'Export selected customers to Excel'
                      : isAr
                      ? 'سحب قائمة الزبائن كملف Excel'
                      : 'Export customers to Excel'
                  }
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isExportingCustomersExcel
                      ? isAr
                        ? 'جاري التصدير...'
                        : 'Exporting...'
                      : selectedCustomersCount > 0
                      ? isAr
                        ? `سحب اكسل (${selectedCustomersCount})`
                        : `Excel (${selectedCustomersCount})`
                      : isAr
                      ? 'سحب ملف اكسل'
                      : 'Export Excel'}
                  </span>
                </button>
              )}

            {/* Notifications Bell Icon & Dropdown */}
            <div className="relative shrink-0" ref={notifRef}>
              <button
                type="button"
                onClick={() => setIsNotificationsOpen((prev) => !prev)}
                className={`relative px-2.5 py-1 rounded-xl border transition-all cursor-pointer flex items-center gap-1 text-[11px] font-black shadow-2xs ${
                  inTitleBar
                    ? unreadCount > 0
                      ? 'border-rose-400 bg-rose-600 text-white'
                      : 'border-teal-500/60 bg-[#092826] hover:bg-[#07201f] text-teal-50'
                    : unreadCount > 0
                      ? 'border-rose-400 dark:border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-100 hover:bg-slate-200 dark:bg-slate-700/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
                title={isAr ? 'الإشعارات والتنبيهات' : 'Notifications & Alerts'}
              >
                <Bell className={`w-3.5 h-3.5 ${unreadCount > 0 ? 'animate-bounce' : ''}`} />
                <span className="hidden sm:inline">{isAr ? 'الإشعارات' : 'Alerts'}</span>
                {unreadCount > 0 && (
                  <span className="min-w-[16px] h-[16px] px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-black flex items-center justify-center shadow-xs">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

                {/* Notifications Dropdown Modal / Popover */}
                {isNotificationsOpen && (
                  <div className="fixed sm:absolute inset-x-2 top-12 sm:inset-x-auto sm:top-full sm:mt-2 ltr:sm:right-0 rtl:sm:left-0 sm:w-80 md:w-96 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 z-[80] overflow-hidden flex flex-col max-h-[80vh] sm:max-h-[480px]">
                    {/* Dropdown Header */}
                    <div className="p-3 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="p-1.5 rounded-xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300">
                          <Bell className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-xs font-black text-slate-900 dark:text-slate-100">
                            {isAr ? 'الإشعارات والتنبيهات' : 'Notifications & Alerts'}
                          </h3>
                          <p className="text-[10px] text-slate-500">
                            {unreadCount > 0
                              ? isAr
                                ? `${unreadCount} إشعار جديد غير مقروء`
                                : `${unreadCount} unread alerts`
                              : isAr
                                ? 'جميع الإشعارات مقروءة'
                                : 'All notifications read'}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              const allIds = notifications.map((n) => n.id);
                              saveReadNotifs([...new Set([...readNotifIds, ...allIds])]);
                            }}
                            className="px-2 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 dark:bg-teal-950/80 dark:hover:bg-teal-900 text-teal-700 dark:text-teal-300 text-[10px] font-extrabold flex items-center gap-1 transition-all cursor-pointer"
                            title={isAr ? 'تحديد الكل كمقروء' : 'Mark all as read'}
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>{isAr ? 'قراءة الكل' : 'Mark all read'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setIsNotificationsOpen(false)}
                          className="p-1 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* External Notification Status Bar (تنبيهات شاشة الجهاز وقفل الشاشة) */}
                    <div className="bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80">
                      <div className="px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${isExternalNotifGranted ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                          <span className="font-bold truncate text-slate-700 dark:text-slate-300">
                            {isExternalNotifGranted
                              ? (isAr ? 'الإشعارات الخارجية (الجهاز): نشطة' : 'Device alerts: Active')
                              : (isAr ? 'الإشعارات الخارجية: غير مفعلة' : 'Device alerts: Inactive')}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isExternalNotifGranted ? (
                            <button
                              type="button"
                              onClick={handleTestExternalNotification}
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[10px] inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer"
                              title={isAr ? 'إرسال إشعار تجريبي للجهاز للتأكد من عمله' : 'Send test notification to device'}
                            >
                              <BellRing className="w-3 h-3" />
                              <span>{isAr ? 'تجربة إشعار' : 'Test'}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={handleEnableExternalNotifications}
                              className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-black text-[10px] inline-flex items-center gap-1 shadow-2xs transition-all cursor-pointer animate-pulse"
                              title={isAr ? 'تفعيل ظهور الإشعارات على شاشة الجهاز' : 'Enable device notifications'}
                            >
                              <Bell className="w-3 h-3" />
                              <span>{isAr ? 'تفعيل الآن' : 'Enable'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                      {notifFeedback && (
                        <div className={`px-3 pb-2 text-[10px] font-bold ${notifFeedback.type === 'success' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                          {notifFeedback.text}
                        </div>
                      )}
                    </div>

                    {/* Notifications List */}
                    <div className="overflow-y-auto divide-y divide-slate-100 dark:divide-slate-700/60 p-2 space-y-1">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-slate-400 text-xs font-bold space-y-2">
                          <Bell className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                          <p>{isAr ? 'لا توجد إشعارات جديدة' : 'No new notifications'}</p>
                        </div>
                      ) : (
                        notifications.map((notif) => {
                          const isUnread = !readNotifIds.includes(notif.id);
                          const dateFormatted = notif.dateObj.toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          });

                          return (
                            <div
                              key={notif.id}
                              onClick={() => {
                                if (isUnread) {
                                  saveReadNotifs([...readNotifIds, notif.id]);
                                }
                                if (notif.type === 'conflict_pending' && onOpenOfflineConflictsModal) {
                                  onOpenOfflineConflictsModal();
                                  setIsNotificationsOpen(false);
                                } else if ((notif.type === 'excess_payment' || notif.type === 'payment') && onOpenPaymentsHistoryWithFilter && (notif.contractId || notif.customerName)) {
                                  onOpenPaymentsHistoryWithFilter(notif.contractId || notif.customerName!);
                                  setIsNotificationsOpen(false);
                                } else if (notif.type === 'appointment_due' && onOpenAppointmentsBox) {
                                  onOpenAppointmentsBox();
                                  setIsNotificationsOpen(false);
                                }
                              }}
                              className={`p-2.5 rounded-xl transition-all cursor-pointer flex items-start gap-2.5 ${
                                isUnread
                                  ? 'bg-teal-500/10 dark:bg-teal-950/50 border border-teal-300/60 dark:border-teal-800/80 font-bold'
                                  : 'bg-slate-50 dark:bg-slate-900/40 hover:bg-slate-100 dark:hover:bg-slate-800/60 opacity-80'
                              }`}
                            >
                              {/* Icon badge */}
                              <div
                                className={`p-2 rounded-xl flex-shrink-0 mt-0.5 ${
                                  notif.type === 'sale'
                                    ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                    : notif.type === 'payment'
                                    ? 'bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300'
                                    : notif.type === 'rep_debt'
                                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                                    : notif.type === 'appointment_due'
                                    ? 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300'
                                    : notif.type === 'conflict_pending' || notif.type === 'excess_payment'
                                    ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300'
                                    : notif.type === 'conflict_resolved_rep' || notif.type === 'conflict_resolved_team'
                                    ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300'
                                    : 'bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300'
                                }`}
                              >
                                {notif.type === 'sale' && <Receipt className="w-4 h-4" />}
                                {notif.type === 'payment' && <CheckCircle2 className="w-4 h-4" />}
                                {notif.type === 'rep_debt' && <AlertCircle className="w-4 h-4" />}
                                {notif.type === 'appointment_due' && <CalendarClock className="w-4 h-4 text-amber-600" />}
                                {notif.type === 'rep_repay' && <CheckCircle2 className="w-4 h-4" />}
                                {(notif.type === 'conflict_pending' || notif.type === 'excess_payment') && <ShieldAlert className="w-4 h-4" />}
                                {(notif.type === 'conflict_resolved_rep' || notif.type === 'conflict_resolved_team') && (
                                  <CheckCircle2 className="w-4 h-4" />
                                )}
                              </div>

                              {/* Text content */}
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-center justify-between gap-1">
                                  <span className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                                    {notif.title}
                                  </span>
                                  {isUnread && (
                                    <span className="w-2 h-2 rounded-full bg-teal-500 flex-shrink-0" />
                                  )}
                                </div>
                                <p className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold leading-relaxed break-words">
                                  {notif.message}
                                </p>
                                {/* excess or conflict buttons */}
                                {notif.type === 'conflict_pending' && (
                                  <div className="pt-1.5 flex items-center gap-1.5 flex-wrap">
                                    {onOpenOfflineConflictsModal && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (isUnread) {
                                            saveReadNotifs([...readNotifIds, notif.id]);
                                          }
                                          onOpenOfflineConflictsModal();
                                          setIsNotificationsOpen(false);
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-xs transition-all cursor-pointer"
                                      >
                                        <ShieldAlert className="w-3.5 h-3.5" />
                                        <span>{isAr ? 'تعديل وتصفية' : 'Edit & Settle'}</span>
                                      </button>
                                    )}
                                    {onRejectConflict && notif.conflictId && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const targetConflict = paymentConflicts.find((c) => c.id === notif.conflictId);
                                          if (targetConflict) {
                                            if (isUnread) {
                                              saveReadNotifs([...readNotifIds, notif.id]);
                                            }
                                            onRejectConflict(targetConflict);
                                          }
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-xs transition-all cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>{isAr ? 'حذف' : 'Delete'}</span>
                                      </button>
                                    )}
                                  </div>
                                )}
                                {notif.type === 'excess_payment' && (
                                  <div className="pt-1.5 flex items-center gap-1.5 flex-wrap">
                                    {isSupervisorOrAdmin ? (
                                      <>
                                        {onSettleExcessPayment && (notif.contractId || notif.customerName) && (
                                          <button
                                            type="button"
                                            onClick={async (e) => {
                                              e.stopPropagation();
                                              if (isUnread) {
                                                saveReadNotifs([...readNotifIds, notif.id]);
                                              }
                                              setIsNotificationsOpen(false);
                                              await onSettleExcessPayment(notif.contractId || '', notif.customerName);
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black inline-flex items-center gap-1 shadow-xs transition-all cursor-pointer"
                                            title={isAr ? 'تسوية الفائض وتصفير الحساب فوراً' : 'Settle excess and zero balance immediately'}
                                          >
                                            <Zap className="w-3.5 h-3.5 fill-current" />
                                            <span>{isAr ? 'تسوية وتصفير الحساب' : 'Settle Payment'}</span>
                                          </button>
                                        )}
                                      </>
                                    ) : (
                                      <div className="text-[10px] text-amber-700 dark:text-amber-300 font-bold bg-amber-50 dark:bg-amber-950/40 px-2 py-1 rounded-lg border border-amber-200 dark:border-amber-900/60 flex items-center gap-1">
                                        <Lock className="w-3 h-3 text-amber-600 shrink-0" />
                                        <span>{isAr ? 'للاطلاع فقط - صلاحية التسوية للمدير حصراً' : 'Read-only - Settlement reserved for Manager'}</span>
                                      </div>
                                    )}
                                  </div>
                                )}
                                <div className="flex items-center justify-between text-[10px] text-slate-400 font-extrabold pt-0.5">
                                  <span>{dateFormatted}</span>
                                  {notif.repName && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                                      {notif.repName}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Dropdown Footer */}
                    {notifications.length > 0 && (
                      <div className="p-2 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center text-[10px]">
                        <button
                          type="button"
                          onClick={() => {
                            const allIds = notifications.map((n) => n.id);
                            saveReadNotifs([...new Set([...readNotifIds, ...allIds])]);
                          }}
                          className="text-teal-700 dark:text-teal-400 font-extrabold hover:underline cursor-pointer"
                        >
                          {isAr ? 'تحديد كل الإشعارات كمقروءة' : 'Mark all read'}
                        </button>
                        <button
                          type="button"
                          onClick={() => saveReadNotifs([])}
                          className="text-slate-500 dark:text-slate-400 font-bold hover:text-slate-700 cursor-pointer"
                        >
                          {isAr ? 'إعادة ضبط' : 'Reset read state'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Switch Account / Logout Button */}
              <button
                type="button"
                onClick={onLogoutRep}
                className={`px-2.5 py-1 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer shadow-2xs shrink-0 ${
                  inTitleBar
                    ? 'bg-rose-600/90 hover:bg-rose-500 text-white border-rose-400/70'
                    : 'bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                }`}
                title={isAr ? 'خروج / تبديل الحساب' : 'Logout / Switch Account'}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isAr ? 'خروج' : 'Logout'}</span>
              </button>
          </div>
        </div>
      </div>

      {/* Dedicated Quick Edit Modal for Excess Payment directly from Notification */}
      {quickExcessEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 backdrop-blur-xs p-3 dir-rtl animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden">
            {/* Header */}
            <div className="p-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-white/20 backdrop-blur-xs">
                  <Edit2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm">
                    {isAr ? 'تعديل الدفعة الزائدة وتصفية الحساب' : 'Edit Excess Payment & Settle'}
                  </h3>
                  <p className="text-[11px] text-amber-100 font-medium">
                    {isAr ? 'إجراء فوري وتعديل مباشر من قائمة الإشعارات' : 'Direct action from notification'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickExcessEdit(null)}
                className="p-1.5 rounded-xl hover:bg-white/20 transition-colors text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-4">
              {/* Customer & Rep Details */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between flex-wrap gap-1">
                  <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
                    {isAr ? 'اسم الزبون:' : 'Customer:'}
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-slate-100">
                    {quickExcessEdit.contract.customerName}
                  </div>
                </div>
                {quickExcessEdit.payment.repName && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500 dark:text-slate-400">{isAr ? 'المندوب المسجل:' : 'Recorded by:'}</span>
                    <span className="font-black text-slate-700 dark:text-slate-300">{quickExcessEdit.payment.repName}</span>
                  </div>
                )}
                {quickExcessEdit.payment.paymentDate && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500 dark:text-slate-400">{isAr ? 'تاريخ الدفعة:' : 'Payment Date:'}</span>
                    <span className="font-bold text-slate-700 dark:text-slate-300">{quickExcessEdit.payment.paymentDate}</span>
                  </div>
                )}
              </div>

              {/* Balance Breakdown Cards */}
              <div className="grid grid-cols-2 gap-2">
                <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-700/60 border border-slate-200 dark:border-slate-600 text-center">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">{isAr ? 'الدفعة المسجلة الحالية' : 'Current Payment'}</div>
                  <div className="text-sm font-black text-slate-800 dark:text-slate-200">
                    {Number(quickExcessEdit.payment.amountPaid || 0).toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-center">
                  <div className="text-[10px] font-bold text-rose-600 dark:text-rose-400">{isAr ? 'الفائض الزائد المطلوب حذفه' : 'Excess to Deduct'}</div>
                  <div className="text-sm font-black text-rose-600 dark:text-rose-400">
                    +{Number(quickExcessEdit.excessAmount || 0).toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                  </div>
                </div>
              </div>

              {/* Fast 1-Click Settlement Button */}
              {onSettleExcessPayment && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-300 dark:border-emerald-800/80 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-800 dark:text-emerald-200">
                    <span>{isAr ? 'المبلغ المطلوب لتصفير الحساب تماماً:' : 'Exact needed to reach 0 balance:'}</span>
                    <span className="text-sm font-black text-emerald-700 dark:text-emerald-300">
                      {Number(quickExcessEdit.neededToZero || 0).toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={isSavingExcessEdit}
                    onClick={async () => {
                      setIsSavingExcessEdit(true);
                      try {
                        await onSettleExcessPayment(quickExcessEdit.contract.id, quickExcessEdit.contract.customerName);
                        setQuickExcessEdit(null);
                      } finally {
                        setIsSavingExcessEdit(false);
                      }
                    }}
                    className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white text-xs font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <Zap className="w-4 h-4 fill-current" />
                    <span>
                      {isAr
                        ? `تسوية وتصفير الحساب (حذف الفائض ${Number(quickExcessEdit.excessAmount).toLocaleString('en-US')} د.ع وإرجاعه بحوزة المندوب "${quickExcessEdit.payment.repName || quickExcessEdit.contract.repName || 'المندوب'}")`
                        : `Settle & Zero Balance (Deduct ${quickExcessEdit.excessAmount} IQD to rep "${quickExcessEdit.payment.repName || quickExcessEdit.contract.repName || 'Rep'}")`}
                    </span>
                  </button>
                </div>
              )}

              {/* Manual Edit Form */}
              <div className="space-y-3 pt-1 border-t border-slate-200 dark:border-slate-700">
                <div className="text-xs font-black text-slate-700 dark:text-slate-300">
                  {isAr ? 'أو تعديل قيمة الدفعة يدوياً:' : 'Or manually edit payment:'}
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'المبلغ الجديد (د.ع):' : 'New Amount (IQD):'}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={quickExcessEdit.newAmount}
                      onChange={(e) =>
                        setQuickExcessEdit((prev) => (prev ? { ...prev, newAmount: e.target.value } : null))
                      }
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-slate-100"
                      placeholder="المبلغ"
                    />
                    {quickExcessEdit.neededToZero > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setQuickExcessEdit((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  newAmount: String(prev.neededToZero),
                                  note: `تسوية فائض (تم تسديد ${prev.neededToZero.toLocaleString('en-US')} د.ع وفائض ${prev.excessAmount.toLocaleString('en-US')} د.ع راجع للزبون)`,
                                }
                              : null
                          )
                        }
                        className="px-2.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-black shrink-0 cursor-pointer"
                        title={isAr ? 'تعبئة المبلغ المطلوب لتصفير الحساب' : 'Fill exact amount'}
                      >
                        {isAr ? `تطبيق (${Number(quickExcessEdit.neededToZero).toLocaleString('en-US')})` : 'Set Exact'}
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    {isAr ? 'الملاحظة:' : 'Note:'}
                  </label>
                  <input
                    type="text"
                    value={quickExcessEdit.note}
                    onChange={(e) =>
                      setQuickExcessEdit((prev) => (prev ? { ...prev, note: e.target.value } : null))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-slate-100"
                    placeholder="ملاحظة عن التسوية أو التعديل"
                  />
                </div>

                {/* Form Actions */}
                <div className="flex items-center justify-between gap-2 pt-2">
                  {onDeletePayment && (
                    <button
                      type="button"
                      disabled={isSavingExcessEdit}
                      onClick={async () => {
                        if (
                          window.confirm(
                            isAr
                              ? `هل أنت متأكد من حذف هذه الدفعة نهائياً للزبون "${quickExcessEdit.contract.customerName}"؟`
                              : `Are you sure you want to delete this payment for "${quickExcessEdit.contract.customerName}"?`
                          )
                        ) {
                          setIsSavingExcessEdit(true);
                          try {
                            await onDeletePayment(quickExcessEdit.payment);
                            setQuickExcessEdit(null);
                          } finally {
                            setIsSavingExcessEdit(false);
                          }
                        }
                      }}
                      className="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? 'حذف الدفعة' : 'Delete'}</span>
                    </button>
                  )}

                  <div className="flex items-center gap-2 ltr:ml-auto rtl:mr-auto">
                    <button
                      type="button"
                      disabled={isSavingExcessEdit}
                      onClick={() => setQuickExcessEdit(null)}
                      className="px-3 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-black cursor-pointer"
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    {onUpdatePayment && (
                      <button
                        type="button"
                        disabled={isSavingExcessEdit || !Number(quickExcessEdit.newAmount)}
                        onClick={async () => {
                          const amt = Number(quickExcessEdit.newAmount);
                          if (amt > 0) {
                            setIsSavingExcessEdit(true);
                            try {
                              await onUpdatePayment(quickExcessEdit.payment, amt, quickExcessEdit.note);
                              setQuickExcessEdit(null);
                            } finally {
                              setIsSavingExcessEdit(false);
                            }
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black shadow-md cursor-pointer"
                      >
                        {isAr ? 'حفظ التعديل' : 'Save Changes'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};


