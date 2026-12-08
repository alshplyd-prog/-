import React, { useState, useEffect, useMemo, useRef, useCallback, useDeferredValue } from 'react';
import {
  Plus,
  Users,
  Boxes,
  History,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  Receipt,
  Download,
  Upload,
  PackagePlus,
  Wallet,
  Building2,
  HandCoins,
  ListFilter,
  ShoppingCart,
  Printer,
  ShieldCheck,
  Bluetooth,
  Edit3,
  Settings,
  Navigation,
  TrendingUp,
  Database
} from 'lucide-react';
import {
  InstallmentContract,
  PaymentRecord,
  InventoryItem,
  FilterStatus,
  Language,
  ActiveTab,
  SalesRepresentative,
  CashFund,
  CustomerList,
  FundTransaction,
  Employee,
  EmployeeTransaction,
  PaymentConflictRecord,
  AppointmentRecord
} from './types';
import { getLocalDateString, playNotificationSound, showBrowserNotification, isAppointmentDueForNotification, resolveEffectiveListId, canRepAccessList } from './lib/dateUtils';
import { initCapacitorPush, registerWebPushSubscription, requestExternalNotificationPermission, isExternalNotificationEnabled } from './lib/capacitorPush';
import { INITIAL_CONTRACTS, DEFAULT_REPS, INITIAL_FUNDS, INITIAL_CUSTOMER_LISTS, INITIAL_EMPLOYEES } from './data/initialContracts';
import { HeaderAndStats } from './components/HeaderAndStats';
import { ContractDetailsModal } from './components/ContractDetailsModal';
import { ContractFormModal } from './components/ContractFormModal';
import { InventoryView } from './components/InventoryView';
import { InventoryModal } from './components/InventoryModal';
import { DatabaseSchemaModal } from './components/DatabaseSchemaModal';
import { PaymentsHistoryModal } from './components/PaymentsHistoryModal';
import { RepsManagementModal } from './components/RepsManagementModal';
import { FundsView } from './components/FundsView';
import { OfflinePaymentConflictsModal } from './components/OfflinePaymentConflictsModal';
import { EmployeesView } from './components/EmployeesView';
import { LoginView } from './components/LoginView';
import { SplashScreen } from './components/SplashScreen';
import { EmptyState } from './components/EmptyState';
import { AddPaymentModal } from './components/AddPaymentModal';
import { ReceiptModal, ReceiptData } from './components/ReceiptModal';
import { RepsPaymentsSummaryBox } from './components/RepsPaymentsSummaryBox';
import { openReceiptPdfWindow } from './lib/receiptPdf';
import { ReceiptPrintTemplate } from './components/ReceiptPrintTemplate';
import { CustomerStatementModal } from './components/CustomerStatementModal';
import { SalesBox } from './components/SalesBox';
import { SalesBoxModal } from './components/SalesBoxModal';
import { AddAppointmentModal } from './components/AddAppointmentModal';
import { AppointmentsBoxModal } from './components/AppointmentsBoxModal';
import { CustomerMapsModal } from './components/CustomerMapsModal';
import { precacheMapTilesForLocations } from './lib/offlineTileLayer';
import { CalendarClock, MapPinned, Trash2, ArrowRightLeft, X, MoreVertical } from 'lucide-react';
import { PrinterSettingsModal } from './components/PrinterSettingsModal';
import { BackgroundSyncModal } from './components/BackgroundSyncModal';
import { ServerQueriesModal } from './components/ServerQueriesModal';
import { DesktopSidebar } from './components/DesktopSidebar';
import { WindowsDesktopFrame } from './components/WindowsDesktopFrame';
import { ImportExcelModal } from './components/ImportExcelModal';
import type { ParsedImportRow } from './lib/excelImportHelper';
import { exportToExcelFile } from './lib/excelExportHelper';
import { executeBackAction, hasActiveBackHandlers } from './lib/backButtonManager';
import { silentAutoPrintReceipt, directPrintReceipt, openThermalPrintWindow, printOrQueueInvoice, processPrintQueue, getSavedPrinterConfig, ThermalReceiptData, Platform } from './lib/bluetoothPrinter';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { initBackgroundSync, registerBackgroundSyncWorker, sendBeaconOnExit, runBackgroundExitSync, enableForegroundService, syncToNativeAndroid, requestAllBackgroundAndSyncPermissions } from './lib/offlineQueue';
import { fetchWithFallback } from './lib/apiConfig';
import { startRepLiveLocationBroadcast, markRepOffline } from './lib/repLocationTracker';
import { captureDeviceLocation, calculateDistanceMeters } from './lib/geolocationHelper';
import { calculateCustomerSearchScore } from './lib/searchUtils';
import {
  subscribeToContracts,
  subscribeToCustomers,
  subscribeToInventory,
  subscribeToPayments,
  subscribeToReps,
  subscribeToFunds,
  subscribeToCustomerLists,
  subscribeToFundTransactions,
  subscribeToEmployees,
  subscribeToEmployeeTransactions,
  addContractToFirestore,
  recordPaymentInFirestore,
  updatePaymentInFirestore,
  updateMultiplePaymentsDateInFirestore,
  deletePaymentFromFirestore,
  deleteMultiplePaymentsFromFirestore,
  updateContractInFirestore,
  deleteContractFromFirestore,
  addInventoryItemToFirestore,
  updateInventoryItemInFirestore,
  deleteInventoryItemFromFirestore,
  addRepToFirestore,
  updateRepInFirestore,
  deleteRepFromFirestore,
  addFundToFirestore,
  updateFundInFirestore,
  deleteFundFromFirestore,
  addCustomerListToFirestore,
  updateCustomerListInFirestore,
  deleteCustomerListFromFirestore,
  addDepositOrWithdrawalToFund,
  transferBetweenFunds,
  deleteFundTransactionFromFirestore,
  updateFundTransactionInFirestore,
  addEmployeeToFirestore,
  updateEmployeeInFirestore,
  deleteEmployeeFromFirestore,
  processEmployeeDebtTransaction,
  deleteEmployeeDebtTransaction,
  updateEmployeeDebtTransaction,
  replaceAllDataInFirestore,
  syncAndOverwriteActiveDatabase,
  cleanupLegacyCollectionsFromFirestore,
  logoutUserAuth,
  auth,
  onAuthStateChanged,
  signInAnonymously,
  signOut,
  addPaymentToFirestore,
  subscribeToPaymentConflicts,
  recordPaymentConflictInFirestore,
  resolvePaymentConflictInFirestore,
  rejectPaymentConflictInFirestore,
  PAYMENT_CONFLICTS_COLLECTION,
  syncAllEmployeesDebtBalances,
  silentBackgroundSync,
  forceRefreshAllDataFromPostgres,
  updateCustomerLocation,
  reconcileAllLocalWithDatabase,
  verifyAndReconcileWithServer,
  deleteAllCustomersAndPayments,
  deleteAllEmployees,
  loadSnapshotFromIndexedDbIfAvailable,
  checkNativeBackgroundPulledSnapshot,
  saveCurrentRepToIndexedDb,
  generateUniqueId,
  reorderFundsInDatabase,
  reorderCustomerListsInDatabase,
  compareEntitiesByOrder,
  setLocalCache,
  fetchAppointmentsFromPostgres,
  saveAppointmentToPostgres,
  deleteAppointmentFromPostgres,
  updateAppointmentInPostgres,
  subscribeToAppointments,
  getLocalCache,
  updateLocalCacheItem,
  run5DayPruneAndPollingInspection,
  importExcelContractsAndPayments
} from './lib/postgresClient';

import { universalApiFetch } from './lib/apiConfig';
import { subscribeToQueueChange, getPendingQueue, getPendingQueueSync, flushPendingQueue, scheduleIdleVerification, isUserActivelyTypingOrInputFocused } from './lib/offlineQueue';
import { hasDuplicateName, deduplicateEntitiesByName, normalizeEntityName } from './lib/nameHelpers';
import { assignListOrderedRecordNumbers } from './lib/recordNumbers';
import { normalizePin } from './lib/pinUtils';

const LANG_STORAGE_KEY = 'sami_installments_lang';
const REP_STORAGE_KEY = 'sami_installments_rep';

export default function App() {
  const [contracts, setContracts] = useState<InstallmentContract[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [reps, setReps] = useState<SalesRepresentative[]>([]);
  const [funds, setFunds] = useState<CashFund[]>([]);
  const [customerLists, setCustomerLists] = useState<CustomerList[]>([]);
  const [fundTransactions, setFundTransactions] = useState<FundTransaction[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [employeeTransactions, setEmployeeTransactions] = useState<EmployeeTransaction[]>([]);
  const [paymentConflicts, setPaymentConflicts] = useState<PaymentConflictRecord[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>(() => {
    try {
      return localStorage.getItem('alkarrar_selected_list_id') || 'all';
    } catch (e) {
      return 'all';
    }
  });

  const handleSelectListId = useCallback((id: string) => {
    setSelectedListId(id);
    try {
      localStorage.setItem('alkarrar_selected_list_id', id);
    } catch (e) {}
  }, []);

  const [isSyncing, setIsSyncing] = useState<boolean>(true);
  const [syncError, setSyncError] = useState<boolean>(false);
  const [pendingCount, setPendingCount] = useState<number>(0);

  // Representative session state
  const [currentRep, setCurrentRep] = useState<SalesRepresentative | null>(() => {
    try {
      const saved = localStorage.getItem(REP_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.name) {
          if (parsed.name.includes('ضياء') || parsed.id === 'rep-1') {
            return {
              ...parsed,
              role: 'admin',
              canEdit: true,
              canDelete: true,
              canMoveCustomer: true,
              canSell: true,
              allowedListIds: ['all'],
            };
          }
          return parsed;
        }
      }
    } catch (e) {
      // ignore
    }
    return null;
  });

  // Purely local PIN screen state (No blocking auth calls, persistent across restarts)
  // Ensures that on first install or when logged out, user is ALWAYS prompted for an entry passcode
  const [isPinUnlocked, setIsPinUnlocked] = useState<boolean>(() => {
    try {
      const savedRep = localStorage.getItem(REP_STORAGE_KEY);
      const persistentState = localStorage.getItem('sami_app_pin_unlocked');
      // On first install, neither savedRep nor pin unlocked flag exists -> must request PIN
      if (!savedRep || persistentState !== 'true') {
        return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  });

  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return false; // Enter directly into the requested main dashboard view
    } catch (e) {
      return false;
    }
  });

  const loginTimestampRef = useRef<number>(Date.now());

  const currentRepRef = useRef<SalesRepresentative | null>(currentRep);
  useEffect(() => {
    currentRepRef.current = currentRep;
    try {
      const bridge =
        (window as any).AndroidInterface ||
        (window as any).AndroidPrinter ||
        (window as any).Android ||
        (window as any).AndroidBridge;
      if (bridge && typeof bridge.syncCurrentRepToNative === 'function') {
        bridge.syncCurrentRepToNative(currentRep ? JSON.stringify(currentRep) : '');
      }
    } catch (e) {}
  }, [currentRep]);

  const contractsRef = useRef<InstallmentContract[]>(contracts);
  useEffect(() => {
    contractsRef.current = contracts;
  }, [contracts]);

  const customerListsRef = useRef<CustomerList[]>(customerLists);
  useEffect(() => {
    customerListsRef.current = customerLists;
  }, [customerLists]);

  const employeesRef = useRef<Employee[]>(employees);
  useEffect(() => {
    employeesRef.current = employees;
  }, [employees]);

  const isFirstContractsLoadRef = useRef(true);
  const knownContractIdsRef = useRef<Set<string>>(new Set());

  const isFirstPaymentsLoadRef = useRef(true);
  const knownPaymentIdsRef = useRef<Set<string>>(new Set());

  const isFirstEmpTxsLoadRef = useRef(true);
  const knownEmpTxIdsRef = useRef<Set<string>>(new Set());

  const isFirstApptsLoadRef = useRef(true);
  const knownApptIdsRef = useRef<Set<string>>(new Set());
  const [activeTab, setActiveTab] = useState<ActiveTab>('customers');
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('alkarrar_desktop_sidebar_open');
      return saved !== 'false';
    } catch {
      return true;
    }
  });
  const handleToggleDesktopSidebar = useCallback(() => {
    setIsDesktopSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('alkarrar_desktop_sidebar_open', String(next));
      } catch {
        // ignore
      }
      return next;
    });
  }, []);
  const [isExportingCustomersExcel, setIsExportingCustomersExcel] = useState(false);
  const workspaceContainerRef = useRef<HTMLDivElement>(null);
  const customersTableScrollRef = useRef<HTMLDivElement>(null);
  const customersTableRef = useRef<HTMLTableElement>(null);
  const customersTotalsScrollRef = useRef<HTMLDivElement>(null);
  const [customersTotalsWidth, setCustomersTotalsWidth] = useState<number | null>(null);
  const [openRowActionsMenu, setOpenRowActionsMenu] = useState<{
    contract: InstallmentContract;
    top: number | null;
    bottom: number | null;
    left: number;
  } | null>(null);
  const [selectedContractIds, setSelectedContractIds] = useState<string[]>([]);
  const [isBulkMoveModalOpen, setIsBulkMoveModalOpen] = useState(false);
  const [isBulkDeleteConfirmOpen, setIsBulkDeleteConfirmOpen] = useState(false);
  const [isProcessingBulkContracts, setIsProcessingBulkContracts] = useState(false);
  const [singleMoveContract, setSingleMoveContract] = useState<InstallmentContract | null>(null);
  const tabHistoryRef = useRef<ActiveTab[]>([]);
  const navigateTab = useCallback((nextTab: ActiveTab) => {
    setActiveTab((prevTab) => {
      if (prevTab === nextTab) return prevTab;
      if (nextTab === 'customers' || nextTab === 'home') {
        tabHistoryRef.current = [];
      } else {
        const stack = tabHistoryRef.current;
        if (stack[stack.length - 1] !== prevTab) {
          stack.push(prevTab);
          if (stack.length > 10) stack.shift();
        }
      }
      return nextTab;
    });
  }, []);

  const [lang, setLang] = useState<Language>(() => {
    try {
      const savedLang = localStorage.getItem(LANG_STORAGE_KEY);
      if (savedLang === 'en' || savedLang === 'ar') return savedLang;
    } catch (e) {
      // ignore
    }
    return 'ar'; // Default to Arabic
  });

  const isAr = lang === 'ar';

  const isArRef = useRef<boolean>(isAr);
  useEffect(() => {
    isArRef.current = isAr;
  }, [isAr]);

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [activeFilter, setActiveFilter] = useState<FilterStatus>('all');

  // User's live/cached GPS location for nearest-customer ordering when entering Customers view
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(() => {
    try {
      const raw = localStorage.getItem('alkarrar_last_user_location');
      if (raw) {
        const parsed = JSON.parse(raw);
        const lat = Number(parsed?.lat);
        const lng = Number(parsed?.lng);
        if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) {
          return { lat, lng };
        }
      }
    } catch (e) {}
    return null;
  });
  const [isRefreshingUserLoc, setIsRefreshingUserLoc] = useState(false);
  const lastUserLocFetchAtRef = useRef<number>(0);

  const refreshUserLocationForSort = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastUserLocFetchAtRef.current < 30000) return;
    lastUserLocFetchAtRef.current = now;
    setIsRefreshingUserLoc(true);
    try {
      const res = await captureDeviceLocation();
      if (res.location) {
        const loc = { lat: res.location.latitude, lng: res.location.longitude };
        setUserLocation(loc);
        try {
          localStorage.setItem('alkarrar_last_user_location', JSON.stringify(loc));
        } catch (e) {}
      }
    } catch (e) {
      // Graceful fallback to cached location or natural order
    } finally {
      setIsRefreshingUserLoc(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'customers') {
      void refreshUserLocationForSort(false);
    }
  }, [activeTab, refreshUserLocationForSort]);

  useEffect(() => {
    if (!openRowActionsMenu) return;
    const handleClose = () => setOpenRowActionsMenu(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenRowActionsMenu(null);
    };
    window.addEventListener('mousedown', handleClose);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleClose);
      window.removeEventListener('keydown', handleKey);
    };
  }, [openRowActionsMenu]);

  const handleEditContractCard = useCallback((e: React.MouseEvent, c: InstallmentContract) => {
    e.stopPropagation();
    setEditingContract(c);
    setIsFormModalOpen(true);
  }, []);

  const handleAddAppointmentCard = useCallback((c: InstallmentContract) => {
    setSelectedContractForAppointment(c);
    setIsAddAppointmentModalOpen(true);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  // Modals state
  const [selectedContract, setSelectedContract] = useState<InstallmentContract | null>(null);
  const [addPaymentModalContract, setAddPaymentModalContract] = useState<InstallmentContract | null>(null);
  const [activeReceiptData, setActiveReceiptData] = useState<ReceiptData | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [autoTriggerReceiptPrint, setAutoTriggerReceiptPrint] = useState(false);
  const [editingContract, setEditingContract] = useState<InstallmentContract | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isImportExcelModalOpen, setIsImportExcelModalOpen] = useState(false);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [isDatabaseSchemaOpen, setIsDatabaseSchemaOpen] = useState(false);
  const [isPaymentsHistoryOpen, setIsPaymentsHistoryOpen] = useState(false);
  const [paymentsHistoryInitialSubTab, setPaymentsHistoryInitialSubTab] = useState<'customers' | 'reps'>('customers');
  const [isRepsModalOpen, setIsRepsModalOpen] = useState(false);
  const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);
  const [isSalesBoxModalOpen, setIsSalesBoxModalOpen] = useState(false);
  const [appointments, setAppointments] = useState<AppointmentRecord[]>(() => getLocalCache<AppointmentRecord>('appointments'));
  const [isAppointmentsBoxModalOpen, setIsAppointmentsBoxModalOpen] = useState(false);
  const [isCustomerMapsModalOpen, setIsCustomerMapsModalOpen] = useState(false);
  const [customerMapsInitialContract, setCustomerMapsInitialContract] = useState<InstallmentContract | null>(null);
  const [customerMapsAutoDrawRoute, setCustomerMapsAutoDrawRoute] = useState<boolean>(false);
  const [customerMapsInitialRepId, setCustomerMapsInitialRepId] = useState<string | null>(null);
  const [customerMapsShowOnlineReps, setCustomerMapsShowOnlineReps] = useState<boolean>(false);
  const [isAddAppointmentModalOpen, setIsAddAppointmentModalOpen] = useState(false);
  const [selectedContractForAppointment, setSelectedContractForAppointment] = useState<InstallmentContract | null>(null);
  const [isPrinterSettingsOpen, setIsPrinterSettingsOpen] = useState(false);
  const [isBackgroundSyncOpen, setIsBackgroundSyncOpen] = useState(false);
  const [isServerQueriesOpen, setIsServerQueriesOpen] = useState(false);
  const [isRepsPaymentsSummaryOpen, setIsRepsPaymentsSummaryOpen] = useState(false);
  const [isOfflineConflictsOpen, setIsOfflineConflictsOpen] = useState(false);
  const [showCustomerList, setShowCustomerList] = useState(true);
  const [customerPaymentsFilter, setCustomerPaymentsFilter] = useState<string | null>(null);

  // Toast notification
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Auto-dismiss toast notification after 2.5 seconds
  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => {
      setToastMessage(null);
    }, 2500);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const loadAppointments = useCallback(async () => {
    try {
      const data = await fetchAppointmentsFromPostgres();
      if (Array.isArray(data)) {
        setAppointments(data);
      }
    } catch (e) {
      console.warn('Failed to load appointments:', e);
      const local = getLocalCache<AppointmentRecord>('appointments');
      if (local && Array.isArray(local)) {
        setAppointments(local);
      }
    }
  }, []);

  useEffect(() => {
    loadAppointments();
  }, [loadAppointments]);

  const handleSaveAppointment = async (newAppt: any) => {
    try {
      const saved = await saveAppointmentToPostgres(newAppt);
      if (saved && saved.id) {
        knownApptIdsRef.current.add(saved.id);
      }
      // Immediately update local state so count and box reflect it without delay
      setAppointments((prev) => {
        const filtered = prev.filter((a) => a.id !== saved.id);
        return [...filtered, saved];
      });

      const apptListId = resolveEffectiveListId(saved || newAppt, contractsRef.current, customerListsRef.current);
      const apptListName = saved?.listName || newAppt?.listName;
      showBrowserNotification(
        isAr ? '📅 إشعار موعد جديد' : '📅 New Appointment Scheduled',
        isAr
          ? `"${saved.customerName || newAppt.customerName}" - بتاريخ ${saved.appointmentDate || newAppt.appointmentDate}${saved.appointmentTime ? ` الساعة ${saved.appointmentTime}` : ''}${saved.note ? ` (${saved.note})` : ''}`
          : `Appointment scheduled for "${saved.customerName || newAppt.customerName}" on ${saved.appointmentDate || newAppt.appointmentDate}`,
        {
          tag: `new_appt_${saved.id || Date.now()}`,
          requiredListId: apptListId,
          requiredListName: apptListName,
          enforceListAccess: true,
          customerLists: customerListsRef.current,
        }
      );

      setToastMessage(isAr ? 'تم حفظ الموعد بنجاح' : 'Appointment saved successfully');
      loadAppointments();
    } catch (e) {
      console.error('Error saving appointment:', e);
    }
  };

  const handleDeleteAppointment = async (id: string) => {
    try {
      await deleteAppointmentFromPostgres(id);
      setAppointments((prev) => prev.filter((a) => a.id !== id));
      setToastMessage(isAr ? 'تم حذف الموعد' : 'Appointment deleted');
      loadAppointments();
    } catch (e) {
      console.error('Error deleting appointment:', e);
    }
  };

  const handleUpdateAppointment = async (id: string, updates: any) => {
    try {
      await updateAppointmentInPostgres(id, updates);
      setAppointments((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...updates } : a))
      );
      loadAppointments();
    } catch (e) {
      console.error('Error updating appointment:', e);
    }
  };

  const knownConflictStatusRef = useRef<Set<string>>(new Set());
  const isFirstConflictsLoadRef = useRef<boolean>(true);
  const isSyncingRef = useRef<boolean>(isSyncing);
  const isOnlinePullInFlightRef = useRef<boolean>(false);
  useEffect(() => {
    isSyncingRef.current = isSyncing;
  }, [isSyncing]);

  // الاستماع للشبكة والمزامنة التلقائية
  useEffect(() => {
    let listenerPromise: Promise<any> | null = null;
    try {
      if (Network && typeof Network.addListener === 'function') {
        listenerPromise = Network.addListener('networkStatusChange', async (status) => {
          if (status.connected) {
            if (isUserActivelyTypingOrInputFocused()) return;
            console.log("عادت الشبكة، جاري المزامنة...");
            try {
              await checkNativeBackgroundPulledSnapshot(false).catch(() => false);
              await flushPendingQueue();
              if (!isUserActivelyTypingOrInputFocused()) {
                await silentBackgroundSync();
                const refreshed = await forceRefreshAllDataFromPostgres();
                if (refreshed) setSyncError(false);
              }
            } catch (e) {}
          }
        });
      }
    } catch (netErr) {
      console.warn('Network listener init warning:', netErr);
    }

    return () => {
      if (listenerPromise) {
        listenerPromise.then(h => {
          if (h && typeof h.remove === 'function') {
            h.remove();
          }
        }).catch(() => {});
      }
    };
  }, []);

  // Listen for online / offline connection status, background sync, and app-closing events
  useEffect(() => {
    registerBackgroundSyncWorker(silentBackgroundSync);
    initBackgroundSync(silentBackgroundSync);
    requestAllBackgroundAndSyncPermissions().catch(() => {});

    const unsubscribeQueue = subscribeToQueueChange((count) => {
      setPendingCount((prev) => (prev === count ? prev : count));
    });

    const handleOnline = async () => {
      if (isUserActivelyTypingOrInputFocused()) return;
      setSyncError(false);
      if (isOnlinePullInFlightRef.current) return;
      isOnlinePullInFlightRef.current = true;
      setIsSyncing(true);
      try {
        await checkNativeBackgroundPulledSnapshot(false).catch(() => false);
        await loadSnapshotFromIndexedDbIfAvailable().catch(() => {});
        const res = await flushPendingQueue();
        if (res && typeof res.remaining === 'number') {
          setPendingCount(res.remaining);
        }
        if (res && res.remaining > 0) {
          await new Promise((r) => setTimeout(r, 800));
          if (!isUserActivelyTypingOrInputFocused()) {
            const retryRes = await flushPendingQueue();
            if (retryRes && typeof retryRes.remaining === 'number') {
              setPendingCount(retryRes.remaining);
            }
          }
        }
        if (!isUserActivelyTypingOrInputFocused()) {
          await silentBackgroundSync();
          const refreshed = await forceRefreshAllDataFromPostgres();
          if (refreshed) setSyncError(false);
        }
      } catch (e) {
        console.warn('Sync on online notice:', e);
      } finally {
        isOnlinePullInFlightRef.current = false;
        setIsSyncing(false);
        processPrintQueue();
      }
    };

    const handleOffline = () => {
      setSyncError(true);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg: any) => {
            if (reg && 'sync' in reg) {
              reg.sync.register('postgres-background-sync').catch(() => {});
              reg.sync.register('alkarrar-background-sync').catch(() => {});
            }
          })
          .catch(() => {});
      }
    };

    const handleAppCloseOrHide = () => {
      try {
        const queue = getPendingQueueSync();
        syncToNativeAndroid(queue);
        runBackgroundExitSync();
        const bridge =
          (window as any).AndroidInterface ||
          (window as any).AndroidPrinter ||
          (window as any).Android ||
          (window as any).AndroidBridge;
        if (bridge && typeof bridge.triggerBackgroundSyncNow === 'function') {
          bridge.triggerBackgroundSyncNow();
        }
      } catch (e) {
        console.warn('Background sync on hide notice:', e);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleAppCloseOrHide();
      } else if (document.visibilityState === 'visible' && !isUserActivelyTypingOrInputFocused()) {
        handleOnline();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    // Note: Do NOT listen to 'focus' on window to prevent interrupting Android keyboard input
    window.addEventListener('pageshow', () => {
      if (!isUserActivelyTypingOrInputFocused() && !document.hidden) {
        handleOnline();
      }
    });
    window.addEventListener('beforeunload', handleAppCloseOrHide);
    window.addEventListener('pagehide', handleAppCloseOrHide);
    window.addEventListener('unload', handleAppCloseOrHide);
    window.addEventListener('freeze', handleAppCloseOrHide);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Listen to messages from Service Worker background sync
    const handleSwMessage = async (event: MessageEvent) => {
      if (
        event.data &&
        (event.data.type === 'TRIGGER_BACKGROUND_SYNC' ||
          event.data.type === 'BACKGROUND_DATA_UPDATED' ||
          event.data.type === 'SYNC_COMPLETE')
      ) {
        if (!isUserActivelyTypingOrInputFocused()) {
          if (event.data.type === 'BACKGROUND_DATA_UPDATED') {
            await loadSnapshotFromIndexedDbIfAvailable().catch(() => {});
          }
          handleOnline();
        }
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    // Run 5-day cycle for automatic cleanup of payments older than 1 year and periodic polling
    run5DayPruneAndPollingInspection(false).catch(() => {});

    // Periodic heartbeat (every 15s) to test database connectivity & auto-flush pending queue
    const connectionHeartbeatInterval = setInterval(async () => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncError(true);
        return;
      }
      if (typeof document !== 'undefined' && document.hidden) return;

      // Skip refresh while user is actively typing or an input is focused to guarantee zero input loss
      if (isUserActivelyTypingOrInputFocused()) {
        return;
      }

      const queue = getPendingQueueSync();
      const hasUnsynced = queue.some((i) => i.status !== 'synced');

      if (hasUnsynced && !isSyncingRef.current) {
        try {
          const res = await flushPendingQueue();
          if (res && typeof res.remaining === 'number') {
            setPendingCount(res.remaining);
          }
          if (res && res.remaining === 0) {
            setSyncError(false);
            setIsSyncing(false);
          }
          if (res && res.flushed > 0) {
            const ok = await forceRefreshAllDataFromPostgres();
            if (ok) setSyncError(false);
          }
        } catch (e) {
          setSyncError(true);
        }
      } else {
        // Quick lightweight version verification (unified for Web & APK)
        try {
          const res = await fetchWithFallback('/api/sync/version', { method: 'GET', cache: 'no-store' }, 8000).catch(() => null);
          if (res && res.ok) {
            setSyncError(false);
            setIsSyncing(false);
            const data = await res.json().catch(() => null);
            if (data && data.syncVersion) {
              const lastKnownVersion = localStorage.getItem('sami_last_sync_version');
              if (String(data.syncVersion) !== lastKnownVersion && !isUserActivelyTypingOrInputFocused()) {
                reconcileAllLocalWithDatabase({ force: false })
                  .then((syncRes) => {
                    if (syncRes?.success) {
                      localStorage.setItem('sami_last_sync_version', String(data.syncVersion));
                      setSyncError(false);
                    }
                  })
                  .catch(() => {});
              }
            }
          }
        } catch (e) {
          // ignore transient health check
        }
      }
    }, 15000);

    let capAppStateHandle: any = null;
    let capPauseHandle: any = null;
    try {
      if (CapApp && typeof CapApp.addListener === 'function') {
        CapApp.addListener('pause', () => {
          handleAppCloseOrHide();
        }).then((h) => {
          capPauseHandle = h;
        }).catch(() => {});

        CapApp.addListener('appStateChange', (state) => {
          try {
            if (!state.isActive) {
              handleAppCloseOrHide();
            } else {
              handleOnline();
            }
          } catch (stErr) {
            console.warn('App state change notice:', stErr);
          }
        }).then((h) => {
          capAppStateHandle = h;
        }).catch(() => {});
      }
    } catch (e) {
      // ignore non-Capacitor
    }

    return () => {
      clearInterval(connectionHeartbeatInterval);
      unsubscribeQueue();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('beforeunload', handleAppCloseOrHide);
      window.removeEventListener('pagehide', handleAppCloseOrHide);
      window.removeEventListener('unload', handleAppCloseOrHide);
      window.removeEventListener('freeze', handleAppCloseOrHide);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
      if (capAppStateHandle && typeof capAppStateHandle.remove === 'function') {
        capAppStateHandle.remove();
      }
      if (capPauseHandle && typeof capPauseHandle.remove === 'function') {
        capPauseHandle.remove();
      }
    };
  }, []);

  // Broadcast logged-in representative's live GPS location whenever connected to the internet
  // Account owner/admin does not broadcast as a rep pin since they already see their own GPS arrow ("موقعي")
  useEffect(() => {
    if (!isPinUnlocked || !currentRep?.id) return;
    if (currentRep.role === 'admin' || currentRep.id === 'rep-1') {
      void markRepOffline(currentRep.id);
      return;
    }
    const repIdToStop = currentRep.id;
    const stopBroadcast = startRepLiveLocationBroadcast(currentRep);
    return () => {
      stopBroadcast();
      void markRepOffline(repIdToStop, true);
    };
  }, [isPinUnlocked, currentRep?.id, currentRep?.name, currentRep?.role]);

  // Push initial history state on non-native web/PWA to support browser gesture/back interception
  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    try {
      window.history.pushState({ app: 'sami_installments' }, '');
    } catch (e) {
      // ignore
    }
  }, []);

  // One-time startup sync from PostgreSQL and enable foreground service when app boots
  useEffect(() => {
    const bootSync = async () => {
      try {
        enableForegroundService().catch(() => {});
        const flushRes = await flushPendingQueue();
        if (flushRes && typeof flushRes.remaining === 'number') {
          setPendingCount(flushRes.remaining);
        }
        await silentBackgroundSync();
        const refreshed = await forceRefreshAllDataFromPostgres();
        if (refreshed) {
          setSyncError(false);
          setIsSyncing(false);
        }
      } catch (err) {
        console.warn('Initial boot sync from PostgreSQL warning:', err);
      }
    };
    bootSync();
  }, []);

  // Centralized hardware back button and browser gesture-back handler (mounted once, ref-driven)
  const prevModalOpenRef = useRef(false);
  const lastBackExitPressRef = useRef<number>(0);

  const isAnyModalOpen = !!(
    isReceiptModalOpen ||
    addPaymentModalContract ||
    isAddAppointmentModalOpen ||
    isFormModalOpen ||
    isImportExcelModalOpen ||
    selectedContract ||
    isCustomerMapsModalOpen ||
    isAppointmentsBoxModalOpen ||
    isPaymentsHistoryOpen ||
    isInventoryModalOpen ||
    isRepsModalOpen ||
    isStatementModalOpen ||
    isSalesBoxModalOpen ||
    isPrinterSettingsOpen ||
    isRepsPaymentsSummaryOpen ||
    isBackgroundSyncOpen ||
    isOfflineConflictsOpen ||
    isServerQueriesOpen ||
    isDatabaseSchemaOpen ||
    hasActiveBackHandlers()
  );

  useEffect(() => {
    if (Capacitor.isNativePlatform()) return;
    if (isAnyModalOpen && !prevModalOpenRef.current) {
      try {
        window.history.pushState({ modalOpen: true }, '');
      } catch (e) {
        // ignore
      }
      prevModalOpenRef.current = true;
    } else if (!isAnyModalOpen && prevModalOpenRef.current) {
      prevModalOpenRef.current = false;
    }
  }, [isAnyModalOpen]);

  const handleBackActionRef = useRef<() => 'HANDLED' | 'EXIT_PROMPT' | 'EXIT_APP'>(() => 'EXIT_APP');
  handleBackActionRef.current = (): 'HANDLED' | 'EXIT_PROMPT' | 'EXIT_APP' => {
    // 0. Dismiss splash screen if active
    if (showSplash) {
      setShowSplash(false);
      return 'HANDLED';
    }

    // 1. Sub-modals, dropdowns, PIN lock popup, FundsView/EmployeesView/InventoryView/ContractDetails sub-dialogs
    if (executeBackAction()) {
      return 'HANDLED';
    }

    // 2. Close open top-level modals in reverse hierarchy order
    if (isReceiptModalOpen) {
      setIsReceiptModalOpen(false);
      setAutoTriggerReceiptPrint(false);
      setActiveReceiptData(null);
      return 'HANDLED';
    }
    if (addPaymentModalContract) {
      setAddPaymentModalContract(null);
      return 'HANDLED';
    }
    if (isAddAppointmentModalOpen) {
      setIsAddAppointmentModalOpen(false);
      setSelectedContractForAppointment(null);
      return 'HANDLED';
    }
    if (isFormModalOpen) {
      setIsFormModalOpen(false);
      setEditingContract(null);
      return 'HANDLED';
    }
    if (isImportExcelModalOpen) {
      setIsImportExcelModalOpen(false);
      return 'HANDLED';
    }
    if (selectedContract) {
      setSelectedContract(null);
      return 'HANDLED';
    }
    if (isCustomerMapsModalOpen) {
      setIsCustomerMapsModalOpen(false);
      setCustomerMapsInitialContract(null);
      setCustomerMapsAutoDrawRoute(false);
      setCustomerMapsInitialRepId(null);
      setCustomerMapsShowOnlineReps(false);
      return 'HANDLED';
    }
    if (isAppointmentsBoxModalOpen) {
      setIsAppointmentsBoxModalOpen(false);
      return 'HANDLED';
    }
    if (isPaymentsHistoryOpen) {
      setIsPaymentsHistoryOpen(false);
      setCustomerPaymentsFilter(null);
      return 'HANDLED';
    }
    if (isSalesBoxModalOpen) {
      setIsSalesBoxModalOpen(false);
      return 'HANDLED';
    }
    if (isRepsPaymentsSummaryOpen) {
      setIsRepsPaymentsSummaryOpen(false);
      return 'HANDLED';
    }
    if (isStatementModalOpen) {
      setIsStatementModalOpen(false);
      return 'HANDLED';
    }
    if (isRepsModalOpen) {
      setIsRepsModalOpen(false);
      return 'HANDLED';
    }
    if (isInventoryModalOpen) {
      setIsInventoryModalOpen(false);
      return 'HANDLED';
    }
    if (isPrinterSettingsOpen) {
      setIsPrinterSettingsOpen(false);
      return 'HANDLED';
    }
    if (isBackgroundSyncOpen) {
      setIsBackgroundSyncOpen(false);
      return 'HANDLED';
    }
    if (isOfflineConflictsOpen) {
      setIsOfflineConflictsOpen(false);
      return 'HANDLED';
    }
    if (isServerQueriesOpen) {
      setIsServerQueriesOpen(false);
      return 'HANDLED';
    }
    if (isDatabaseSchemaOpen) {
      setIsDatabaseSchemaOpen(false);
      return 'HANDLED';
    }

    // 3. Step back through active customers search/filter/list and tab navigation history
    if (isPinUnlocked && currentRep) {
      if (activeTab === 'customers') {
        if (searchQuery.trim() !== '') {
          setSearchQuery('');
          return 'HANDLED';
        }
        if (activeFilter !== 'all') {
          setActiveFilter('all');
          return 'HANDLED';
        }
        if (selectedListId !== 'all') {
          handleSelectListId('all');
          return 'HANDLED';
        }
      }

      if (tabHistoryRef.current.length > 0) {
        const prevTab = tabHistoryRef.current.pop() || 'customers';
        setActiveTab(prevTab);
        return 'HANDLED';
      }

      if (activeTab !== 'customers') {
        setActiveTab('customers');
        return 'HANDLED';
      }
    }

    // 4. At root screen: require second press within 2.2s to exit so accidental taps don't close app
    const now = Date.now();
    if (now - lastBackExitPressRef.current > 2200) {
      lastBackExitPressRef.current = now;
      setToastMessage(isArRef.current ? 'اضغط زر الرجوع مرة أخرى للخروج من التطبيق' : 'Press back again to exit');
      return 'EXIT_PROMPT';
    }

    lastBackExitPressRef.current = 0;
    return 'EXIT_APP';
  };

  useEffect(() => {
    const handlePopState = () => {
      if (Capacitor.isNativePlatform()) return;
      const result = handleBackActionRef.current();
      if (result !== 'EXIT_APP') {
        try {
          window.history.pushState({ modalOpen: true }, '');
        } catch (err) {
          // ignore
        }
      }
    };

    window.addEventListener('popstate', handlePopState);

    let disposed = false;
    let capBackHandle: any = null;
    try {
      if (CapApp && typeof CapApp.addListener === 'function') {
        CapApp.addListener('backButton', () => {
          try {
            const result = handleBackActionRef.current();
            if (result === 'EXIT_APP') {
              runBackgroundExitSync();
              const queue = getPendingQueueSync();
              const hasUnsynced = queue.some((i) => i.status !== 'synced');
              if (hasUnsynced) {
                setTimeout(() => {
                  if (CapApp && typeof CapApp.minimizeApp === 'function') {
                    CapApp.minimizeApp().catch(() => {});
                  }
                }, 600);
              } else {
                if (CapApp && typeof CapApp.minimizeApp === 'function') {
                  CapApp.minimizeApp().catch(() => {});
                }
              }
            }
          } catch (btnErr) {
            console.warn('Back button action notice:', btnErr);
          }
        }).then((h) => {
          if (disposed) {
            if (h && typeof h.remove === 'function') h.remove();
          } else {
            capBackHandle = h;
          }
        }).catch(() => {});
      }
    } catch (err) {
      // ignore non-Capacitor environments
    }

    return () => {
      disposed = true;
      window.removeEventListener('popstate', handlePopState);
      if (capBackHandle && typeof capBackHandle.remove === 'function') {
        capBackHandle.remove();
      }
    };
  }, []);

  // Purge any old legacy collections (such as 'contacts' from old templates) on boot
  useEffect(() => {
    cleanupLegacyCollectionsFromFirestore().catch((err) => {
      console.warn('Legacy collection cleanup non-critical error:', err);
    });
  }, []);

  // Subscribe to PostgreSQL collections
  useEffect(() => {
    // Force-hydrate any snapshot pulled in the background while the app was closed
    checkNativeBackgroundPulledSnapshot(true)
      .then((applied) => {
        if (!applied) {
          return loadSnapshotFromIndexedDbIfAvailable();
        }
      })
      .catch(() => {});

    setIsSyncing(true);
    setSyncError(false);

    // Guaranteed fallback timer to clear syncing indicator
    const syncTimer = setTimeout(() => {
      setIsSyncing(false);
    }, 1500);

    const unsubContracts = subscribeToContracts(
      (updatedContracts) => {
        const list = (updatedContracts || []).filter(
          (c: any) =>
            c &&
            c.id &&
            String(c.customerName || '').trim() !== '' &&
            !String(c.id).startsWith('pay_') &&
            !String(c.id).startsWith('fund_') &&
            !String(c.id).startsWith('emp_') &&
            !String(c.id).startsWith('item_') &&
            !String(c.id).startsWith('ft_') &&
            !String(c.id).startsWith('emptx_') &&
            !String(c.id).startsWith('conflict_')
        );
        if (isFirstContractsLoadRef.current) {
          isFirstContractsLoadRef.current = false;
          list.forEach((c) => knownContractIdsRef.current.add(c.id));
        } else {
          list.forEach((c) => {
            if (!knownContractIdsRef.current.has(c.id)) {
              knownContractIdsRef.current.add(c.id);
              const rep = currentRepRef.current;
              const resolvedListId = resolveEffectiveListId(c, undefined, customerListsRef.current);
              const hasAccess = canRepAccessList(rep, resolvedListId, c.listName, customerListsRef.current);
              if (hasAccess) {
                const priceFmt = Number(c.totalPrice || 0).toLocaleString('en-US');
                const instFmt = Number(c.dailyInstallment || 0).toLocaleString('en-US');
                showBrowserNotification(
                  isArRef.current ? '🛍️ إشعار مبيع جديد' : '🛍️ New Sale Recorded',
                  isArRef.current
                    ? `"${c.customerName}" - القسط: ${instFmt} د.ع - بقيمة (${priceFmt} د.ع) - ${c.itemName || 'مادة'} (${c.repName || 'المندوب'})`
                    : `"${c.customerName}" - Installment: ${instFmt} IQD - Total: ${priceFmt} IQD by ${c.repName || 'Rep'}`,
                  {
                    tag: `sale_${c.id}`,
                    requiredListId: resolvedListId,
                    requiredListName: c.listName,
                    enforceListAccess: true,
                    customerLists: customerListsRef.current,
                  }
                );
              }
            }
          });
        }
        setContracts(list);
        setIsSyncing(false);
        setSyncError(false);
        if (list.length > 0) {
          precacheMapTilesForLocations(list);
        }
      },
      (err) => {
        console.warn('Contracts sync notice:', err);
        setIsSyncing(false);
      }
    );

    const unsubCustomers = subscribeToCustomers((updatedCustomers) => {
      setCustomers(updatedCustomers);
    });

    const unsubInventory = subscribeToInventory(
      (updatedInventory) => {
        const valid = (updatedInventory || []).filter((i: any) => 
          i && i.id && (i.id.startsWith('item_') || (!i.id.startsWith('emp_') && !i.id.startsWith('pay_') && !i.id.startsWith('contract_') && !i.id.startsWith('ft_') && !i.id.startsWith('emptx_')))
        );
        setInventory(valid);
      },
      (err) => {
        console.warn('Inventory sync notice:', err);
      }
    );

    const unsubPayments = subscribeToPayments(
      (updatedPayments) => {
        const valid = (updatedPayments || []).filter((p: any) => {
          const amt = Number(p?.amountPaid) || Number(p?.amount_paid) || Number(p?.amount) || 0;
          return (
            p &&
            p.id &&
            amt > 0 &&
            !p.id.startsWith('contract_') &&
            !p.id.startsWith('emp_') &&
            !p.id.startsWith('item_') &&
            !p.id.startsWith('fund_')
          );
        });
        if (isFirstPaymentsLoadRef.current) {
          isFirstPaymentsLoadRef.current = false;
        }
        valid.forEach((p) => knownPaymentIdsRef.current.add(p.id));
        setPayments(valid);
      },
      (err) => {
        console.warn('Payments sync notice:', err);
      }
    );

    const unsubReps = subscribeToReps(
      (updatedReps) => {
        const unique = deduplicateEntitiesByName(updatedReps).map((r) => {
          if (r.name && (r.name.includes('ضياء') || r.id === 'rep-1')) {
            return {
              ...r,
              role: 'admin' as const,
              canEdit: true,
              canDelete: true,
              canMoveCustomer: true,
              canSell: true,
              allowedListIds: ['all'],
            };
          }
          return r;
        });
        setReps(unique);
        setCurrentRep((prev) => {
          if (!prev) return null;
          const match = unique.find((r) => r.id === prev.id || (r.name && r.name === prev.name));
          if (!match) {
            // Rep account was removed or deleted by admin -> force logout
            setIsPinUnlocked(false);
            try {
              localStorage.removeItem('sami_app_pin_unlocked');
              sessionStorage.removeItem('sami_app_pin_unlocked');
              localStorage.removeItem(REP_STORAGE_KEY);
            } catch (e) {}
            showToast(isAr ? 'تم حذف أو إلغاء تفعيل حساب المندوب من قبل الإدارة' : 'Account was deactivated or deleted');
            return null;
          }

          // If the user recently logged in within the last 20 seconds, give grace period for synchronization
          const prevCode = normalizePin(prev.code);
          const matchCode = normalizePin(match.code);

          if (Date.now() - loginTimestampRef.current < 20000) {
            const updated = {
              ...prev,
              ...match,
              code: prevCode || matchCode || prev.code,
            };
            try {
              localStorage.setItem(REP_STORAGE_KEY, JSON.stringify(updated));
            } catch (e) {}
            return updated;
          }

          // Check if security PIN code was changed by admin
          // Ignore masked '0000' from upstream sync and rep-1 default alias codes ('4444' vs '7351')
          const isDhiaDefaultAlias =
            (prev.id === 'rep-1' || (prev.name && prev.name.includes('ضياء'))) &&
            (prevCode === '4444' || prevCode === '7351' || prevCode === '0000') &&
            (matchCode === '4444' || matchCode === '7351' || matchCode === '0000');

          if (prevCode && matchCode && matchCode !== '0000' && prevCode !== matchCode && !isDhiaDefaultAlias) {
            // PIN changed! Force immediate logout on this device
            setIsPinUnlocked(false);
            try {
              localStorage.removeItem('sami_app_pin_unlocked');
              sessionStorage.removeItem('sami_app_pin_unlocked');
              localStorage.removeItem(REP_STORAGE_KEY);
            } catch (e) {}
            // Update local cache with latest match so login screen immediately knows new PIN!
            try {
              updateLocalCacheItem('reps', match);
            } catch (e) {}
            showToast(
              isAr
                ? `تم تغيير الرمز السري لحساب (${match.name}) من قبل الإدارة. يرجى تسجيل الدخول بالرمز الجديد`
                : 'Security PIN was updated. Please log in with the new PIN'
            );
            return null;
          }

          const updated = {
            ...prev,
            ...match,
            code: (matchCode && matchCode !== '0000' && !isDhiaDefaultAlias) ? match.code : prev.code,
          };
          try {
            localStorage.setItem(REP_STORAGE_KEY, JSON.stringify(updated));
          } catch (e) {}
          return updated;
        });
      },
      (err) => {
        console.warn('Reps sync notice:', err);
      }
    );

    const unsubFunds = subscribeToFunds((updatedFunds) => {
      const sorted = [...updatedFunds].sort(compareEntitiesByOrder);
      const deduped = deduplicateEntitiesByName(sorted);
      setFunds(deduped);
    });

    const unsubLists = subscribeToCustomerLists((updatedLists) => {
      const sorted = [...updatedLists].sort(compareEntitiesByOrder);
      const deduped = deduplicateEntitiesByName(sorted);
      setCustomerLists(deduped);
    });

    const unsubFundTxs = subscribeToFundTransactions((updatedTxs) => {
      setFundTransactions(updatedTxs);
    });

    const unsubEmps = subscribeToEmployees((updatedEmps) => {
      setEmployees(deduplicateEntitiesByName(updatedEmps));
    });

    const unsubEmpTxs = subscribeToEmployeeTransactions((updatedTxs) => {
      const valid = updatedTxs || [];
      if (isFirstEmpTxsLoadRef.current) {
        isFirstEmpTxsLoadRef.current = false;
        valid.forEach((t) => knownEmpTxIdsRef.current.add(t.id));
      } else {
        valid.forEach((t) => {
          if (!knownEmpTxIdsRef.current.has(t.id)) {
            knownEmpTxIdsRef.current.add(t.id);
            const rep = currentRepRef.current;
            const normAr = (s?: string) =>
              String(s || '').trim().toLowerCase().replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
            const matchedEmp = (employeesRef.current || []).find(
              (e) => e && (e.id === t.employeeId || e.repId === t.employeeId)
            );
            const ownerName = t.employeeName || matchedEmp?.name || '';
            const isTargetRep = Boolean(
              rep &&
              ((ownerName && rep.name && normAr(ownerName) === normAr(rep.name)) ||
                t.employeeId === rep.id ||
                t.employeeId === `rep-emp-${rep.id}` ||
                t.employeeId === `rep_${rep.id}` ||
                (matchedEmp?.repId && matchedEmp.repId === rep.id))
            );
            if (isTargetRep) {
              const amtFmt = Number(t.amount || 0).toLocaleString('en-US');
              if (t.type === 'loan') {
                showBrowserNotification(
                  isArRef.current ? '💸 إشعار دين / سلفة' : '💸 New Debt / Advance',
                  isArRef.current
                    ? `تم تسجيل سلفة/دين بمبلغ (${amtFmt} د.ع) لـ "${ownerName || 'الموظف'}"${t.note ? ` - ${t.note}` : ''}`
                    : `New debt of (${amtFmt} IQD) for "${ownerName}"`,
                  { tag: `emp_debt_${t.id}` }
                );
              } else {
                showBrowserNotification(
                  isArRef.current ? '💵 إشعار راجع دين' : '💵 Debt Repayment',
                  isArRef.current
                    ? `تم تسجيل سداد/راجع دين بمبلغ (${amtFmt} د.ع) من "${ownerName || 'الموظف'}"${t.note ? ` - ${t.note}` : ''}`
                    : `Repayment of (${amtFmt} IQD) from "${ownerName}"`,
                  { tag: `emp_repay_${t.id}` }
                );
              }
            }
          }
        });
      }
      setEmployeeTransactions(valid);
    });

    const unsubPaymentConflicts = subscribeToPaymentConflicts((updatedConflicts) => {
      if (isFirstConflictsLoadRef.current) {
        isFirstConflictsLoadRef.current = false;
        updatedConflicts.forEach((c) => knownConflictStatusRef.current.add(`${c.id}_${c.status}`));
      }
      setPaymentConflicts(updatedConflicts);
    });

    const unsubAppointments = subscribeToAppointments((updatedAppointments) => {
      if (Array.isArray(updatedAppointments)) {
        if (isFirstApptsLoadRef.current) {
          isFirstApptsLoadRef.current = false;
          updatedAppointments.forEach((a) => knownApptIdsRef.current.add(a.id));
        } else {
          updatedAppointments.forEach((a) => {
            if (!knownApptIdsRef.current.has(a.id)) {
              knownApptIdsRef.current.add(a.id);
              const matchedC = (contractsRef.current || []).find((c) =>
                a.contractId
                  ? c.id === a.contractId
                  : Boolean(a.customerName && c.customerName && c.customerName.trim().toLowerCase() === a.customerName.trim().toLowerCase())
              );
              const effectiveListId = resolveEffectiveListId(a, contractsRef.current, customerListsRef.current);
              const effectiveListName = a.listName || matchedC?.listName;
              const rep = currentRepRef.current;
              const hasAccess = canRepAccessList(rep, effectiveListId, effectiveListName, customerListsRef.current);
              if (hasAccess) {
                showBrowserNotification(
                  isArRef.current ? '📅 إشعار موعد جديد' : '📅 New Appointment Scheduled',
                  isArRef.current
                    ? `"${a.customerName}" - بتاريخ ${a.appointmentDate}${a.appointmentTime ? ` الساعة ${a.appointmentTime}` : ''}${a.note ? ` (${a.note})` : ''}`
                    : `Appointment scheduled for "${a.customerName}" on ${a.appointmentDate}`,
                  {
                    tag: `new_appt_${a.id}`,
                    requiredListId: effectiveListId,
                    requiredListName: effectiveListName,
                    enforceListAccess: true,
                    customerLists: customerListsRef.current,
                  }
                );
              }
            }
          });
        }
        setAppointments(updatedAppointments);
      }
    });

    return () => {
      clearTimeout(syncTimer);
      unsubContracts();
      unsubCustomers();
      unsubInventory();
      unsubPayments();
      unsubReps();
      unsubFunds();
      unsubLists();
      unsubFundTxs();
      unsubEmps();
      unsubEmpTxs();
      unsubPaymentConflicts();
      unsubAppointments();
    };
  }, []);

  // Update HTML document attributes & persistence
  useEffect(() => {
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = lang;
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  }, [lang]);

  useEffect(() => {
    if (currentRep) {
      localStorage.setItem(REP_STORAGE_KEY, JSON.stringify(currentRep));
      saveCurrentRepToIndexedDb(currentRep).catch(() => {});
    } else {
      localStorage.removeItem(REP_STORAGE_KEY);
      saveCurrentRepToIndexedDb(null).catch(() => {});
    }
  }, [currentRep]);

  // Enable & sync external notifications (Android APK + Web/PWA Push) whenever rep logs in
  const currentRepListsKey = JSON.stringify(currentRep?.allowedListIds || []);
  useEffect(() => {
    if (!currentRep) return;
    if (typeof window !== 'undefined' && (window.location.search.includes('bg_service=1') || (window as any).__ALKARRAR_BG_SERVICE_WEBVIEW__)) {
      return;
    }
    let cancelled = false;
    const setupExternalPush = async () => {
      try {
        await initCapacitorPush(undefined, undefined, currentRep);
        const alreadyEnabled = await isExternalNotificationEnabled();
        if (!alreadyEnabled && !cancelled) {
          await requestExternalNotificationPermission(currentRep);
        } else if (!cancelled) {
          await registerWebPushSubscription(currentRep);
        }
      } catch (err) {
        console.warn('[Push] setupExternalPush notice:', err);
      }
    };
    setupExternalPush();
    return () => {
      cancelled = true;
    };
  }, [currentRep?.id, currentRep?.role, currentRep?.name, currentRepListsKey]);

  // Real-time listener for payment conflicts:
  // 1. Alerts managers when a new pending conflict appears
  // 2. Alerts are tracked via knownConflictStatusRef to prevent repeating on startup
  useEffect(() => {
    if (!paymentConflicts || !currentRep) return;

    paymentConflicts.forEach((c) => {
      const statusKey = `${c.id}_${c.status}`;
      if (knownConflictStatusRef.current.has(statusKey)) return;

      // Filter notification strictly based on who has access to the list of the contract or is the submitting/assigned rep
      const associatedContract = contracts.find((con) =>
        c.contractId
          ? con.id === c.contractId
          : Boolean(c.customerName && con.customerName && con.customerName.trim().toLowerCase() === c.customerName.trim().toLowerCase())
      );
      const effectiveListId = resolveEffectiveListId(c, contracts, customerLists);
      const effectiveListName = (c as any).listName || associatedContract?.listName;
      const isAssociatedRep = Boolean(
        currentRep &&
        ((c.repName && currentRep.name && c.repName.trim().toLowerCase() === currentRep.name.trim().toLowerCase()) ||
          (associatedContract?.repName && currentRep.name && associatedContract.repName.trim().toLowerCase() === currentRep.name.trim().toLowerCase()))
      );
      const isAllowedList = canRepAccessList(currentRep, effectiveListId, effectiveListName, customerLists);

      const hasConflictAccess = isAssociatedRep || isAllowedList;

      if (!hasConflictAccess) {
        // Still add statusKey to knownConflictStatusRef so we don't process it again if permissions change dynamically
        knownConflictStatusRef.current.add(statusKey);
        return;
      }

      const notifScopeOpts = isAllowedList
        ? {
            tag: `conflict_${c.id}_${c.status}`,
            requiredListId: effectiveListId,
            requiredListName: effectiveListName,
            enforceListAccess: true,
            customerLists,
          }
        : { tag: `conflict_${c.id}_${c.status}` };

      // New pending conflict -> Alert all authorized users ("لكل من لدية الوصول للقائمه")
      if (c.status === 'pending_review') {
        playNotificationSound();
        showToast(
          isAr
            ? `تنبيه تعارض: دفعة معلقة جديدة بقيمة ${Number(c.attemptedAmount).toLocaleString('en-US')} د.ع للزبون "${c.customerName}"`
            : `Conflict Alert: New pending payment of ${Number(c.attemptedAmount).toLocaleString('en-US')} IQD for "${c.customerName}"`
        );
        showBrowserNotification(
          isAr ? 'تنبيه تعارض الدفعات' : 'Payment Conflict Alert',
          isAr
            ? `دفعة معلقة للزبون "${c.customerName}" تتجاوز المتبقي مضافة بواسطة المندوب ${c.repName}`
            : `Pending payment for "${c.customerName}" exceeds remaining balance by ${c.repName}`,
          notifScopeOpts
        );
      }

      // Resolved conflict -> Alert Rep & Managers/Authorized users with settlement transparency details
      if (c.status === 'resolved') {
        const acceptedAmount =
          typeof c.acceptedAmount === 'number'
            ? c.acceptedAmount
            : Math.min(c.attemptedAmount, c.actualRemainingBalance);
        const excessAmount =
          typeof c.excessAmount === 'number'
            ? c.excessAmount
            : Math.max(0, c.attemptedAmount - acceptedAmount);

        playNotificationSound();

        // If the current logged-in rep is the one who submitted the conflict
        if (currentRep && c.repName === currentRep.name) {
          showToast(
            isAr
              ? `تنبيه تسوية: تم قبول (${acceptedAmount.toLocaleString('en-US')} د.ع) لتصفير حساب "${c.customerName}" والمبلغ الواجب إرجاعه للزبون (${excessAmount.toLocaleString('en-US')} د.ع) بحوزتك`
              : `Settled: Accepted (${acceptedAmount.toLocaleString('en-US')} IQD) for "${c.customerName}". Refund to customer in your custody: (${excessAmount.toLocaleString('en-US')} IQD)`
          );
          showBrowserNotification(
            isAr ? 'تنبيه تسوية وتصفية دفعة معلقة' : 'Payment Conflict Settled',
            isAr
              ? `تمت تصفية حساب الزبون "${c.customerName}". القيمة المقبولة: (${acceptedAmount.toLocaleString('en-US')} د.ع). المبلغ الواجب إرجاعه للزبون والمقيد بحوزتك تحت بند مبلغ راجع للزبون: (${excessAmount.toLocaleString('en-US')} د.ع).`
              : `Account settled for "${c.customerName}". Accepted: (${acceptedAmount.toLocaleString('en-US')} IQD). Refund to return to customer in your custody: (${excessAmount.toLocaleString('en-US')} IQD).`,
            notifScopeOpts
          );
        } else {
          // General transparency notification for managers / others with access
          showToast(
            isAr
              ? `تمت تصفية حساب "${c.customerName}" بنجاح (المقبول: ${acceptedAmount.toLocaleString('en-US')} د.ع | الراجع بحوزة ${c.repName}: ${excessAmount.toLocaleString('en-US')} د.ع)`
              : `Account settled successfully for "${c.customerName}" (Accepted: ${acceptedAmount.toLocaleString('en-US')} | Refund with ${c.repName}: ${excessAmount.toLocaleString('en-US')})`
          );
          showBrowserNotification(
            isAr ? 'إشعار شفافية: تصفية حساب زبون' : 'Transparency Notice: Account Settled',
            isAr
              ? `تمت تصفية حساب الزبون "${c.customerName}" بواسطة (${c.resolvedBy || 'المدير'}). المبلغ المقبول لتصفير الحساب: (${acceptedAmount.toLocaleString('en-US')} د.ع)، والمبلغ الزائد المقيد كمبلغ راجع للزبون بحوزة المندوب (${c.repName}): (${excessAmount.toLocaleString('en-US')} د.ع).`
              : `Account settled for "${c.customerName}" by (${c.resolvedBy || 'Manager'}). Accepted amount: (${acceptedAmount.toLocaleString('en-US')}), excess refund in custody of (${c.repName}): (${excessAmount.toLocaleString('en-US')}).`,
            notifScopeOpts
          );
        }
      }

      knownConflictStatusRef.current.add(statusKey);
    });
  }, [paymentConflicts, isAr, currentRep, contracts, customerLists]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 5500);
  };

  const todayStr = getLocalDateString();

  const isPaymentToday = (p: PaymentRecord) => {
    if (!p) return false;
    // The payment transaction date is authoritative (paymentDate).
    // Only fall back to createdAt if paymentDate is missing.
    const effectiveDate = p.paymentDate || p.createdAt;
    if (!effectiveDate) return false;
    return getLocalDateString(effectiveDate) === todayStr;
  };

  // 1. Current logged-in representative debt & stats calculations for the home screen cards
  const currentRepEmp = useMemo(() => {
    if (!currentRep) return null;
    return employees.find(
      (e) =>
        e.repId === currentRep.id ||
        (Boolean(e.isRep) && (e.name || '').trim().toLowerCase() === (currentRep.name || '').trim().toLowerCase()) ||
        (e.name || '').trim().toLowerCase() === (currentRep.name || '').trim().toLowerCase()
    );
  }, [employees, currentRep]);

  // Dynamically reconcile contracts with live payments so deletion/update always instantly updates totalPaid, remainingBalance, and status
  const contractsWithLiveBalances = useMemo(() => {
    const firstContractIdByName = new Map<string, string>();
    const sortedForOrphans = [...contracts].sort((a, b) => {
      const ta = new Date(a.createdAt || 0).getTime();
      const tb = new Date(b.createdAt || 0).getTime();
      if (ta !== tb) return ta - tb;
      return String(a.id || '').localeCompare(String(b.id || ''));
    });
    for (const sc of sortedForOrphans) {
      const nk = normalizeEntityName(sc.customerName);
      if (nk && !firstContractIdByName.has(nk)) {
        firstContractIdByName.set(nk, String(sc.id || '').trim());
      }
    }

    const liveContracts = contracts.map((c) => {
      const cNameNorm = normalizeEntityName(c.customerName);
      const cIdTrim = String(c.id || '').trim();
      const isEarliestForName = Boolean(cNameNorm && firstContractIdByName.get(cNameNorm) === cIdTrim);
      const cPayments = payments.filter((p: any) => {
        const amt = Number(p?.amountPaid) || Number(p?.amount_paid) || Number(p?.amount) || 0;
        if (
          !p ||
          !p.id ||
          amt <= 0 ||
          p.id.startsWith('contract_') ||
          p.id.startsWith('emp_') ||
          p.id.startsWith('item_') ||
          p.id.startsWith('fund_')
        ) {
          return false;
        }
        const pCid = p.contractId ? String(p.contractId).trim() : '';
        if (pCid) {
          return pCid === cIdTrim;
        }
        if (isEarliestForName && p.customerName && cNameNorm && normalizeEntityName(p.customerName) === cNameNorm) {
          return true;
        }
        return false;
      });
      const paymentsSum = cPayments.reduce(
        (sum, p: any) => sum + (Number(p.amountPaid) || Number(p.amount_paid) || Number(p.amount) || 0),
        0
      );
      const net = Math.max(0, (Number(c.totalPrice) || 0) - (Number(c.advancePayment) || 0));
      const totalPaid = net > 0 ? Math.min(net, paymentsSum) : paymentsSum;
      const excessAmount = Math.max(0, paymentsSum - net);
      const remainingBalance = Math.max(0, net - paymentsSum);
      const status: 'active' | 'completed' = (remainingBalance === 0 && (net === 0 || paymentsSum > 0)) ? 'completed' : 'active';

      // Fallback coordinate resolution from customers state (respecting locationClearedAt)
      let lat = c.latitude != null && !isNaN(Number(c.latitude)) && Number(c.latitude) !== 0 ? Number(c.latitude) : undefined;
      let lng = c.longitude != null && !isNaN(Number(c.longitude)) && Number(c.longitude) !== 0 ? Number(c.longitude) : undefined;
      let locationAddress = c.locationAddress || '';
      let locationUpdatedAt = c.locationUpdatedAt;
      const contractClearedAt = (c as any).locationClearedAt || (c as any).location_cleared_at || '';

      if (lat == null || lng == null) {
        lat = undefined;
        lng = undefined;
        const matchedCust = customers.find((cu) =>
          (cu.id && (cu.id === c.id || cu.id === (c as any).customerId)) ||
          (cu.name && cNameNorm && normalizeEntityName(cu.name) === cNameNorm)
        );
        if (matchedCust) {
          const custUpdatedAt = matchedCust.location_updated_at || matchedCust.locationUpdatedAt || '';
          const custClearedAt = matchedCust.location_cleared_at || matchedCust.locationClearedAt || '';
          const clearedOnContract = Boolean(contractClearedAt && (!custUpdatedAt || custUpdatedAt <= contractClearedAt));
          const clearedOnCustomer = Boolean(custClearedAt && (!custUpdatedAt || custUpdatedAt <= custClearedAt));
          if (!clearedOnContract && !clearedOnCustomer) {
            const cLat = Number(matchedCust.latitude ?? matchedCust.lat);
            const cLng = Number(matchedCust.longitude ?? matchedCust.lng);
            if (!isNaN(cLat) && !isNaN(cLng) && cLat !== 0 && cLng !== 0) {
              lat = cLat;
              lng = cLng;
              locationAddress = locationAddress || matchedCust.location_address || matchedCust.locationAddress || matchedCust.address || '';
              locationUpdatedAt = locationUpdatedAt || custUpdatedAt || undefined;
            }
          }
        }
      }

      return {
        ...c,
        latitude: lat,
        longitude: lng,
        locationAddress,
        locationUpdatedAt,
        totalPaid,
        excessAmount,
        rawTotalPaid: paymentsSum,
        remainingBalance,
        status,
      } as InstallmentContract;
    });
    return assignListOrderedRecordNumbers(liveContracts, customerLists);
  }, [contracts, payments, customers, customerLists]);

  const liveSelectedContract = useMemo(() => {
    if (!selectedContract) return null;
    return contractsWithLiveBalances.find((c) => c.id === selectedContract.id) || selectedContract;
  }, [selectedContract, contractsWithLiveBalances]);

  // Rep's assigned contracts and collections
  const repContracts = useMemo(() => {
    if (!currentRep || currentRep.role === 'admin' || currentRep.role === 'supervisor') {
      return contractsWithLiveBalances;
    }
    if (currentRep.allowedListIds && currentRep.allowedListIds.includes('all')) {
      return contractsWithLiveBalances;
    }
    if (currentRep.allowedListIds && currentRep.allowedListIds.length > 0) {
      return contractsWithLiveBalances.filter((c) => {
        const matchesListId = c.listId && currentRep.allowedListIds!.includes(c.listId);
        const matchesListName = customerLists.some(
          (l) => currentRep.allowedListIds!.includes(l.id) && c.listName && c.listName.trim() === l.name.trim()
        );
        return matchesListId || matchesListName;
      });
    }
    return contractsWithLiveBalances;
  }, [contractsWithLiveBalances, currentRep, customerLists]);

  const repRemainingCustomerDebt = useMemo(() => {
    return repContracts.reduce((sum, c) => sum + (Number(c.remainingBalance) || 0), 0);
  }, [repContracts]);

  const uniqueAllCustomersCount = useMemo(() => {
    const names = new Set(
      contractsWithLiveBalances
        .map((c) => normalizeEntityName(c.customerName))
        .filter(Boolean)
    );
    return names.size > 0 ? names.size : contractsWithLiveBalances.length;
  }, [contractsWithLiveBalances]);

  const uniqueRepCustomersCount = useMemo(() => {
    const names = new Set(
      repContracts
        .map((c) => normalizeEntityName(c.customerName))
        .filter(Boolean)
    );
    return names.size > 0 ? names.size : repContracts.length;
  }, [repContracts]);

  // Count of customers with locations accessible to the current user
  const accessibleContractsWithLocationCount = useMemo(() => {
    const isListAllowed = (listId?: string | null): boolean => {
      if (!currentRep || currentRep.role === 'admin' || currentRep.role === 'supervisor') return true;
      if (!currentRep.allowedListIds || currentRep.allowedListIds.includes('all')) return true;
      if (!listId) return true;
      return currentRep.allowedListIds.includes(listId);
    };
    return contractsWithLiveBalances.filter(
      (c) =>
        isListAllowed(c.listId) &&
        c.latitude != null &&
        c.longitude != null &&
        !isNaN(Number(c.latitude)) &&
        !isNaN(Number(c.longitude)) &&
        Number(c.latitude) !== 0 &&
        Number(c.longitude) !== 0
    ).length;
  }, [contractsWithLiveBalances, currentRep]);

  const repPayments = useMemo(() => {
    // 1. Admin: sees all payments
    if (!currentRep || currentRep.role === 'admin') {
      return payments;
    }

    // 2. Supervisor: sees payments for all lists allowed to them
    if (currentRep.role === 'supervisor') {
      if (!currentRep.allowedListIds || currentRep.allowedListIds.includes('all')) {
        return payments;
      }
      const allowedSet = new Set(currentRep.allowedListIds);
      return payments.filter((p) => {
        const c = contractsWithLiveBalances.find((con) => con.id === p.contractId);
        return c?.listId ? allowedSet.has(c.listId) : true;
      });
    }

    // 3. Regular Rep: strictly sees ONLY their own payments
    const repCleanName = currentRep.name ? (currentRep.name || '').trim().toLowerCase() : '';
    return payments.filter((p) => {
      if (p.repName && repCleanName && (p.repName || '').trim().toLowerCase() === repCleanName) {
        return true;
      }
      return false;
    });
  }, [payments, contractsWithLiveBalances, currentRep]);

  const repTotalCollected = useMemo(() => {
    return repPayments.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
  }, [repPayments]);

  const repTodayPayments = useMemo(() => {
    return repPayments.filter(isPaymentToday);
  }, [repPayments, todayStr]);

  const repTodayCollected = useMemo(() => {
    return repTodayPayments.reduce((sum, p) => sum + (Number(p.amountPaid ?? (p as any).amount) || 0), 0);
  }, [repTodayPayments]);

  const todayAllPayments = useMemo(() => {
    return payments.filter(isPaymentToday);
  }, [payments, todayStr]);

  const todayAllCollected = useMemo(() => {
    return todayAllPayments.reduce((sum, p) => sum + (Number(p.amountPaid ?? (p as any).amount) || 0), 0);
  }, [todayAllPayments]);

  const notifiedAppointmentsRef = useRef<Set<string>>((() => {
    try {
      const stored = localStorage.getItem('alkarrar_notified_appts_v2');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return new Set<string>(parsed);
      }
    } catch {}
    return new Set<string>();
  })());
  const hasInitializedAppointmentsRef = useRef<boolean>(false);

  // Check appointments in real-time and alert ONLY AT THEIR EXACT TIME (وليس عند إضافة الموعد أو قبله)
  useEffect(() => {
    if (!appointments || appointments.length === 0 || !currentRep) return;

    const checkDueAppointments = () => {
      const now = new Date();
      const currentToday = getLocalDateString(now);

      appointments.forEach((app) => {
        if (app.status === 'completed' || app.status === 'cancelled') return;

        // Check if representative is allowed to see this appointment's list
        const matchedContract = contractsWithLiveBalances.find((c) =>
          app.contractId
            ? c.id === app.contractId
            : Boolean(app.customerName && c.customerName.trim().toLowerCase() === app.customerName.trim().toLowerCase())
        );
        const effectiveListId = resolveEffectiveListId(app, contractsWithLiveBalances, customerLists);
        const effectiveListName = app.listName || matchedContract?.listName;

        if (!canRepAccessList(currentRep, effectiveListId, effectiveListName, customerLists)) {
          return;
        }

        const isDue = isAppointmentDueForNotification(app, contractsWithLiveBalances, now);
        if (isDue) {
          const apptTime = app.appointmentTime || app.dueTime || '';
          const alertKey = `${app.id}_${currentToday}_${apptTime}`;

          if (!notifiedAppointmentsRef.current.has(alertKey)) {
            notifiedAppointmentsRef.current.add(alertKey);
            try {
              const arr = Array.from(notifiedAppointmentsRef.current).slice(-200);
              localStorage.setItem('alkarrar_notified_appts_v2', JSON.stringify(arr));
            } catch {}

            // If this is the initial load on app boot, record without blaring audio for old appointments
            if (!hasInitializedAppointmentsRef.current) {
              return;
            }

            // Real-time alert right when the appointment time arrives - Sound + Text ONCE
            const timeLabel = apptTime ? ` [الساعة ${apptTime}]` : '';
            showToast(
              isAr
                ? `⏰ حان موعد الزبون "${app.customerName}" الآن${timeLabel}`
                : `⏰ Appointment due now for "${app.customerName}"${timeLabel}`
            );
            showBrowserNotification(
              isAr ? 'تنبيه موعد مستحق الآن' : 'Appointment Due Now',
              isAr
                ? `حان موعد الزبون "${app.customerName}"${app.note ? ` (${app.note})` : ''}${timeLabel}`
                : `Appointment due for "${app.customerName}"${app.note ? ` (${app.note})` : ''}${timeLabel}`,
              {
                tag: alertKey,
                requiredListId: effectiveListId,
                requiredListName: effectiveListName,
                enforceListAccess: true,
                customerLists,
              }
            );
          }
        }
      });

      hasInitializedAppointmentsRef.current = true;
    };

    checkDueAppointments();
    const interval = setInterval(checkDueAppointments, 20000);
    return () => clearInterval(interval);
  }, [appointments, contractsWithLiveBalances, currentRep, isAr, customerLists]);

  // Helper to compute live debt from all transactions (all loans minus all repayments)
  const computeDebtForPerson = (person: { id?: string; name?: string; repId?: string; debtBalance?: number; totalDebt?: number }) => {
    const txs = employeeTransactions.filter((t) => {
      if (!t) return false;
      if (person.id && t.employeeId === person.id) return true;
      if (person.repId && (t.employeeId === person.repId || t.employeeId === `rep-emp-${person.repId}`)) return true;
      if (t.employeeId && t.employeeId.startsWith('rep-emp-') && person.id === t.employeeId.replace('rep-emp-', '')) return true;
      if (person.name && t.repName && (t.repName || '').trim().toLowerCase() === (person.name || '').trim().toLowerCase()) return true;
      return false;
    });

    if (txs.length === 0) {
      return Number(person.debtBalance ?? person.totalDebt ?? 0);
    }

    const loans = txs
      .filter((t) => t.type === 'loan' || (t.type as string) === 'debt' || (t.type as string) === 'سلفة' || (t.type as string) === 'دين')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    const repays = txs
      .filter((t) => t.type === 'repay' || (t.type as string) === 'repayment' || (t.type as string) === 'سداد' || (t.type as string) === 'راجع دين')
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

    return Math.max(0, loans - repays);
  };

  const currentRepDebt = useMemo(() => {
    if (!currentRep) return 0;
    const repPerson = currentRepEmp || { id: `rep-emp-${currentRep.id}`, repId: currentRep.id, name: currentRep.name, isRep: true, debtBalance: 0 };
    return computeDebtForPerson(repPerson);
  }, [currentRep, currentRepEmp, employeeTransactions]);

  // Admin calculations across employees (cumulative debts & count)
  const { totalAllStaffDebts, totalStaffCount } = useMemo(() => {
    let sum = 0;
    employees.forEach((emp) => {
      sum += computeDebtForPerson(emp);
    });
    return {
      totalAllStaffDebts: sum,
      totalStaffCount: employees.length,
    };
  }, [employees, employeeTransactions]);

  const totalAllCollected = useMemo(() => {
    return payments.reduce((sum, p) => sum + (Number(p.amountPaid ?? p.amount ?? p.amount_paid) || 0), 0);
  }, [payments]);

  const totalAllCustomerDebt = useMemo(() => {
    return contractsWithLiveBalances.reduce((sum, c) => sum + (Number(c.remainingBalance) || 0), 0);
  }, [contractsWithLiveBalances]);

  const totalFundsBalance = useMemo(() => {
    return funds.reduce((sum, f) => sum + (Number(f.balance) || 0), 0);
  }, [funds]);

  // Quick Pay from Card - Opens Payment Window & Receipt Printing
  const handleQuickPay = useCallback((e: React.MouseEvent, contract: InstallmentContract) => {
    e.stopPropagation();
    setAddPaymentModalContract(contract);
  }, []);

  // View Payments History for specific customer card
  const handleViewCustomerPayments = useCallback((e: React.MouseEvent, contract: InstallmentContract) => {
    e.stopPropagation();
    setCustomerPaymentsFilter(contract.id);
    setIsPaymentsHistoryOpen(true);
  }, []);

  const handleClosePaymentsHistory = useCallback(() => {
    setIsPaymentsHistoryOpen(false);
    setCustomerPaymentsFilter(null);
  }, []);

  const handleCloseCustomerStatement = useCallback(() => {
    setIsStatementModalOpen(false);
  }, []);

  // Record custom payment from details modal or add payment window
  const handleRecordCustomPayment = async (
    contract: InstallmentContract,
    amount: number,
    note?: string,
    receiptDetails?: ReceiptData,
    shouldAutoPrint: boolean = true,
    locationCoords?: { latitude: number; longitude: number; address?: string }
  ) => {
    if (amount <= 0 || isNaN(amount)) {
      showToast(isAr ? 'يرجى إدخال مبلغ تسديد صالح أكبر من الصفر' : 'Please enter a valid payment amount greater than zero');
      return;
    }

    // منع إضافة دفع للزبائن الذين لم يثبت لهم موقع إذا كان الـ GPS غير مفعل
    const hasSavedCustomerCoords = Boolean(
      contract.latitude != null &&
      contract.longitude != null &&
      !isNaN(Number(contract.latitude)) &&
      !isNaN(Number(contract.longitude)) &&
      Number(contract.latitude) !== 0 &&
      Number(contract.longitude) !== 0
    );

    const hasIncomingGpsCoords = Boolean(
      locationCoords &&
      locationCoords.latitude != null &&
      locationCoords.longitude != null &&
      !isNaN(locationCoords.latitude) &&
      !isNaN(locationCoords.longitude) &&
      Number(locationCoords.latitude) !== 0 &&
      Number(locationCoords.longitude) !== 0
    );

    if (!hasSavedCustomerCoords && !hasIncomingGpsCoords) {
      showToast(
        isAr
          ? '⛔ تم منع إضافة الدفعة: هذا الزبون لم يثبت له موقع على الخريطة والـ GPS غير مفعل.'
          : 'Payment prevented: Customer has no saved location and GPS is disabled.'
      );
      return;
    }

    // Validate that payment amount does not exceed customer's remaining balance
    const netFinanced = Math.max(0, (contract.totalPrice || 0) - (contract.advancePayment || 0));
    const currentRemaining =
      typeof contract.remainingBalance === 'number'
        ? contract.remainingBalance
        : Math.max(0, netFinanced - (contract.totalPaid || 0));

    if (amount > currentRemaining && amount > 0) {
      const isOfflineMode = !navigator.onLine;

      const conflictRecord: PaymentConflictRecord = {
        id: `conflict_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        contractId: contract.id,
        customerName: contract.customerName,
        attemptedAmount: amount,
        actualRemainingBalance: currentRemaining,
        excessAmount: amount - currentRemaining,
        repName: currentRep?.name || 'مندوب',
        note: note || (isOfflineMode ? 'تسديد أوفلاين تجاوز الرصيد المتبقي' : 'تسديد تجاوز الرصيد المتبقي'),
        paymentDate: todayStr,
        createdAt: new Date().toISOString(),
        status: 'pending_review',
      };

      try {
        knownConflictStatusRef.current.add(`${conflictRecord.id}_${conflictRecord.status}`);
        await recordPaymentConflictInFirestore(conflictRecord);
        playNotificationSound();
        showBrowserNotification(
          isAr ? 'تنبيه: دفعة معلقة وتحت المراجعة' : 'Alert: Pending Payment Conflict',
          isAr
            ? `تم تسجيل دفعة بقيمة ${amount.toLocaleString('en-US')} د.ع للزبون "${contract.customerName}" تتجاوز المتبقي. تم إرسال إشعار للمدير للمراجعة والتصفية.`
            : `Payment of ${amount.toLocaleString('en-US')} IQD for "${contract.customerName}" exceeds remaining balance. Manager alerted.`,
          {
            tag: `conflict_${conflictRecord.id}_${conflictRecord.status}`,
            requiredListId: contract.listId,
            requiredListName: contract.listName,
            customerLists,
          }
        );
        showToast(
          isAr
            ? `تم تسجيل دفعة معلقة للزبون "${contract.customerName}" وتحت مراجعة المدير لتصفيتها`
            : `Conflict recorded: Payment for "${contract.customerName}" saved for review`
        );
      } catch (err) {
        console.error('Error recording payment conflict:', err);
      }
      return;
    }

    try {
      showToast(isAr ? 'جاري حفظ الدفعة وتحديث الموقع...' : 'Saving payment & location...');

      const newTotalPaid = (Number(contract.totalPaid) || 0) + amount;
      const netFinanced = Math.max(0, (Number(contract.totalPrice) || 0) - (Number(contract.advancePayment) || 0));
      const newRemaining = Math.max(0, netFinanced - newTotalPaid);
      const newStatus = newRemaining === 0 ? 'completed' : 'active';
      const completedAtVal = newStatus === 'completed' ? (contract.completedAt || new Date().toISOString()) : undefined;

      let resolvedFundId: string | null = null;
      const targetList = customerLists.find((l) => l.id === contract.listId || l.name === contract.listName);
      if (targetList?.fundId || (targetList as any)?.fund_id) {
        resolvedFundId = targetList.fundId || (targetList as any).fund_id;
      }
      if (!resolvedFundId && funds.length > 0) {
        resolvedFundId = funds[0].id;
      }

      const hasGpsLocation = Boolean(
        locationCoords &&
        locationCoords.latitude != null &&
        locationCoords.longitude != null &&
        !isNaN(locationCoords.latitude) &&
        !isNaN(locationCoords.longitude)
      );

      const updatedContractLatitude = hasGpsLocation ? locationCoords!.latitude : contract.latitude;
      const updatedContractLongitude = hasGpsLocation ? locationCoords!.longitude : contract.longitude;
      const updatedContractLocAddress = hasGpsLocation
        ? (locationCoords!.address || contract.customerAddress || `موقع تسديد (${todayStr})`)
        : (contract.locationAddress || contract.customerAddress);
      const updatedContractLocUpdated = hasGpsLocation ? new Date().toISOString() : contract.locationUpdatedAt;

      const newPaymentId = generateUniqueId('pay');
      const newPaymentRecord: PaymentRecord = {
        id: newPaymentId,
        contractId: contract.id,
        customerName: contract.customerName,
        amountPaid: amount,
        paymentDate: todayStr,
        repName: currentRep?.name || 'مندوب',
        note: note || '',
        fundId: resolvedFundId,
        latitude: hasGpsLocation ? locationCoords!.latitude : undefined,
        longitude: hasGpsLocation ? locationCoords!.longitude : undefined,
        totalPaidSnapshot: newTotalPaid,
        remainingBalanceSnapshot: newRemaining,
        createdAt: new Date().toISOString(),
      };

      // 1. Instantly update payments state in React
      setPayments((prev) => [newPaymentRecord, ...prev]);

      // 2. Instantly reflect payment in funds and fund transactions in React
      if (resolvedFundId && amount > 0) {
        setFunds((prev) =>
          prev.map((f) =>
            f.id === resolvedFundId ? { ...f, balance: (Number(f.balance) || 0) + amount } : f
          )
        );
        const newFt: FundTransaction = {
          id: `ft_pay_${newPaymentId}`,
          fundId: resolvedFundId,
          type: 'installment',
          amount,
          note: `تسديد قسط زبون: ${contract.customerName}`,
          repName: currentRep?.name || 'مندوب',
          createdAt: new Date().toISOString(),
        };
        setFundTransactions((prev) => [newFt, ...prev]);
      }

      // Update customer contract with new totals and newly pinned GPS location for Customer Maps
      setContracts((prev) =>
        prev.map((c) =>
          c.id === contract.id
            ? {
                ...c,
                totalPaid: newTotalPaid,
                remainingBalance: newRemaining,
                status: newStatus,
                completedAt: completedAtVal,
                latitude: updatedContractLatitude,
                longitude: updatedContractLongitude,
                locationAddress: updatedContractLocAddress,
                locationUpdatedAt: updatedContractLocUpdated,
              }
            : c
        )
      );

      if (selectedContract && selectedContract.id === contract.id) {
        setSelectedContract({
          ...selectedContract,
          totalPaid: newTotalPaid,
          remainingBalance: newRemaining,
          status: newStatus,
          completedAt: completedAtVal,
          latitude: updatedContractLatitude,
          longitude: updatedContractLongitude,
          locationAddress: updatedContractLocAddress,
          locationUpdatedAt: updatedContractLocUpdated,
        });
      }

      // 3. Record in database / local cache & offline sync queue
      knownPaymentIdsRef.current.add(newPaymentId);
      let res: { isConflict: boolean; conflictRecord?: PaymentConflictRecord } | undefined;
      try {
        res = await recordPaymentInFirestore(newPaymentRecord);
      } catch (dbErr) {
        console.warn('recordPaymentInFirestore offline fallback in App.tsx:', dbErr);
      }

      // Update customer location in database / offline queue if GPS location was provided
      if (hasGpsLocation && locationCoords) {
        updateCustomerLocation(
          contract.id,
          locationCoords.latitude,
          locationCoords.longitude,
          updatedContractLocAddress
        ).catch((locErr) => console.warn('updateCustomerLocation from payment notice:', locErr));
      }

      if (res && res.isConflict && res.conflictRecord) {
        // Rollback optimistic payment if it was blocked by server conflict
        setPayments((prev) => prev.filter((p) => p.id !== newPaymentId));
        playNotificationSound();
        showBrowserNotification(
          isAr ? 'تنبيه: دفعة محجوبة (تعارض تسديد)' : 'Alert: Intercepted Payment Conflict',
          isAr
            ? `تم حجب الدفعة بمبلغ ${amount.toLocaleString('en-US')} د.ع للزبون "${contract.customerName}" لأن الرصيد المتبقي الحقيقي على السيرفر هو (${Number(res.conflictRecord.actualRemainingBalance).toLocaleString('en-US')} د.ع). تم إرسال إشعار للمدير للمراجعة والتصفية.`
            : `Payment of ${amount.toLocaleString('en-US')} IQD for "${contract.customerName}" intercepted on server. Manager alerted.`,
          {
            tag: `conflict_${res.conflictRecord.id}_${res.conflictRecord.status}`,
            requiredListId: contract.listId,
            requiredListName: contract.listName,
            customerLists,
          }
        );
        showToast(
          isAr
            ? `تم حجب الدفعة للزبون "${contract.customerName}" وتحويلها إلى دفعة معلقة تحت المراجعة`
            : `Payment blocked & saved as conflict for review`
        );
        return;
      }

      showToast(
        hasGpsLocation
          ? (isAr ? 'تم تسديد القسط وتثبيت موقع الزبون على الخريطة 📍' : 'Payment recorded & customer location pinned on map 📍')
          : (isAr ? 'تم تسديد القسط بنجاح' : 'Payment recorded successfully')
      );

      const now = new Date();
      const timeStr = now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });

      const normListName = contract.listName ? String(contract.listName).trim().toLowerCase() : '';
      const linkedList = customerLists.find((l) => 
        (contract.listId && String(l.id) === String(contract.listId)) ||
        (normListName && l.name && String(l.name).trim().toLowerCase() === normListName)
      );
      const receiptTemplate = (linkedList as any)?.receiptTemplate || (linkedList as any)?.receipt_template || 'template_1';

      const receiptObj: ThermalReceiptData = {
        shopTitle: 'الكرار للموبايل',
        receiptNo: String(receiptDetails?.receiptNo || (payments.length + 1)),
        customerName: contract.customerName,
        itemName: contract.itemName,
        totalPrice: contract.totalPrice,
        totalPaid: newTotalPaid,
        remainingBalance: newRemaining,
        paidAmount: amount,
        amountInWords: receiptDetails?.amountInWords || '',
        dateStr: receiptDetails?.dateStr || todayStr,
        timeStr: receiptDetails?.timeStr || timeStr,
        template: receiptTemplate,
      };

      // Direct print without preview modal (user requested: والغي معاينه وصل الطباعه)
      setActiveReceiptData(receiptObj);
      if (shouldAutoPrint !== false) {
        directPrintReceipt(receiptObj);
      }
    } catch (err) {
      console.error('Failed to record custom payment:', err);
      showToast(isAr ? 'تم تسديد القسط بنجاح (أوفلاين)' : 'Payment recorded (Offline)');
    }
  };

  // Update Payment Record
  const handleUpdatePayment = async (
    payment: PaymentRecord,
    newAmount: number,
    newNote?: string,
    newPaymentDate?: string,
    newRepName?: string
  ) => {
    // Only admin can edit payments
    if (currentRep?.role !== 'admin') {
      showToast(isAr ? 'عفواً، تعديل الدفعات متاح للمدير العام فقط' : 'Payment editing is restricted to Admin only');
      return;
    }

    try {
      const effectiveDate = newPaymentDate || payment.paymentDate;
      const updatedPaymentObj: PaymentRecord = {
        ...payment,
        amountPaid: newAmount,
        amount: newAmount,
        note: newNote !== undefined ? newNote : payment.note,
        paymentDate: effectiveDate,
        createdAt: newPaymentDate ? `${newPaymentDate}T12:00:00.000Z` : payment.createdAt,
        repName: newRepName !== undefined ? newRepName : payment.repName,
        isEdited: true,
        updatedAt: new Date().toISOString(),
      };

      const updatedPayments = payments.map((p) =>
        p.id === payment.id ? updatedPaymentObj : p
      );
      // Optimistically update payment record in local state
      setPayments(updatedPayments);

      const payCid = payment.contractId ? String(payment.contractId).trim() : '';
      const targetContract = contracts.find(
        (c) =>
          (payCid && c.id && payCid === String(c.id).trim()) ||
          (!payCid && payment.customerName && c.customerName && normalizeEntityName(payment.customerName) === normalizeEntityName(c.customerName))
      );
      if (targetContract) {
        const tcId = String(targetContract.id || '').trim();
        const cPayments = updatedPayments.filter((p: any) => {
          const pCid = p.contractId ? String(p.contractId).trim() : '';
          return pCid
            ? pCid === tcId
            : Boolean(p.customerName && targetContract.customerName && normalizeEntityName(p.customerName) === normalizeEntityName(targetContract.customerName));
        });
        const paymentsSum = cPayments.reduce((sum, p: any) => sum + (Number(p.amountPaid) || Number(p.amount_paid) || Number(p.amount) || 0), 0);
        const netFinanced = Math.max(0, targetContract.totalPrice - targetContract.advancePayment);
        const newTotalPaid = netFinanced > 0 ? Math.min(netFinanced, paymentsSum) : paymentsSum;
        const newRemaining = Math.max(0, netFinanced - paymentsSum);
        const newStatus = (newRemaining === 0 && (netFinanced === 0 || paymentsSum > 0)) ? 'completed' : 'active';
        
        let newLastDate: string | undefined = undefined;
        if (cPayments.length > 0) {
          const sorted = [...cPayments].sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
          if (sorted[0]?.paymentDate) {
            newLastDate = getLocalDateString(sorted[0].paymentDate);
          }
        }

        setContracts((prev) =>
          prev.map((c) =>
            c.id === targetContract.id
              ? {
                  ...c,
                  totalPaid: newTotalPaid,
                  remainingBalance: newRemaining,
                  status: newStatus,
                  lastPaymentDate: newLastDate || c.lastPaymentDate,
                }
              : c
          )
        );

        if (
          selectedContract &&
          selectedContract.id === targetContract.id
        ) {
          setSelectedContract({
            ...selectedContract,
            totalPaid: newTotalPaid,
            remainingBalance: newRemaining,
            status: newStatus,
            lastPaymentDate: newLastDate || selectedContract.lastPaymentDate,
          });
        }
      }

      // Adjust fund balance in React state if amount changed
      const oldAmt = Number(payment.amountPaid ?? payment.amount) || 0;
      const diff = newAmount - oldAmt;
      let targetFundId = payment.fundId;
      if (!targetFundId && targetContract) {
        const targetList = customerLists.find((l) => l.id === targetContract.listId || l.name === targetContract.listName);
        targetFundId = targetList?.fundId || (targetList as any)?.fund_id || (funds.length > 0 ? funds[0].id : null);
      }
      if (targetFundId && diff !== 0) {
        setFunds((prev) =>
          prev.map((f) =>
            f.id === targetFundId ? { ...f, balance: Math.max(0, (Number(f.balance) || 0) + diff) } : f
          )
        );
      }

      // ALWAYS synchronize fund transactions with new amount, date, and rep
      setFundTransactions((prev) =>
        prev.map((ft) =>
          ft.id === `ft_pay_${payment.id}`
            ? {
                ...ft,
                amount: newAmount,
                note: newNote !== undefined ? newNote : ft.note,
                repName: newRepName !== undefined ? newRepName : ft.repName,
                createdAt: effectiveDate ? `${effectiveDate}T12:00:00.000Z` : ft.createdAt,
              }
            : ft
        )
      );

      await updatePaymentInFirestore(
        payment.id,
        {
          amountPaid: newAmount,
          amount: newAmount,
          note: newNote !== undefined ? newNote : payment.note,
          paymentDate: effectiveDate,
          createdAt: newPaymentDate ? `${newPaymentDate}T12:00:00.000Z` : payment.createdAt,
          repName: newRepName !== undefined ? newRepName : payment.repName,
          fundId: targetFundId || payment.fundId,
          contractId: payment.contractId,
        },
        contracts
      );
      showToast(isAr ? 'تم تعديل الدفعة وإعادة احتساب الرصيد بنجاح' : 'Payment updated and balance recalculated successfully');
    } catch (err) {
      console.error('Failed to update payment:', err);
      showToast(isAr ? 'حدث خطأ أثناء تعديل الدفعة' : 'Error updating payment');
    }
  };

  // Bulk Update Payment Date (for selected payments in Payments History Modal)
  const handleUpdateMultiplePaymentsDate = async (paymentsToUpdate: PaymentRecord[], newPaymentDate: string) => {
    if (currentRep?.role !== 'admin') {
      showToast(isAr ? 'عفواً، تعديل تواريخ الدفعات متاح للمدير العام فقط' : 'Editing payment dates is restricted to Admin only');
      return;
    }
    const cleanDate = typeof newPaymentDate === 'string' ? newPaymentDate.trim() : '';
    if (!paymentsToUpdate || paymentsToUpdate.length === 0 || !/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return;

    try {
      const nowIso = new Date().toISOString();
      const targetIds = new Set(paymentsToUpdate.map((p) => String(p.id)));

      const nextPayments = payments.map((p) => {
        if (!targetIds.has(String(p.id))) return p;
        const oldCreated = String(p.createdAt || '');
        const timePart = oldCreated.includes('T') ? oldCreated.split('T')[1] : '12:00:00.000Z';
        return {
          ...p,
          paymentDate: cleanDate,
          createdAt: `${cleanDate}T${timePart}`,
          isEdited: true,
          updatedAt: nowIso,
        };
      });
      setPayments(nextPayments);

      const ftTargetIds = new Set(paymentsToUpdate.map((p) => `ft_pay_${p.id}`));
      setFundTransactions((prev) =>
        prev.map((ft) => {
          if (!ftTargetIds.has(String(ft.id))) return ft;
          const oldCreated = String(ft.createdAt || '');
          const timePart = oldCreated.includes('T') ? oldCreated.split('T')[1] : '12:00:00.000Z';
          return {
            ...ft,
            createdAt: `${cleanDate}T${timePart}`,
          };
        })
      );

      setContracts((prev) =>
        prev.map((c) => {
          const cIdTrim = String(c.id || '').trim();
          const cNameNorm = normalizeEntityName(c.customerName);
          const touched = nextPayments.some(
            (p) =>
              targetIds.has(String(p.id)) &&
              ((p.contractId && String(p.contractId).trim() === cIdTrim) ||
                (!p.contractId && p.customerName && cNameNorm && normalizeEntityName(p.customerName) === cNameNorm))
          );
          if (!touched) return c;
          const cPayments = nextPayments.filter(
            (p) =>
              (p.contractId && String(p.contractId).trim() === cIdTrim) ||
              (!p.contractId && p.customerName && cNameNorm && normalizeEntityName(p.customerName) === cNameNorm)
          );
          const sorted = [...cPayments].sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime());
          const newLastDate = sorted[0]?.paymentDate ? getLocalDateString(sorted[0].paymentDate) : c.lastPaymentDate;
          return {
            ...c,
            lastPaymentDate: newLastDate,
          };
        })
      );

      await updateMultiplePaymentsDateInFirestore(paymentsToUpdate, cleanDate, contracts).catch((dbErr) => {
        console.warn('updateMultiplePaymentsDateInFirestore offline fallback:', dbErr);
      });

      showToast(
        isAr
          ? `تم تغيير تاريخ (${paymentsToUpdate.length}) تسديد إلى ${cleanDate.replace(/-/g, '/')}`
          : `Updated date for ${paymentsToUpdate.length} payments to ${cleanDate}`
      );
    } catch (err) {
      console.error('Failed to bulk update payment dates:', err);
      showToast(isAr ? 'حدث خطأ أثناء تغيير تواريخ التسديدات' : 'Error updating payment dates');
    }
  };

  // Delete Payment Record
  const handleDeletePayment = async (payment: PaymentRecord) => {
    try {
      setPayments((prev) => prev.filter((p) => p.id !== payment.id));

      const payCid = payment.contractId ? String(payment.contractId).trim() : '';
      const targetContract = payCid
        ? contracts.find((c) => c.id && String(c.id).trim() === payCid)
        : contracts.find(
            (c) => payment.customerName && c.customerName && normalizeEntityName(payment.customerName) === normalizeEntityName(c.customerName)
          );

      // Immediately deduct from React funds and remove from fund transactions
      let targetFundId = payment.fundId;
      if (!targetFundId && targetContract) {
        const targetList = customerLists.find((l) => l.id === targetContract.listId || l.name === targetContract.listName);
        targetFundId = targetList?.fundId || (targetList as any)?.fund_id || (funds.length > 0 ? funds[0].id : null);
      }
      const payAmt = Number(payment.amountPaid ?? payment.amount) || 0;
      if (targetFundId && payAmt > 0) {
        setFunds((prev) =>
          prev.map((f) =>
            f.id === targetFundId ? { ...f, balance: Math.max(0, (Number(f.balance) || 0) - payAmt) } : f
          )
        );
        setFundTransactions((prev) => prev.filter((ft) => ft.id !== `ft_pay_${payment.id}`));
      }

      if (targetContract) {
        const remainingPayments = payments.filter((p) => p.id !== payment.id);
        const tcId = String(targetContract.id || '').trim();
        const cPayments = remainingPayments.filter((p: any) => {
          const pCid = p.contractId ? String(p.contractId).trim() : '';
          return pCid
            ? pCid === tcId
            : Boolean(p.customerName && targetContract.customerName && normalizeEntityName(p.customerName) === normalizeEntityName(targetContract.customerName));
        });
        const paymentsSum = cPayments.reduce((sum, p: any) => sum + (Number(p.amountPaid) || Number(p.amount_paid) || Number(p.amount) || 0), 0);
        const netFinanced = Math.max(0, targetContract.totalPrice - targetContract.advancePayment);
        const newTotalPaid = netFinanced > 0 ? Math.min(netFinanced, paymentsSum) : paymentsSum;
        const newRemaining = Math.max(0, netFinanced - paymentsSum);
        const newStatus = (newRemaining === 0 && (paymentsSum > 0 || netFinanced === 0)) ? 'completed' : 'active';

        setContracts((prev) =>
          prev.map((c) =>
            c.id === targetContract.id
              ? {
                  ...c,
                  totalPaid: newTotalPaid,
                  remainingBalance: newRemaining,
                  status: newStatus,
                }
              : c
          )
        );

        if (
          selectedContract &&
          selectedContract.id === targetContract.id
        ) {
          setSelectedContract({
            ...selectedContract,
            totalPaid: newTotalPaid,
            remainingBalance: newRemaining,
            status: newStatus,
          });
        }
      }

      try {
        await deletePaymentFromFirestore(payment, contracts);
      } catch (dbErr) {
        console.warn('deletePaymentFromFirestore offline fallback in App.tsx:', dbErr);
      }
      showToast(isAr ? 'تم حذف القسط وتحديث الواصل والمتبقي للزبون وصندوق القائمة' : 'Payment deleted and balances updated');
    } catch (err) {
      console.error('Failed to delete payment:', err);
      showToast(isAr ? 'حدث خطأ أثناء حذف القسط' : 'Error deleting payment');
    }
  };

  // Delete Multiple Payments (Bulk)
  const handleDeleteMultiplePayments = async (paymentsToDelete: PaymentRecord[]) => {
    if (!paymentsToDelete || paymentsToDelete.length === 0) return;
    try {
      const toDeleteIds = new Set(paymentsToDelete.map((p) => p.id));
      setPayments((prev) => prev.filter((p) => !toDeleteIds.has(p.id)));

      // Find affected contracts and recalculate balances
      const affectedContracts = contracts.filter((c) =>
        paymentsToDelete.some((p) => {
          const pCid = p.contractId ? String(p.contractId).trim() : '';
          if (pCid) return Boolean(c.id && String(c.id).trim() === pCid);
          return Boolean(p.customerName && c.customerName && normalizeEntityName(p.customerName) === normalizeEntityName(c.customerName));
        })
      );

      if (affectedContracts.length > 0) {
        const remainingAll = payments.filter((p) => !toDeleteIds.has(p.id));
        setContracts((prev) =>
          prev.map((c) => {
            const isTarget = affectedContracts.some((ac) => ac.id === c.id);
            if (!isTarget) return c;

            const cIdTrim = String(c.id || '').trim();
            const cPayments = remainingAll.filter((p: any) => {
              const pCid = p.contractId ? String(p.contractId).trim() : '';
              return pCid
                ? pCid === cIdTrim
                : Boolean(p.customerName && c.customerName && normalizeEntityName(p.customerName) === normalizeEntityName(c.customerName));
            });
            const paymentsSum = cPayments.reduce((sum, p: any) => sum + (Number(p.amountPaid) || Number(p.amount_paid) || Number(p.amount) || 0), 0);
            const netFinanced = Math.max(0, c.totalPrice - c.advancePayment);
            const newTotalPaid = netFinanced > 0 ? Math.min(netFinanced, paymentsSum) : paymentsSum;
            const newRemaining = Math.max(0, netFinanced - paymentsSum);
            const newStatus = (newRemaining === 0 && (paymentsSum > 0 || netFinanced === 0)) ? 'completed' : 'active';

            return {
              ...c,
              totalPaid: newTotalPaid,
              remainingBalance: newRemaining,
              status: newStatus,
            };
          })
        );
      }

      // Optimistically adjust funds for multiple deleted payments
      const fundDeltas = new Map<string, number>();
      for (const p of paymentsToDelete) {
        const payAmt = Number(p.amountPaid ?? p.amount) || 0;
        if (payAmt <= 0) continue;
        let tFundId = p.fundId;
        if (!tFundId && p.contractId) {
          const c = contracts.find((ct) => ct.id === p.contractId);
          const list = customerLists.find((l) => l.id === c?.listId || (l.name && c?.listName && normalizeEntityName(l.name) === normalizeEntityName(c?.listName)));
          tFundId = list?.fundId;
        }
        if (!tFundId && !(p.contractId && String(p.contractId).trim()) && p.customerName) {
          const c = contracts.find((ct) => ct.customerName && normalizeEntityName(ct.customerName) === normalizeEntityName(p.customerName));
          const list = customerLists.find((l) => l.id === c?.listId || (l.name && c?.listName && normalizeEntityName(l.name) === normalizeEntityName(c?.listName)));
          tFundId = list?.fundId;
        }
        const matchedList = customerLists.find((l) => l.id === tFundId || (l.name && normalizeEntityName(l.name) === normalizeEntityName(tFundId)));
        if (matchedList?.fundId) {
          tFundId = matchedList.fundId;
        }
        if (tFundId) {
          fundDeltas.set(tFundId, (fundDeltas.get(tFundId) || 0) + payAmt);
        }
      }
      if (fundDeltas.size > 0) {
        setFunds((prev) =>
          prev.map((f) => {
            const deduction = fundDeltas.get(f.id);
            if (deduction) {
              return { ...f, balance: Math.max(0, (Number(f.balance) || 0) - deduction) };
            }
            return f;
          })
        );
        setFundTransactions((prev) => prev.filter((ft) => !toDeleteIds.has(ft.id.replace('ft_pay_', ''))));
      }

      await deleteMultiplePaymentsFromFirestore(paymentsToDelete, contracts);
      showToast(isAr ? `تم حذف (${paymentsToDelete.length}) تسديد بنجاح وتحديث الحسابات وصندوق القائمة` : `Successfully deleted ${paymentsToDelete.length} payments`);
    } catch (err) {
      console.error('Failed to delete multiple payments:', err);
      showToast(isAr ? 'حدث خطأ أثناء حذف التسديدات المحددة' : 'Error deleting selected payments');
    }
  };

  // Direct Phone Call
  const handleCall = useCallback((e: React.MouseEvent, phone: string) => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = `tel:${phone}`;
    link.click();
    setToastMessage(isArRef.current ? `جاري الاتصال برقم ${phone}` : `Dialing ${phone}`);
  }, []);

  // New Sale for existing Customer
  const handleNewSaleForCustomer = useCallback((e: React.MouseEvent, contract: InstallmentContract) => {
    e.stopPropagation();
    const rep = currentRepRef.current;
    if (rep?.role !== 'admin' && rep?.canSell === false) {
      setToastMessage(isArRef.current ? 'عفواً، لا تملك صلاحية إجراء مبيعات جديدة' : 'You do not have permission to create sales');
      return;
    }
    setEditingContract({
      id: '',
      customerName: contract.customerName,
      customerPhone: contract.customerPhone,
      customerAddress: contract.customerAddress || '',
      listId: contract.listId || '',
      listName: contract.listName || '',
      itemName: '',
      totalPrice: 0,
      advancePayment: 0,
      dailyInstallment: 0,
      remainingBalance: 0,
      totalPaid: 0,
      startDate: getLocalDateString(),
      createdAt: new Date().toISOString(),
      status: 'active',
    });
    setIsFormModalOpen(true);
  }, []);

  // Save Contract (Add / Edit)
  const handleSaveContract = async (
    contractData: Omit<InstallmentContract, 'id' | 'createdAt' | 'totalPaid'>,
    editingId?: string,
    quantityDeducted: number = 1
  ) => {
    try {
      const ensuredListId = contractData.listId || (selectedListId !== 'all' ? selectedListId : (customerLists[0]?.id || ''));
      const ensuredListName = contractData.listName || customerLists.find(l => l.id === ensuredListId)?.name || customerLists[0]?.name || '';

      const finalData = {
        ...contractData,
        listId: ensuredListId,
        listName: ensuredListName,
        repName: contractData.repName || currentRep?.name || 'مندوب',
      };

      if (editingId) {
        const existingContract = contracts.find((c) => c.id === editingId);
        const isAdmin = currentRep?.role === 'admin';
        const dataToSave = (!isAdmin && existingContract)
          ? {
              ...existingContract,
              dailyInstallment: finalData.dailyInstallment,
            }
          : finalData;

        setContracts((prev) => prev.map((c) => (c.id === editingId ? { ...c, ...dataToSave } : c)));
        await updateContractInFirestore(editingId, dataToSave);
        showToast(
          !isAdmin
            ? (isAr ? 'تم تعديل قيمة القسط بنجاح' : 'Installment rate updated successfully')
            : (isAr ? 'تم تعديل بيانات الزبون والعقد بنجاح' : 'Contract updated successfully')
        );
      } else {
        const id = `contract_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const maxRecNum = contracts.reduce((m, c) => Math.max(m, Number(c.recordNumber) || 0), 0);
        const newContract: InstallmentContract = {
          ...finalData,
          id,
          recordNumber: finalData.recordNumber || (maxRecNum + 1),
          totalPaid: 0,
          createdAt: new Date().toISOString(),
        } as InstallmentContract;

        knownContractIdsRef.current.add(id);
        setContracts((prev) => assignListOrderedRecordNumbers([newContract, ...prev], customerLists));
        await addContractToFirestore(newContract, quantityDeducted);

        const priceFmt = Number(newContract.totalPrice || 0).toLocaleString('en-US');
        const advanceFmt = Number(newContract.advancePayment || 0).toLocaleString('en-US');
        const instFmt = Number(newContract.dailyInstallment || 0).toLocaleString('en-US');
        showBrowserNotification(
          isAr ? '🛍️ إشعار مبيع جديد' : '🛍️ New Sale Recorded',
          isAr
            ? `"${newContract.customerName}" - القسط: ${instFmt} د.ع - بقيمة (${priceFmt} د.ع) - ${newContract.itemName || 'مادة'}${Number(newContract.advancePayment) > 0 ? ` (المقدمة: ${advanceFmt} د.ع)` : ''} (${newContract.repName || 'المندوب'})`
            : `"${newContract.customerName}" - Installment: ${instFmt} IQD - Total: ${priceFmt} IQD by ${newContract.repName || 'Rep'}`,
          {
            tag: `sale_${newContract.id}`,
            requiredListId: newContract.listId,
            requiredListName: newContract.listName,
            enforceListAccess: true,
            customerLists,
          }
        );

        showToast(isAr ? 'تمت إضافة الزبون والعقد وتعديل الكمية بالمخزن بنجاح!' : 'New customer & sale recorded!');
        if (ensuredListId && selectedListId !== 'all') {
          handleSelectListId(ensuredListId);
        }
      }
      navigateTab('customers');
    } catch (err) {
      console.error('Failed to save contract:', err);
      showToast(isAr ? 'حدث خطأ أثناء الحفظ' : 'Error saving');
    }
  };

  // Delete Contract
  const handleDeleteContract = useCallback(async (id: string) => {
    try {
      setContracts((prev) => prev.filter((c) => c.id !== id));
      setSelectedContract((prev) => (prev && prev.id === id ? null : prev));
      await deleteContractFromFirestore(id);
      setToastMessage(isArRef.current ? 'تم حذف الزبون والعقد بنجاح' : 'Contract deleted');
    } catch (err) {
      console.error('Failed to delete contract:', err);
      setToastMessage(isArRef.current ? 'حدث خطأ في الحذف' : 'Error deleting contract');
    }
  }, []);

  const handleDeleteContractCard = useCallback((e: React.MouseEvent, c: InstallmentContract) => {
    e.stopPropagation();
    if (confirm(isArRef.current ? 'هل أنت متأكد من حذف هذا العقد والزبون؟' : 'Delete contract?')) {
      void handleDeleteContract(c.id);
    }
  }, [handleDeleteContract]);

  const handleMoveCustomer = useCallback(async (contractId: string, newListId: string, newListName: string) => {
    try {
      setContracts((prev) =>
        prev.map((c) => (c.id === contractId ? { ...c, listId: newListId, listName: newListName } : c))
      );
      await updateContractInFirestore(contractId, {
        listId: newListId,
        listName: newListName,
      });
      setSelectedContract((prev) =>
        prev && prev.id === contractId
          ? { ...prev, listId: newListId, listName: newListName }
          : prev
      );
      setToastMessage(isArRef.current ? `تم نقل الزبون إلى قائمة (${newListName}) بنجاح` : `Customer moved to ${newListName}`);
    } catch (err) {
      console.error('Failed to move customer:', err);
      setToastMessage(isArRef.current ? 'حدث خطأ أثناء نقل الزبون' : 'Error moving customer');
    }
  }, []);

  const handleToggleSelectContract = useCallback((contractId: string) => {
    setSelectedContractIds((prev) =>
      prev.includes(contractId) ? prev.filter((id) => id !== contractId) : [...prev, contractId]
    );
  }, []);

  const handleBulkMoveCustomers = useCallback(async (newListId: string, newListName: string) => {
    const targetIds = singleMoveContract ? [singleMoveContract.id] : [...selectedContractIds];
    if (targetIds.length === 0) return;

    setIsProcessingBulkContracts(true);
    try {
      const targetIdSet = new Set(targetIds);
      setContracts((prev) =>
        prev.map((c) => (targetIdSet.has(c.id) ? { ...c, listId: newListId, listName: newListName } : c))
      );
      setSelectedContract((prev) =>
        prev && targetIdSet.has(prev.id)
          ? { ...prev, listId: newListId, listName: newListName }
          : prev
      );

      for (const cid of targetIds) {
        await updateContractInFirestore(cid, {
          listId: newListId,
          listName: newListName,
        });
      }

      if (singleMoveContract) {
        setSingleMoveContract(null);
        setToastMessage(isArRef.current ? `تم نقل الزبون إلى قائمة (${newListName}) بنجاح` : `Customer moved to ${newListName}`);
      } else {
        setSelectedContractIds([]);
        setIsBulkMoveModalOpen(false);
        setToastMessage(
          isArRef.current
            ? `تم نقل (${targetIds.length}) زبون إلى قائمة (${newListName}) بنجاح`
            : `Moved ${targetIds.length} customers to ${newListName}`
        );
      }
    } catch (err) {
      console.error('Failed to bulk move customers:', err);
      setToastMessage(isArRef.current ? 'حدث خطأ أثناء نقل الزبائن' : 'Error moving customers');
    } finally {
      setIsProcessingBulkContracts(false);
    }
  }, [singleMoveContract, selectedContractIds]);

  const handleBulkDeleteCustomers = useCallback(async () => {
    const targetIds = [...selectedContractIds];
    if (targetIds.length === 0) return;

    setIsProcessingBulkContracts(true);
    try {
      const targetIdSet = new Set(targetIds);
      setContracts((prev) => prev.filter((c) => !targetIdSet.has(c.id)));
      setSelectedContract((prev) => (prev && targetIdSet.has(prev.id) ? null : prev));

      for (const cid of targetIds) {
        await deleteContractFromFirestore(cid);
      }

      setSelectedContractIds([]);
      setIsBulkDeleteConfirmOpen(false);
      setToastMessage(
        isArRef.current
          ? `تم حذف (${targetIds.length}) زبون بنجاح`
          : `Deleted ${targetIds.length} customers`
      );
    } catch (err) {
      console.error('Failed to bulk delete customers:', err);
      setToastMessage(isArRef.current ? 'حدث خطأ أثناء حذف الزبائن المحددين' : 'Error deleting selected customers');
    } finally {
      setIsProcessingBulkContracts(false);
    }
  }, [selectedContractIds]);

  // Inventory actions
  const handleAddInventoryItem = async (item: Omit<InventoryItem, 'id'>) => {
    try {
      const id = `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newItem = { ...item, id };
      setInventory((prev) => [...prev, newItem]);
      await addInventoryItemToFirestore(newItem);
      showToast(isAr ? 'تمت إضافة المادة الجديدة للمخزن بنجاح!' : 'Item added to inventory');
    } catch (err) {
      console.error('Error adding inventory item:', err);
    }
  };

  const handleUpdateInventoryItem = async (id: string, data: Partial<InventoryItem>) => {
    try {
      await updateInventoryItemInFirestore(id, data);
      showToast(isAr ? 'تم تحديث المادة بالمخزن' : 'Inventory item updated');
    } catch (err) {
      console.error('Error updating inventory item:', err);
    }
  };

  const handleDeleteInventoryItem = async (id: string) => {
    try {
      await deleteInventoryItemFromFirestore(id);
      showToast(isAr ? 'تم حذف المادة من المخزن' : 'Item removed from inventory');
    } catch (err) {
      console.error('Error deleting inventory item:', err);
    }
  };

  // Import contracts
  const handleImportContracts = async (imported: InstallmentContract[]) => {
    try {
      await replaceAllDataInFirestore(imported);
      showToast(isAr ? 'تم استيراد القائمة بنجاح!' : 'Dataset restored!');
    } catch (err) {
      console.error('Failed to import data:', err);
    }
  };

  // Non-destructive Excel / CSV import (appends customers + first payment dated today)
  const handleImportExcelRows = async ({
    rows,
    listId,
    listName,
  }: {
    rows: ParsedImportRow[];
    listId: string;
    listName: string;
  }) => {
    if (!isAdmin) {
      showToast(isAr ? 'عذراً، استيراد الملفات مخصص للمدير فقط' : 'Import is restricted to Admin only');
      return;
    }
    if (!rows || rows.length === 0) return;

    const todayDate = getLocalDateString();
    const nowIso = new Date().toISOString();
    const repName = effectiveRep?.name || currentRep?.name || 'المدير';
    const matchedList = customerLists.find(
      (l) => (listId && l.id === listId) || (listName && l.name === listName)
    );
    const resolvedFundId = matchedList?.fundId || funds[0]?.id || undefined;
    const batchStamp = Date.now();

    const newContracts: InstallmentContract[] = [];
    const newPayments: PaymentRecord[] = [];

    let nextRecNum = contracts.reduce((m, c) => Math.max(m, Number(c.recordNumber) || 0), 0) + 1;

    rows.forEach((row, idx) => {
      const randSuffix = Math.random().toString(36).substring(2, 7);
      const contractId = `contract_${batchStamp}_${idx}_${randSuffix}`;
      const paid = Math.max(0, Number(row.paidAmount) || 0);
      const totalPrice = Math.max(0, Number(row.totalPrice) || 0);
      const effectiveTotalPaid = totalPrice > 0 ? Math.min(totalPrice, paid) : paid;
      const remainingBalance = Math.max(0, totalPrice - paid);
      const status: 'active' | 'completed' = remainingBalance === 0 && totalPrice > 0 ? 'completed' : 'active';

      const contractObj: InstallmentContract = {
        id: contractId,
        recordNumber: nextRecNum++,
        customerName: row.customerName,
        customerPhone: row.customerPhone || '',
        customerAddress: '',
        itemName: row.itemName || '',
        itemQuantity: 1,
        purchasePrice: 0,
        listId: listId || undefined,
        listName: listName || undefined,
        totalPrice,
        advancePayment: 0,
        dailyInstallment: Math.max(0, Number(row.dailyInstallment) || 0),
        remainingBalance,
        totalPaid: effectiveTotalPaid,
        startDate: todayDate,
        lastPaymentDate: paid > 0 ? todayDate : undefined,
        status,
        repName,
        createdAt: new Date(batchStamp + idx).toISOString(),
        completedAt: status === 'completed' ? nowIso : null,
      };
      newContracts.push(contractObj);
      knownContractIdsRef.current.add(contractId);

      if (paid > 0) {
        const payId = `pay_${batchStamp}_${idx}_${randSuffix}`;
        const payObj: PaymentRecord = {
          id: payId,
          contractId,
          customerName: row.customerName,
          amountPaid: paid,
          amount: paid,
          paymentDate: todayDate,
          repName,
          note: 'دفعة أولى (استيراد ملف)',
          fundId: resolvedFundId,
          totalPaidSnapshot: effectiveTotalPaid,
          remainingBalanceSnapshot: remainingBalance,
          createdAt: nowIso,
        };
        newPayments.push(payObj);
        knownPaymentIdsRef.current.add(payId);
      }
    });

    // Update React state immediately so newly imported rows & today's payments appear right away
    setContracts((prev) => [...newContracts, ...prev]);
    if (newPayments.length > 0) {
      setPayments((prev) => [...newPayments, ...prev]);
      if (resolvedFundId) {
        const totalPaidSum = newPayments.reduce((s, p) => s + (Number(p.amountPaid) || 0), 0);
        setFunds((prev) =>
          prev.map((f) =>
            f.id === resolvedFundId ? { ...f, balance: (Number(f.balance) || 0) + totalPaidSum } : f
          )
        );
        const newFts: FundTransaction[] = newPayments.map((p) => ({
          id: `ft_pay_${p.id}`,
          fundId: resolvedFundId,
          type: 'installment',
          amount: p.amountPaid,
          note: `تسديد قسط زبون: ${p.customerName || ''}`,
          repName: p.repName || repName,
          createdAt: nowIso,
        }));
        setFundTransactions((prev) => [...newFts, ...prev]);
      }
    }

    const res = await importExcelContractsAndPayments(newContracts, newPayments);
    if (listId && selectedListId !== 'all' && selectedListId !== listId) {
      handleSelectListId(listId);
    }

    showToast(
      isAr
        ? res.syncedOnline
          ? `تم استيراد ${res.contractsCount} زبون وتسجيل ${res.paymentsCount} دفعة أولى بتاريخ اليوم بنجاح!`
          : `تم استيراد ${res.contractsCount} زبون محلياً وسيتم رفعهم تلقائياً فور توفر الإنترنت`
        : `Imported ${res.contractsCount} customers and ${res.paymentsCount} initial payments!`
    );
  };

  // Representative Management Handlers
  const handleAddRep = async (repData: Omit<SalesRepresentative, 'id'>) => {
    try {
      if (hasDuplicateName(reps, repData.name)) {
        showToast(isAr ? 'عذراً، اسم المندوب مسجل مسبقاً ولا يمكن تكراره' : 'Representative name already exists');
        return;
      }
      const id = `rep_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newRep = { ...repData, id };
      setReps((prev) => deduplicateEntitiesByName([...prev, newRep]));
      await addRepToFirestore(newRep);
      showToast(isAr ? 'تمت إضافة حساب المندوب بنجاح' : 'Representative added successfully');
    } catch (err: any) {
      console.error('Failed to add rep:', err);
      showToast(err?.message || (isAr ? 'فشل إضافة المندوب' : 'Failed to add representative'));
      throw err;
    }
  };

  const handleUpdateRep = async (id: string, repData: Partial<SalesRepresentative>) => {
    try {
      if (repData.name && hasDuplicateName(reps, repData.name, id)) {
        showToast(isAr ? 'عذراً، اسم المندوب مسجل مسبقاً ولا يمكن تكراره' : 'Representative name already exists');
        return;
      }
      const normalizedData = {
        ...repData,
        code: repData.code !== undefined ? normalizePin(repData.code) : undefined,
      };
      setReps((prev) => prev.map((r) => (r.id === id ? { ...r, ...normalizedData } : r)));
      await updateRepInFirestore(id, normalizedData);

      const targetRep = reps.find((r) => r.id === id);
      const isCurrentRepUpdated = currentRep && (currentRep.id === id || (targetRep && targetRep.name === currentRep.name));
      const isCodeChanged =
        normalizedData.code !== undefined &&
        currentRep &&
        normalizePin(normalizedData.code) !== normalizePin(currentRep.code || '1234');

      if (isCurrentRepUpdated) {
        if (isCodeChanged) {
          setIsPinUnlocked(false);
          setCurrentRep(null);
          try {
            localStorage.removeItem('sami_app_pin_unlocked');
            sessionStorage.removeItem('sami_app_pin_unlocked');
            localStorage.removeItem(REP_STORAGE_KEY);
            // Immediately store updated rep in cache with the new code
            updateLocalCacheItem('reps', { id, ...(targetRep || {}), ...normalizedData } as any);
          } catch (e) {
            // ignore
          }
          showToast(isAr ? 'تم تغيير الرمز السري بنجاح، تم تسجيل الخروج. يرجى الدخول بالرمز الجديد' : 'PIN updated! Log in with new PIN');
          return;
        } else {
          const updated = { ...currentRep, ...normalizedData };
          setCurrentRep(updated as SalesRepresentative);
          try {
            localStorage.setItem(REP_STORAGE_KEY, JSON.stringify(updated));
            updateLocalCacheItem('reps', updated as any);
          } catch (e) {
            // ignore
          }
        }
      }
      showToast(isAr ? 'تم تحديث حساب المندوب والصلاحيات' : 'Representative updated successfully');
    } catch (err: any) {
      console.error('Failed to update rep:', err);
      showToast(err?.message || (isAr ? 'فشل تحديث بيانات المندوب' : 'Failed to update representative'));
      throw err;
    }
  };

  const handleDeleteRep = async (id: string) => {
    try {
      const targetRep = reps.find((r) => r.id === id);
      setReps((prev) => prev.filter((r) => r.id !== id));
      await deleteRepFromFirestore(id);
      if (currentRep && (currentRep.id === id || (targetRep && targetRep.name === currentRep.name))) {
        setIsPinUnlocked(false);
        setCurrentRep(null);
        try {
          localStorage.removeItem('sami_app_pin_unlocked');
          sessionStorage.removeItem('sami_app_pin_unlocked');
          localStorage.removeItem(REP_STORAGE_KEY);
        } catch (e) {}
      }
      showToast(isAr ? 'تم حذف المندوب بنجاح' : 'Representative deleted successfully');
    } catch (err) {
      console.error('Failed to delete rep:', err);
      showToast(isAr ? 'فشل حذف المندوب' : 'Failed to delete representative');
      throw err;
    }
  };

  // Reset sample contracts
  const handleResetContracts = async () => {
    try {
      await replaceAllDataInFirestore(INITIAL_CONTRACTS);
      showToast(isAr ? 'تمت استعادة السجلات الافتراضية' : 'Sample contracts restored');
    } catch (err) {
      console.error('Failed to reset sample data:', err);
    }
  };

  // Sync and Overwrite Entire Active Database
  const handleSyncAndOverwriteDatabase = async () => {
    try {
      setIsSyncing(true);
      await syncAndOverwriteActiveDatabase({
        contracts,
        payments,
        inventory,
        reps,
        funds,
        lists: customerLists,
        employees,
      });
      setIsSyncing(false);
      showToast(
        isAr
          ? 'تمت مزامنة وتنظيف قاعدة البيانات بالكامل وحذف أي بيانات قديمة بنجاح'
          : 'Database synchronized and cleaned successfully'
      );
    } catch (err) {
      console.error('Failed to sync and overwrite database:', err);
      setIsSyncing(false);
      showToast(isAr ? 'حدث خطأ أثناء مزامنة قاعدة البيانات' : 'Failed to sync database');
    }
  };

  const handleDeleteAllCustomersAndPayments = async () => {
    try {
      await deleteAllCustomersAndPayments();
      setContracts([]);
      setPayments([]);
      showToast(isAr ? 'تم حذف جميع الزبائن والتسديدات بنجاح' : 'All customers and payments deleted successfully');
    } catch (err) {
      console.error('Failed to delete customers and payments:', err);
      showToast(isAr ? 'حدث خطأ أثناء الحذف' : 'Error deleting customers and payments');
    }
  };

  // Filter, Search Priority & Nearest-Customer Location Sorting Logic
  const filteredContractEntries = useMemo(() => {
    const trimmedQ = (deferredSearchQuery || '').trim();
    const hasSearch = trimmedQ.length > 0;

    const entries: Array<{
      contract: InstallmentContract;
      searchScore: number;
      distanceMeters: number | null;
      naturalNum: number | null;
    }> = [];

    for (const c of contractsWithLiveBalances) {
      // Representative list permission check: strictly respect allowedListIds for non-admin roles
      if (currentRep && currentRep.role !== 'admin' && currentRep.allowedListIds && currentRep.allowedListIds.includes('all') === false && currentRep.allowedListIds.length > 0) {
        if (!c.listId || !currentRep.allowedListIds.includes(c.listId)) {
          continue;
        }
      }

      if (selectedListId !== 'all') {
        const matchesListId = c.listId === selectedListId;
        const matchingListObj = customerLists.find((l) => l.id === selectedListId);
        const matchesListName = Boolean(matchingListObj && c.listName && c.listName.trim() === matchingListObj.name.trim());
        if (!matchesListId && !matchesListName) {
          continue;
        }
      }

      if (activeFilter === 'dueToday') {
        const paidTodayForContract = payments.some((p) => {
          if (p.paymentDate !== todayStr) return false;
          const pCid = p.contractId ? String(p.contractId).trim() : '';
          if (pCid) return pCid === String(c.id).trim();
          return Boolean(p.customerName && normalizeEntityName(p.customerName) === normalizeEntityName(c.customerName));
        });
        if (c.status === 'completed' || paidTodayForContract) {
          continue;
        }
      } else if (activeFilter === 'active') {
        if (c.status === 'completed') continue;
      } else if (activeFilter === 'completed') {
        if (c.status !== 'completed') continue;
      }

      let searchScore = 1;
      if (hasSearch) {
        searchScore = calculateCustomerSearchScore(c, trimmedQ);
        if (searchScore <= 0) {
          continue;
        }
      }

      let distanceMeters: number | null = null;
      if (userLocation) {
        const cLat = Number(c.latitude);
        const cLng = Number(c.longitude);
        if (Number.isFinite(cLat) && Number.isFinite(cLng) && cLat !== 0 && cLng !== 0) {
          distanceMeters = calculateDistanceMeters(userLocation.lat, userLocation.lng, cLat, cLng);
        }
      }

      const idMatch = c.id?.match(/karbala-1-(\d+)/);
      const naturalNum = idMatch ? parseInt(idMatch[1], 10) : null;

      entries.push({ contract: c, searchScore, distanceMeters, naturalNum });
    }

    entries.sort((a, b) => {
      // 1. Strict priority to search relevance whenever a search query is active
      if (hasSearch && b.searchScore !== a.searchScore) {
        return b.searchScore - a.searchScore;
      }

      // 2. When not searching (or as tie-breaker): nearest customer first based on GPS location
      if (userLocation) {
        const aHasDist = a.distanceMeters !== null;
        const bHasDist = b.distanceMeters !== null;
        if (aHasDist && bHasDist && a.distanceMeters !== b.distanceMeters) {
          return (a.distanceMeters as number) - (b.distanceMeters as number);
        }
        if (aHasDist !== bHasDist) {
          return aHasDist ? -1 : 1;
        }
      }

      // 3. Fallback to natural numerical order (karbala-1-1, karbala-1-2, ...) or list-ordered recordNumber
      if (a.naturalNum !== null && b.naturalNum !== null) {
        return a.naturalNum - b.naturalNum;
      }
      const recA = a.contract.recordNumber ?? 999999;
      const recB = b.contract.recordNumber ?? 999999;
      if (recA !== recB) {
        return recA - recB;
      }
      return 0;
    });

    return entries;
  }, [contractsWithLiveBalances, deferredSearchQuery, activeFilter, selectedListId, customerLists, payments, todayStr, currentRep, userLocation]);

  const filteredContracts = useMemo(
    () => filteredContractEntries.map((entry) => entry.contract),
    [filteredContractEntries]
  );

  const customerTableTotals = useMemo(() => {
    let totalPrice = 0;
    let totalReceived = 0;
    let totalRemaining = 0;
    for (const { contract } of filteredContractEntries) {
      const price = Number(contract.totalPrice || 0);
      const rawPaid = Number(contract.advancePayment || 0) + Number(contract.totalPaid || 0);
      const paid = price > 0 ? Math.min(price, rawPaid) : rawPaid;
      const remaining = Number(contract.remainingBalance || 0);
      totalPrice += price;
      totalReceived += paid;
      totalRemaining += remaining;
    }
    return { totalPrice, totalReceived, totalRemaining };
  }, [filteredContractEntries]);

  useEffect(() => {
    if (showSplash || !isPinUnlocked || !currentRep) return;
    if (activeTab !== 'customers' && activeTab !== 'home') return;
    const tableEl = customersTableRef.current;
    if (!tableEl) return;
    const updateWidth = () => {
      const w = tableEl.offsetWidth;
      if (w > 0) setCustomersTotalsWidth(w);
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(tableEl);
    if (customersTableScrollRef.current) ro.observe(customersTableScrollRef.current);
    return () => ro.disconnect();
  }, [
    showSplash,
    isPinUnlocked,
    activeTab,
    filteredContractEntries.length,
    isDesktopSidebarOpen,
    selectedContractIds.length,
    currentRep?.id,
    currentRep?.role,
    currentRep?.canDelete,
    currentRep?.canMoveCustomer,
  ]);

  // Funds Management Handlers
  const handleAddFund = async (fund: Omit<CashFund, 'id'>) => {
    try {
      if (hasDuplicateName(funds, fund.name)) {
        showToast(isAr ? 'عذراً، اسم الصندوق مسجل مسبقاً ولا يمكن تكراره' : 'Fund name already exists');
        return;
      }
      const id = `fund_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newFund = { ...fund, id, createdAt: new Date().toISOString() };
      setFunds((prev) => deduplicateEntitiesByName([...prev, newFund]));
      await addFundToFirestore(newFund);
      showToast(isAr ? 'تمت إضافة الصندوق الخزني بنجاح' : 'Cash fund added successfully');
    } catch (err: any) {
      console.error('Failed to add fund:', err);
      showToast(err?.message || (isAr ? 'فشل إضافة الصندوق' : 'Failed to add fund'));
    }
  };

  const handleUpdateFund = async (id: string, data: Partial<CashFund>) => {
    try {
      if (data.name && hasDuplicateName(funds, data.name, id)) {
        showToast(isAr ? 'عذراً، اسم الصندوق مسجل مسبقاً ولا يمكن تكراره' : 'Fund name already exists');
        return;
      }
      setFunds((prev) => prev.map((f) => (f.id === id ? { ...f, ...data } : f)));
      await updateFundInFirestore(id, data);
      showToast(isAr ? 'تم تحديث بيانات الصندوق' : 'Cash fund updated');
    } catch (err: any) {
      console.error('Failed to update fund:', err);
      showToast(err?.message || (isAr ? 'فشل تحديث بيانات الصندوق' : 'Failed to update fund'));
    }
  };

  const handleDeleteFund = async (id: string) => {
    try {
      setFunds((prev) => prev.filter((f) => f.id !== id));
      await deleteFundFromFirestore(id);
      showToast(isAr ? 'تم حذف الصندوق بنجاح' : 'Fund deleted');
    } catch (err) {
      console.error('Failed to delete fund:', err);
      showToast(isAr ? 'فشل حذف الصندوق' : 'Failed to delete fund');
    }
  };

  const handleAddDepositOrWithdrawal = async (
    fundId: string,
    type: 'deposit' | 'withdraw' | 'expense',
    amount: number,
    note?: string
  ) => {
    try {
      const isDeduction = type === 'withdraw' || type === 'expense';
      const delta = isDeduction ? -amount : amount;

      // Optimistic update for funds
      setFunds((prev) =>
        prev.map((f) => (f.id === fundId ? { ...f, balance: (Number(f.balance) || 0) + delta } : f))
      );

      await addDepositOrWithdrawalToFund(fundId, type, amount, currentRep?.name || '', note);
      showToast(
        type === 'deposit'
          ? isAr ? `تم إيداع مبلغ ${amount.toLocaleString('en-US')} د.ع بالصندوق` : 'Deposit success'
          : isAr ? `تم سحب مبلغ ${amount.toLocaleString('en-US')} د.ع من الصندوق` : 'Withdraw success'
      );
    } catch (err) {
      console.error('Failed deposit/withdraw:', err);
      showToast(isAr ? 'حدث خطأ في العملية' : 'Transaction error');
    }
  };

  const handleTransferBetweenFunds = async (
    sourceFundId: string,
    targetFundId: string,
    amount: number,
    note?: string
  ) => {
    try {
      // Optimistic update for both funds
      setFunds((prev) =>
        prev.map((f) => {
          if (f.id === sourceFundId) return { ...f, balance: (Number(f.balance) || 0) - amount };
          if (f.id === targetFundId) return { ...f, balance: (Number(f.balance) || 0) + amount };
          return f;
        })
      );

      await transferBetweenFunds(sourceFundId, targetFundId, amount, currentRep?.name || '', note);
      showToast(isAr ? `تم تحويل مبلغ ${amount.toLocaleString('en-US')} د.ع بين الصندوقين بنجاح` : 'Transfer success');
    } catch (err) {
      console.error('Failed transfer:', err);
      showToast(isAr ? 'حدث خطأ أثناء التحويل' : 'Transfer error');
    }
  };

  const handleDeleteFundTransaction = async (tx: FundTransaction) => {
    try {
      const amount = Number(tx.amount) || 0;
      // Optimistic balance adjustments
      setFunds((prev) =>
        prev.map((f) => {
          if (tx.type === 'transfer') {
            if (f.id === tx.fundId) return { ...f, balance: (Number(f.balance) || 0) + amount };
            if (f.id === tx.targetFundId) return { ...f, balance: (Number(f.balance) || 0) - amount };
          } else if (tx.type === 'withdraw' || tx.type === 'expense' || tx.type === 'employee_loan') {
            if (f.id === tx.fundId) return { ...f, balance: (Number(f.balance) || 0) + amount };
          } else if (tx.type === 'deposit' || tx.type === 'employee_repay') {
            if (f.id === tx.fundId) return { ...f, balance: (Number(f.balance) || 0) - amount };
          }
          return f;
        })
      );
      setFundTransactions((prev) => prev.filter((t) => t.id !== tx.id));

      await deleteFundTransactionFromFirestore(tx.id);
      showToast(isAr ? 'تم حذف الحركة وتعديل أرصدة الصناديق بنجاح' : 'Transaction deleted and balances adjusted');
    } catch (err) {
      console.error('Failed to delete fund transaction:', err);
      showToast(isAr ? 'حدث خطأ أثناء حذف الحركة' : 'Failed to delete transaction');
    }
  };

  const handleUpdateFundTransaction = async (tx: FundTransaction, newAmount: number, newNote: string) => {
    try {
      const oldAmount = Number(tx.amount) || 0;
      const diff = newAmount - oldAmount;

      if (diff !== 0) {
        setFunds((prev) =>
          prev.map((f) => {
            if (tx.type === 'transfer') {
              if (f.id === tx.fundId) return { ...f, balance: (Number(f.balance) || 0) - diff };
              if (f.id === tx.targetFundId) return { ...f, balance: (Number(f.balance) || 0) + diff };
            } else if (tx.type === 'withdraw' || tx.type === 'expense' || tx.type === 'employee_loan') {
              if (f.id === tx.fundId) return { ...f, balance: (Number(f.balance) || 0) - diff };
            } else if (tx.type === 'deposit' || tx.type === 'employee_repay') {
              if (f.id === tx.fundId) return { ...f, balance: (Number(f.balance) || 0) + diff };
            }
            return f;
          })
        );
      }
      setFundTransactions((prev) =>
        prev.map((t) => (t.id === tx.id ? { ...t, amount: newAmount, note: newNote } : t))
      );

      await updateFundTransactionInFirestore(tx.id, { amount: newAmount, note: newNote });
      showToast(isAr ? 'تم تعديل الحركة وتحديث الأرصدة بنجاح' : 'Transaction updated and balances adjusted');
    } catch (err) {
      console.error('Failed to update fund transaction:', err);
      showToast(isAr ? 'حدث خطأ أثناء تعديل الحركة' : 'Failed to update transaction');
    }
  };

  // Customer List Handlers
  const handleAddList = async (list: Omit<CustomerList, 'id'>) => {
    try {
      if (hasDuplicateName(customerLists, list.name)) {
        showToast(isAr ? 'عذراً، اسم القائمة مسجل مسبقاً ولا يمكن تكراره' : 'List name already exists');
        return;
      }
      const id = `list_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newList = { ...list, id, createdAt: new Date().toISOString() };
      setCustomerLists((prev) => deduplicateEntitiesByName([...prev, newList]));
      await addCustomerListToFirestore(newList);
      showToast(isAr ? 'تمت إضافة قائمة الزبائن بنجاح' : 'Customer list created');
    } catch (err: any) {
      console.error('Failed to add list:', err);
      showToast(err?.message || (isAr ? 'فشل إضافة القائمة' : 'Failed to add list'));
    }
  };

  const handleUpdateList = async (id: string, data: Partial<CustomerList>) => {
    try {
      if (data.name && hasDuplicateName(customerLists, data.name, id)) {
        showToast(isAr ? 'عذراً، اسم القائمة مسجل مسبقاً ولا يمكن تكراره' : 'List name already exists');
        return;
      }
      setCustomerLists((prev) =>
        prev.map((l) =>
          l.id === id
            ? {
                ...l,
                ...data,
                receiptTemplate:
                  (data as any).receiptTemplate ||
                  (data as any).receipt_template ||
                  l.receiptTemplate ||
                  (l as any).receipt_template ||
                  'template_1',
              }
            : l
        )
      );
      await updateCustomerListInFirestore(id, data);
      showToast(isAr ? 'تم تحديث بيانات القائمة' : 'Customer list updated');
    } catch (err: any) {
      console.error('Failed to update list:', err);
      showToast(err?.message || (isAr ? 'فشل تحديث القائمة' : 'Failed to update list'));
    }
  };

  const handleReorderFunds = async (orderedIds: string[]) => {
    try {
      setFunds((prev) => {
        const idMap = new Map(prev.map((f) => [f.id, f]));
        const reordered: CashFund[] = [];
        orderedIds.forEach((id, idx) => {
          const item = idMap.get(id);
          if (item) {
            reordered.push({ ...item, orderIndex: idx });
            idMap.delete(id);
          }
        });
        idMap.forEach((item) => {
          reordered.push({ ...item, orderIndex: reordered.length });
        });
        return reordered;
      });
      await reorderFundsInDatabase(orderedIds);
    } catch (err) {
      console.error('Failed to reorder funds:', err);
    }
  };

  const handleReorderLists = async (orderedIds: string[]) => {
    try {
      setCustomerLists((prev) => {
        const idMap = new Map(prev.map((l) => [l.id, l]));
        const reordered: CustomerList[] = [];
        orderedIds.forEach((id, idx) => {
          const item = idMap.get(id);
          if (item) {
            reordered.push({ ...item, orderIndex: idx });
            idMap.delete(id);
          }
        });
        idMap.forEach((item) => {
          reordered.push({ ...item, orderIndex: reordered.length });
        });
        return reordered;
      });
      await reorderCustomerListsInDatabase(orderedIds);
    } catch (err) {
      console.error('Failed to reorder customer lists:', err);
    }
  };

  const handleRecalculateFundBalances = async () => {
    try {
      await flushPendingQueue().catch(() => {});
      const res = await fetchWithFallback('/api/funds/recalculate', { method: 'POST' }, 15000);
      if (res.ok) {
        const data = await res.json();
        if (data.funds && Array.isArray(data.funds)) {
          const sorted = [...data.funds].sort(compareEntitiesByOrder);
          const deduped = deduplicateEntitiesByName(sorted);
          setFunds(deduped);
          setLocalCache('funds', deduped);
        }
      }
      await forceRefreshAllDataFromPostgres();
      showToast(isAr ? 'تم تدقيق وحساب أرصدة الصناديق بنجاح ومطابقتها مع كافة التسديدات' : 'Fund balances recalculated and matched with payments');
    } catch (err: any) {
      console.error('Failed to recalculate balances:', err);
      showToast(isAr ? 'فشل تدقيق الأرصدة' : 'Failed to recalculate balances');
    }
  };

  const handleDeleteList = async (id: string, fundId?: string) => {
    try {
      // 1. Delete associated debts/contracts if any
      const listContracts = contracts.filter((c) => c.listId === id);
      if (listContracts.length > 0) {
        setContracts((prev) => prev.filter((c) => c.listId !== id));
        for (const c of listContracts) {
          await deleteContractFromFirestore(c.id);
        }
      }

      // 2. Delete customer list
      setCustomerLists((prev) => prev.filter((l) => l.id !== id));
      await deleteCustomerListFromFirestore(id);

      // 3. Delete linked fund if specified
      let fundDeleted = false;
      if (fundId) {
        setFunds((prev) => prev.filter((f) => f.id !== fundId));
        await deleteFundFromFirestore(fundId);
        fundDeleted = true;
      }

      showToast(
        isAr
          ? fundDeleted
            ? 'تم حذف القائمة والديون والصندوق المربوط بها بنجاح'
            : 'تم حذف القائمة والديون بنجاح'
          : fundDeleted
          ? 'List, debts, and linked fund deleted'
          : 'List and associated debts deleted'
      );
    } catch (err) {
      console.error('Failed to delete list:', err);
      showToast(isAr ? 'فشل حذف القائمة' : 'Failed to delete list');
    }
  };

  // Employees Handlers
  const handleAddEmployee = async (employee: Omit<Employee, 'id'>) => {
    try {
      if (hasDuplicateName(employees, employee.name)) {
        showToast(isAr ? 'عذراً، اسم الموظف مسجل مسبقاً ولا يمكن تكراره' : 'Employee name already exists');
        return;
      }
      const id = `emp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const newEmp = { ...employee, id, createdAt: new Date().toISOString() };
      setEmployees((prev) => deduplicateEntitiesByName([...prev, newEmp]));
      await addEmployeeToFirestore(newEmp);
      showToast(isAr ? 'تمت إضافة حساب الموظف بنجاح' : 'Employee added');
    } catch (err: any) {
      console.error('Failed to add employee:', err);
      showToast(err?.message || (isAr ? 'فشل إضافة الموظف' : 'Failed to add employee'));
    }
  };

  const handleUpdateEmployee = async (id: string, data: Partial<Employee>) => {
    try {
      if (data.name && hasDuplicateName(employees, data.name, id)) {
        showToast(isAr ? 'عذراً، اسم الموظف مسجل مسبقاً ولا يمكن تكراره' : 'Employee name already exists');
        return;
      }
      await updateEmployeeInFirestore(id, data);
      showToast(isAr ? 'تم تحديث بيانات الموظف' : 'Employee updated');
    } catch (err: any) {
      console.error('Failed to update employee:', err);
      showToast(err?.message || (isAr ? 'فشل تحديث بيانات الموظف' : 'Failed to update employee'));
    }
  };

  const handleDeleteEmployee = async (id: string) => {
    try {
      await deleteEmployeeFromFirestore(id);
      showToast(isAr ? 'تم حذف حساب الموظف' : 'Employee deleted');
    } catch (err) {
      console.error('Failed to delete employee:', err);
    }
  };

  const handleDeleteAllEmployees = async () => {
    try {
      setEmployees([]);
      setEmployeeTransactions([]);
      await deleteAllEmployees();
      showToast(isAr ? 'تم تصفير وحذف جميع الموظفين وسجلاتهم الأوفلاين والسيرفر بنجاح' : 'All employees wiped successfully');
    } catch (err) {
      console.error('Failed to delete all employees:', err);
      showToast(isAr ? 'حدث خطأ أثناء حذف الموظفين' : 'Failed to delete all employees');
    }
  };

  const handleProcessEmployeeDebt = async (
    employee: Employee,
    fundId: string,
    type: 'loan' | 'repay',
    amount: number,
    note?: string
  ) => {
    if (currentRep && currentRep.role !== 'admin') {
      showToast(isAr ? 'عفواً، إضافة الديون وسدادها مخصص للمدير حصراً' : 'Only admin can process debt transactions');
      return;
    }

    if (fundId && type === 'loan') {
      const targetFund = funds.find((f) => f.id === fundId);
      const fundBal = Number(targetFund?.balance) || 0;
      if (amount > fundBal) {
        showToast(
          isAr
            ? `عذراً، رصيد الصندوق المحدد (${targetFund?.name || 'الصندوق'}: ${fundBal.toLocaleString('en-US')} د.ع) غير كافٍ لصرف هذا الدين!`
            : `Insufficient fund balance (${fundBal.toLocaleString('en-US')} IQD)!`
        );
        return;
      }
    }

    try {
      const now = new Date().toISOString();
      const tempId = `tx_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const empName = employee.name || 'الموظف';
      const optimisticTx: EmployeeTransaction = {
        id: tempId,
        employeeId: employee.id,
        employeeName: empName,
        fundId,
        type,
        amount,
        date: now,
        recordedBy: currentRep?.name || 'الإدارة',
        note: note || (type === 'loan' ? 'سلفة / دين' : 'تسديد دين'),
        createdAt: now,
      };

      // 1. Optimistically append to employeeTransactions
      setEmployeeTransactions((prev) => [optimisticTx, ...prev]);

      // 2. Optimistically update employee debtBalance
      setEmployees((prev) => {
        const found = prev.some((e) => e.id === employee.id || (e.name || '').trim().toLowerCase() === (empName || '').trim().toLowerCase());
        if (found) {
          return prev.map((e) => {
            if (e.id === employee.id || (e.name || '').trim().toLowerCase() === (empName || '').trim().toLowerCase()) {
              const prevDebt = Number(e.debtBalance ?? e.totalDebt ?? 0);
              const newDebt = type === 'loan' ? prevDebt + amount : Math.max(0, prevDebt - amount);
              return { ...e, debtBalance: newDebt, totalDebt: newDebt };
            }
            return e;
          });
        } else {
          const newDebt = type === 'loan' ? amount : 0;
          return [
            ...prev,
            {
              ...employee,
              debtBalance: newDebt,
              totalDebt: newDebt,
              createdAt: now,
            },
          ];
        }
      });

      // 3. Optimistically update cash fund balance (loan: decreases, repay: increases)
      if (fundId) {
        setFunds((prev) =>
          prev.map((f) => {
            if (f.id === fundId) {
              const currentBal = Number(f.balance) || 0;
              const newBal = type === 'loan' ? Math.max(0, currentBal - amount) : currentBal + amount;
              return { ...f, balance: newBal };
            }
            return f;
          })
        );
      }

      // 4. Add operation to Fund Transactions (حركات الصندوق)
      const ftId = `ft_emp_${tempId}`;
      const ftNote = type === 'loan'
        ? `دين / سلفة للموظف (${empName})${note ? ` - ${note}` : ''}`
        : `راجع دين / تسديد من الموظف (${empName})${note ? ` - ${note}` : ''}`;
      const newFt: FundTransaction = {
        id: ftId,
        fundId,
        type: type === 'loan' ? 'employee_loan' : 'employee_repay',
        amount,
        note: ftNote,
        repName: currentRep?.name || empName,
        createdAt: now,
      };
      setFundTransactions((prev) => [newFt, ...prev]);

      knownEmpTxIdsRef.current.add(tempId);
      await processEmployeeDebtTransaction(optimisticTx);

      const normAr = (s?: string) =>
        String(s || '').trim().toLowerCase().replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي');
      const isAccountOwner = Boolean(
        currentRep &&
        ((empName && currentRep.name && normAr(empName) === normAr(currentRep.name)) ||
          employee.id === currentRep.id ||
          employee.id === `rep-emp-${currentRep.id}` ||
          employee.id === `rep_${currentRep.id}` ||
          (employee.repId && employee.repId === currentRep.id))
      );
      if (isAccountOwner) {
        const amtFmt = Number(amount || 0).toLocaleString('en-US');
        if (type === 'loan') {
          showBrowserNotification(
            isAr ? '💸 إشعار دين جديد' : '💸 New Debt Recorded',
            isAr
              ? `تم تسجيل دين بمبلغ (${amtFmt} د.ع) على "${empName}"${note ? ` (${note})` : ''} بواسطة ${currentRep?.name || 'الإدارة'}`
              : `New loan/debt of (${amtFmt} IQD) recorded for "${empName}"`,
            { tag: `emp_debt_${optimisticTx.id}` }
          );
        } else {
          showBrowserNotification(
            isAr ? '💵 إشعار راجع دين' : '💵 Debt Repayment Recorded',
            isAr
              ? `تم تسجيل راجع دين بمبلغ (${amtFmt} د.ع) من "${empName}"${note ? ` (${note})` : ''} بواسطة ${currentRep?.name || 'الإدارة'}`
              : `Repayment of (${amtFmt} IQD) recorded from "${empName}"`,
            { tag: `emp_repay_${optimisticTx.id}` }
          );
        }
      }

      showToast(
        type === 'loan'
          ? isAr ? `تم تسجيل سحبة دين ${amount.toLocaleString('en-US')} د.ع للموظف ${empName}` : 'Loan recorded'
          : isAr ? `تم تسجيل سداد مبلغ ${amount.toLocaleString('en-US')} د.ع من الموظف ${empName}` : 'Repay recorded'
      );
    } catch (err) {
      console.error('Failed debt tx:', err);
      showToast(isAr ? 'حدث خطأ في عملية الدين' : 'Debt transaction error');
    }
  };

  const handleDeleteEmployeeTransaction = async (tx: EmployeeTransaction, employee: Employee) => {
    try {
      // Optimistically remove from transactions
      setEmployeeTransactions((prev) => prev.filter((t) => t.id !== tx.id));

      // Optimistically revert employee debtBalance
      setEmployees((prev) =>
        prev.map((e) => {
          if (e.id === employee.id || (e.name || '').trim().toLowerCase() === (employee?.name || '').trim().toLowerCase()) {
            const prevDebt = Number(e.debtBalance ?? e.totalDebt ?? 0);
            const newDebt = tx.type === 'loan' ? Math.max(0, prevDebt - tx.amount) : prevDebt + tx.amount;
            return { ...e, debtBalance: newDebt, totalDebt: newDebt };
          }
          return e;
        })
      );

      // Optimistically revert fund balance (حذف الدين يزداد رصيد الصندوق، حذف الراجع ينقص رصيد الصندوق)
      if (tx.fundId) {
        setFunds((prev) =>
          prev.map((f) => {
            if (f.id === tx.fundId) {
              const currentBal = Number(f.balance) || 0;
              const newBal = tx.type === 'loan' ? currentBal + tx.amount : Math.max(0, currentBal - tx.amount);
              return { ...f, balance: newBal };
            }
            return f;
          })
        );
      }

      // Remove linked fund transaction from local state
      const targetFtId = `ft_emp_${tx.id}`;
      const targetFtIdAlt = `ft_emptx_${tx.id}`;
      setFundTransactions((prev) => prev.filter((ft) => ft.id !== targetFtId && ft.id !== targetFtIdAlt && ft.id !== tx.id));

      await deleteEmployeeDebtTransaction(tx, employee);
      showToast(isAr ? 'تم حذف حركة الدين وتعديل حركة ورصيد الصندوق بنجاح' : 'Debt transaction and fund movements deleted');
    } catch (err) {
      console.error('Failed to delete debt tx:', err);
      showToast(isAr ? 'حدث خطأ أثناء حذف حركة الدين' : 'Error deleting debt transaction');
    }
  };

  const handleUpdateEmployeeTransaction = async (
    tx: EmployeeTransaction,
    employee: Employee,
    newAmount: number,
    newNote: string
  ) => {
    try {
      const diff = newAmount - tx.amount;

      // Optimistically update transaction in local state
      setEmployeeTransactions((prev) =>
        prev.map((t) => (t.id === tx.id ? { ...t, amount: newAmount, note: newNote, notes: newNote } : t))
      );

      // Optimistically update employee debtBalance
      setEmployees((prev) =>
        prev.map((e) => {
          if (e.id === employee.id || (e.name || '').trim().toLowerCase() === (employee?.name || '').trim().toLowerCase()) {
            const prevDebt = Number(e.debtBalance ?? e.totalDebt ?? 0);
            const newDebt = tx.type === 'loan' ? Math.max(0, prevDebt + diff) : Math.max(0, prevDebt - diff);
            return { ...e, debtBalance: newDebt, totalDebt: newDebt };
          }
          return e;
        })
      );

      // Optimistically update fund balance (loan decreases by diff, repay increases by diff)
      if (tx.fundId) {
        setFunds((prev) =>
          prev.map((f) => {
            if (f.id === tx.fundId) {
              const currentBal = Number(f.balance) || 0;
              const newBal = tx.type === 'loan' ? Math.max(0, currentBal - diff) : currentBal + diff;
              return { ...f, balance: newBal };
            }
            return f;
          })
        );
      }

      // Update linked fund transaction in local state
      const targetFtId = `ft_emp_${tx.id}`;
      const targetFtIdAlt = `ft_emptx_${tx.id}`;
      const empName = employee.name || 'الموظف';
      const ftNote = tx.type === 'loan'
        ? `دين / سلفة للموظف (${empName})${newNote ? ` - ${newNote}` : ''}`
        : `راجع دين / تسديد من الموظف (${empName})${newNote ? ` - ${newNote}` : ''}`;

      setFundTransactions((prev) =>
        prev.map((ft) => {
          if (ft.id === targetFtId || ft.id === targetFtIdAlt || ft.id === tx.id) {
            return { ...ft, amount: newAmount, note: ftNote };
          }
          return ft;
        })
      );

      await updateEmployeeDebtTransaction(tx, employee, newAmount, newNote);
      showToast(isAr ? 'تم تعديل حركة الدين وحركة الصندوق بنجاح' : 'Debt transaction updated');
    } catch (err) {
      console.error('Failed to update debt tx:', err);
      showToast(isAr ? 'حدث خطأ أثناء تعديل حركة الدين' : 'Error updating debt transaction');
    }
  };

  const handleSyncDebtBalances = async () => {
    try {
      const count = await syncAllEmployeesDebtBalances();
      showToast(
        isAr
          ? `تم تحديث ومطابقة أرصدة الديون لجميع الموظفين والمندوبين بنجاح (${count} موظف/مندوب)`
          : `Debt balances synchronized successfully (${count} updated)`
      );
    } catch (err) {
      console.error('Failed to sync debt balances:', err);
      showToast(
        isAr ? 'حدث خطأ أثناء تحديث أرصدة الديون' : 'Error synchronizing debt balances'
      );
    }
  };

  const handleResolveConflict = async (conflict: PaymentConflictRecord) => {
    if (currentRep && currentRep.role !== 'admin' && currentRep.role !== 'supervisor') {
      showToast(isAr ? 'عفواً، صلاحية التصفية والتعديل للمدير حصراً' : 'Only admin/supervisor can settle conflicts');
      return;
    }

    try {
      const conflictCid = conflict.contractId ? String(conflict.contractId).trim() : '';
      const contract =
        (conflictCid
          ? (contractsWithLiveBalances.find((c) => c.id === conflictCid) || contracts.find((c) => c.id === conflictCid))
          : undefined) ||
        contractsWithLiveBalances.find((c) => normalizeEntityName(c.customerName) === normalizeEntityName(conflict.customerName)) ||
        contracts.find((c) => normalizeEntityName(c.customerName) === normalizeEntityName(conflict.customerName));

      if (!contract) {
        showToast(isAr ? 'عفواً، لم يتم العثور على عقد الزبون المرتبط بهذا التعارض' : 'Customer contract not found for this conflict');
        return;
      }

      const netFinanced = Math.max(0, (Number(contract.totalPrice) || 0) - (Number(contract.advancePayment) || 0));
      const contractIdTrim = String(contract.id || '').trim();
      const currentContractPayments = payments.filter((p) => {
        const pCid = p.contractId ? String(p.contractId).trim() : '';
        if (pCid) return pCid === contractIdTrim;
        return Boolean(p.customerName && normalizeEntityName(p.customerName) === normalizeEntityName(contract.customerName));
      });
      const currentPaidSum = currentContractPayments.reduce((s, p) => s + (Number(p.amountPaid ?? p.amount ?? (p as any).amount_paid) || 0), 0);
      const trueRemaining = Math.max(0, netFinanced - currentPaidSum);

      const attemptedAmt = Number(conflict.attemptedAmount) || 0;
      const acceptedAmount = typeof conflict.acceptedAmount === 'number'
        ? conflict.acceptedAmount
        : Math.min(trueRemaining, attemptedAmt);
      const excessAmount = typeof conflict.excessAmount === 'number'
        ? conflict.excessAmount
        : Math.max(0, attemptedAmt - acceptedAmount);

      // 1. If acceptedAmount > 0, create the PaymentRecord for the customer so totalPaid increases & remainingBalance becomes 0
      if (acceptedAmount > 0) {
        const newTotalPaid = currentPaidSum + acceptedAmount;
        const newRemaining = Math.max(0, netFinanced - newTotalPaid);
        const newStatus = newRemaining === 0 ? 'completed' : 'active';
        const completedAtVal = newStatus === 'completed' ? (contract.completedAt || new Date().toISOString()) : undefined;

        const newPaymentId = generateUniqueId('pay');
        const newPaymentRecord: PaymentRecord = {
          id: newPaymentId,
          contractId: contract.id,
          customerName: contract.customerName,
          amountPaid: acceptedAmount,
          paymentDate: conflict.paymentDate || todayStr,
          repName: conflict.repName,
          note: conflict.note
            ? `${conflict.note} (تسوية تعارض - قبول ${acceptedAmount.toLocaleString('en-US')} د.ع وإرجاع ${excessAmount.toLocaleString('en-US')} د.ع راجع للزبون)`
            : `تسوية تعارض - قبول ${acceptedAmount.toLocaleString('en-US')} د.ع وإرجاع ${excessAmount.toLocaleString('en-US')} د.ع راجع للزبون`,
          fundId: contract.listId || null,
          totalPaidSnapshot: newTotalPaid,
          remainingBalanceSnapshot: newRemaining,
          createdAt: new Date().toISOString(),
        };

        setPayments((prev) => [newPaymentRecord, ...prev]);

        // Update contract in state

        setContracts((prev) =>
          prev.map((c) =>
            c.id === contract.id
              ? {
                  ...c,
                  totalPaid: newTotalPaid,
                  remainingBalance: newRemaining,
                  status: newStatus,
                  completedAt: completedAtVal,
                }
              : c
          )
        );

        try {
          await addPaymentToFirestore(newPaymentRecord, contract, {
            receiptNumber: `REC-${Date.now().toString().slice(-6)}`,
            customerName: contract.customerName,
            customerPhone: contract.customerPhone,
            itemName: contract.itemName,
            amountPaid: acceptedAmount,
            amountInWords: '',
            remainingBalance: newRemaining,
            totalPrice: contract.totalPrice,
            advancePayment: contract.advancePayment,
            dailyInstallment: contract.dailyInstallment,
            totalPaid: newTotalPaid,
            paymentDate: conflict.paymentDate || todayStr,
            paymentTime: new Date().toLocaleTimeString('en-US'),
            repName: conflict.repName,
            contractId: contract.id,
            listName: contract.listName,
          });
        } catch (payErr) {
          console.warn('Error saving accepted payment to database:', payErr);
        }
      }

      // 2. Mark conflict as resolved
      const resolvedConflict: PaymentConflictRecord = {
        ...conflict,
        status: 'resolved',
        acceptedAmount,
        excessAmount,
        resolvedBy: currentRep?.name || 'المدير',
        resolvedAt: new Date().toISOString(),
        resolutionNote: `تمت التسوية: قبول ${acceptedAmount.toLocaleString('en-US')} د.ع وقيد ${excessAmount.toLocaleString('en-US')} د.ع راجع للزبون`,
      };

      setPaymentConflicts((prev) =>
        prev.map((c) => (c.id === conflict.id ? resolvedConflict : c))
      );

      await resolvePaymentConflictInFirestore(conflict.id, resolvedConflict);

      playNotificationSound();
      showToast(
        isAr
          ? `تمت تسوية حساب الزبون "${contract.customerName}" بنجاح! تم اعتماد (${acceptedAmount.toLocaleString('en-US')} د.ع) وتصفير الحساب، وقيد (${excessAmount.toLocaleString('en-US')} د.ع) راجع للزبون بحوزة ${conflict.repName}`
          : `Settled successfully: Accepted ${acceptedAmount} IQD, refund ${excessAmount} IQD`
      );
    } catch (err: any) {
      console.error('Error resolving payment conflict:', err);
      showToast(isAr ? `حدث خطأ أثناء التصفية: ${err?.message || err}` : `Error settling conflict: ${err?.message || err}`);
    }
  };

  const handleSettleExcessPayment = async (contractId: string, customerName?: string) => {
    if (currentRep && currentRep.role !== 'admin' && currentRep.role !== 'supervisor') {
      showToast(isAr ? 'عفواً، صلاحية التسوية والتعديل للمدير حصراً' : 'Only admin/supervisor can settle payments');
      return;
    }

    try {
      const targetCid = contractId ? String(contractId).trim() : '';
      const targetContract =
        (targetCid ? contractsWithLiveBalances.find((c) => c.id === targetCid) : undefined) ||
        (customerName
          ? contractsWithLiveBalances.find((c) => normalizeEntityName(c.customerName) === normalizeEntityName(customerName))
          : undefined);

      if (!targetContract) {
        showToast(isAr ? 'لم يتم العثور على عقد الزبون' : 'Customer contract not found');
        return;
      }

      // Check if there is a pending conflict for this contract
      const pendingConflict = paymentConflicts.find(
        (c) =>
          c.status === 'pending_review' &&
          (c.contractId
            ? c.contractId === targetContract.id
            : normalizeEntityName(c.customerName) === normalizeEntityName(targetContract.customerName))
      );

      if (pendingConflict) {
        await handleResolveConflict(pendingConflict);
        return;
      }

      // Find all payments for this contract
      const targetContractIdTrim = String(targetContract.id || '').trim();
      const contractPayments = payments.filter((p) => {
        const pCid = p.contractId ? String(p.contractId).trim() : '';
        if (pCid) return pCid === targetContractIdTrim;
        return Boolean(p.customerName && normalizeEntityName(p.customerName) === normalizeEntityName(targetContract.customerName));
      });

      if (contractPayments.length === 0) {
        showToast(isAr ? 'لا توجد دفعات مسجلة لهذا العقد' : 'No payments found for this contract');
        return;
      }

      const netFinanced = Math.max(0, (targetContract.totalPrice || 0) - (targetContract.advancePayment || 0));

      // Accurate chronological sorting:
      // Compare calendar date first; if same day, compare createdAt timestamp
      const getPaymentTime = (p: PaymentRecord) => {
        if (p.createdAt) {
          const t = new Date(p.createdAt).getTime();
          if (!isNaN(t)) return t;
        }
        if (p.paymentDate) {
          const t = new Date(p.paymentDate).getTime();
          if (!isNaN(t)) return t;
        }
        return 0;
      };

      const sortedPayments = [...contractPayments].sort((a, b) => {
        const timeA = new Date(a.paymentDate || 0).getTime();
        const timeB = new Date(b.paymentDate || 0).getTime();
        if (timeA !== timeB) return timeA - timeB;
        return getPaymentTime(a) - getPaymentTime(b);
      });

      const totalPaymentsSum = sortedPayments.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0);
      const totalExcessAmount = totalPaymentsSum - netFinanced;

      if (totalExcessAmount <= 0) {
        showToast(isAr ? 'حساب الزبون لا يحتوي على دفعة زائدة، الواصل يطابق سعر البيع' : 'No excess payment found for customer');
        return;
      }

      // Reconcile payments so that the sum across all payments equals exactly netFinanced:
      let accumulated = 0;
      const paymentsToUpdate: { payment: PaymentRecord; newAmount: number; excessRefund: number; repName: string }[] = [];
      const paymentsToDelete: { payment: PaymentRecord; excessRefund: number; repName: string }[] = [];
      const repExcessMap: Record<string, number> = {};

      for (const p of sortedPayments) {
        const pAmount = Number(p.amountPaid) || 0;
        const rep = p.repName || targetContract.repName || currentRep?.name || (isAr ? 'المندوب' : 'Rep');
        const spaceLeft = Math.max(0, netFinanced - accumulated);

        if (spaceLeft >= pAmount) {
          // Fits within the allowed netFinanced
          accumulated += pAmount;
        } else if (spaceLeft > 0) {
          // Partially fits: needed = spaceLeft, excess = pAmount - spaceLeft
          const excessRefund = pAmount - spaceLeft;
          accumulated += spaceLeft; // reaches netFinanced exactly
          repExcessMap[rep] = (repExcessMap[rep] || 0) + excessRefund;
          paymentsToUpdate.push({ payment: p, newAmount: spaceLeft, excessRefund, repName: rep });
        } else {
          // Already reached netFinanced (spaceLeft === 0)! Entire payment is excess
          repExcessMap[rep] = (repExcessMap[rep] || 0) + pAmount;
          paymentsToDelete.push({ payment: p, excessRefund: pAmount, repName: rep });
        }
      }

      // Execute updates for partially excess payments
      for (const item of paymentsToUpdate) {
        const newNote = item.payment.note
          ? `${item.payment.note} (تمت التسوية: اعتماد ${item.newAmount.toLocaleString('en-US')} د.ع وفائض ${item.excessRefund.toLocaleString('en-US')} د.ع بحوزة ${item.repName})`
          : `تسوية فائض دفعة: اعتماد ${item.newAmount.toLocaleString('en-US')} د.ع وفائض ${item.excessRefund.toLocaleString('en-US')} د.ع بحوزة ${item.repName}`;
        await handleUpdatePayment(item.payment, item.newAmount, newNote);
      }

      // Execute deletions for completely redundant payments
      for (const item of paymentsToDelete) {
        await handleDeletePayment(item.payment);
      }

      // Build reps summary text stating the exact amount held by representative(s)
      const repsSummary = Object.entries(repExcessMap)
        .map(([rep, amt]) => `(${Number(amt).toLocaleString('en-US')} د.ع بحوزة المندوب "${rep}")`)
        .join(' و ');

      const totalExcess = Object.values(repExcessMap).reduce((s, v) => s + v, 0);
      const primaryRepName = Object.keys(repExcessMap)[0] || targetContract.repName || currentRep?.name || (isAr ? 'المندوب' : 'Rep');

      // 3. Create or update conflict record to resolved for transparency logs
      const resolvedConflictRecord: PaymentConflictRecord = {
        id: `conflict_settle_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        contractId: targetContract.id,
        customerName: targetContract.customerName,
        attemptedAmount: totalPaymentsSum,
        actualRemainingBalance: 0,
        excessAmount: totalExcess,
        repName: primaryRepName,
        note: `تمت تسوية حساب الزبون وتصفير الحساب ليطابق سعر البيع (${netFinanced.toLocaleString('en-US')} د.ع). المبلغ الفائض في حوزة المندوب: ${repsSummary}`,
        paymentDate: todayStr,
        createdAt: new Date().toISOString(),
        status: 'resolved',
        resolvedBy: currentRep?.name || 'المدير',
        resolvedAt: new Date().toISOString(),
        acceptedAmount: netFinanced,
      };

      setPaymentConflicts((prev) => [resolvedConflictRecord, ...prev.filter((c) => c.contractId !== targetContract.id)]);
      try {
        await resolvePaymentConflictInFirestore(resolvedConflictRecord);
      } catch (e) {
        console.warn('Error saving resolved conflict:', e);
      }

      playNotificationSound();
      showToast(
        isAr
          ? `تمت تسوية حساب الزبون "${targetContract.customerName}" وتصفير الحساب. الواصل أصبح (${netFinanced.toLocaleString('en-US')} د.ع) والمبلغ الفائض في حوزة المندوب: ${repsSummary}`
          : `Customer "${targetContract.customerName}" settled. Total paid matches sale price (${netFinanced.toLocaleString('en-US')} IQD). Excess in rep custody: ${repsSummary}`
      );
      showBrowserNotification(
        isAr ? 'إشعار تسوية: تم تصفير الحساب وتحديد حوزة المندوب' : 'Settlement Notice',
        isAr
          ? `تمت تسوية وتصفير حساب "${targetContract.customerName}". الواصل يطابق سعر البيع (${netFinanced.toLocaleString('en-US')} د.ع). المبلغ الفائض في حوزة المندوب: ${repsSummary}.`
          : `Customer "${targetContract.customerName}" settled. Total paid matches price. Excess in rep custody: ${repsSummary}.`,
        {
          tag: `conflict_${resolvedConflictRecord.id}_${resolvedConflictRecord.status}`,
          requiredListId: targetContract.listId,
          requiredListName: targetContract.listName,
          enforceListAccess: true,
          customerLists,
        }
      );
    } catch (err: any) {
      console.error('Failed to settle excess payment:', err);
      showToast(isAr ? `حدث خطأ أثناء التسوية: ${err?.message || err}` : 'Error settling excess payment');
    }
  };

  const effectiveRep = currentRep || reps[0] || DEFAULT_REPS[0];
  const isAdmin = effectiveRep.role === 'admin';
  const isSupervisor = effectiveRep.role === 'supervisor';
  const canEdit = isAdmin || effectiveRep.canEdit !== false;
  const canDelete = isAdmin || effectiveRep.canDelete === true;
  const canSell = isAdmin || effectiveRep.canSell !== false;
  const canMoveCustomerPerm = isAdmin || effectiveRep.canMoveCustomer !== false;
  const allowedMoveLists = customerLists.filter((l) => {
    if (!effectiveRep.allowedListIds || effectiveRep.allowedListIds.includes('all')) return true;
    return effectiveRep.allowedListIds.includes(l.id);
  });

  // Render opening splash screen on launch
  if (showSplash) {
    return (
      <SplashScreen
        lang={lang}
        onComplete={() => setShowSplash(false)}
      />
    );
  }

  const handleLockApp = async () => {
    if (currentRep?.id) {
      void markRepOffline(currentRep.id);
    }
    setIsPinUnlocked(false);
    try {
      localStorage.removeItem('sami_app_pin_unlocked');
      sessionStorage.removeItem('sami_app_pin_unlocked');
    } catch (e) {
      // ignore
    }
    showToast(isAr ? 'تم قفل التطبيق وتسجيل الخروج' : 'App locked');
  };

  // Render Local PIN Screen if not unlocked or no rep selected
  if (!isPinUnlocked || !currentRep) {
    return (
      <WindowsDesktopFrame
        lang={lang}
        onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
        activeTab={activeTab}
        isSidebarOpen={isDesktopSidebarOpen}
        onToggleSidebar={handleToggleDesktopSidebar}
        onLockApp={handleLockApp}
        hideSidebarToggle
        isSyncing={isSyncing}
        syncError={syncError}
        pendingCount={pendingCount}
      >
        <LoginView
          reps={reps}
          lang={lang}
          onViewSplash={() => setShowSplash(true)}
          onLogin={async (rep) => {
            // Save rep locally & update state
            if (!reps.some((r) => r.id === rep.id || r.name.toLowerCase() === rep.name.toLowerCase())) {
              try {
                await addRepToFirestore({
                  name: rep.name,
                  phone: rep.phone || '07800000000',
                  code: rep.code || '1234',
                  role: rep.role || 'rep',
                  canEdit: rep.canEdit !== false,
                  canDelete: Boolean(rep.canDelete),
                  canMoveCustomer: rep.canMoveCustomer !== false,
                  allowedListIds: rep.allowedListIds || ['all'],
                });
              } catch (e) {
                console.warn('Failed to save rep to database:', e);
              }
            }
            const nowIso = new Date().toISOString();
            const normalizedCode = normalizePin(rep.code);
            const loggedRep = { ...rep, code: normalizedCode || rep.code, lastSeen: nowIso, isOnline: true };
            loginTimestampRef.current = Date.now();
            setCurrentRep(loggedRep);
            setReps((prev) =>
              prev.map((r) =>
                r.id === loggedRep.id || (r.name && r.name.toLowerCase() === loggedRep.name.toLowerCase())
                  ? { ...r, ...loggedRep }
                  : r
              )
            );
            setIsPinUnlocked(true);
            try {
              localStorage.setItem('sami_app_pin_unlocked', 'true');
              sessionStorage.setItem('sami_app_pin_unlocked', 'true');
              localStorage.setItem(REP_STORAGE_KEY, JSON.stringify(loggedRep));
              updateLocalCacheItem('reps', loggedRep as any);
            } catch (e) {
              // ignore
            }
            showToast(isAr ? `تم تسجيل الدخول بنجاح، أهلاً بك ${rep.name}` : `Welcome ${rep.name}`);
          }}
        />
      </WindowsDesktopFrame>
    );
  }

  const handleExportCustomersExcel = async () => {
    if (isExportingCustomersExcel) return;
    setIsExportingCustomersExcel(true);
    try {
      const targetEntries =
        selectedContractIds.length > 0
          ? filteredContractEntries.filter((e) => selectedContractIds.includes(e.contract.id))
          : filteredContractEntries;

      const headers = [
        isAr ? 'رقم السجل' : 'Record #',
        isAr ? 'اسم الزبون' : 'Customer Name',
        isAr ? 'الهاتف' : 'Phone',
        isAr ? 'العنوان' : 'Address',
        isAr ? 'القائمة' : 'List',
        isAr ? 'المادة' : 'Item',
        isAr ? 'تاريخ البيع' : 'Start Date',
        isAr ? 'السعر الكلي' : 'Total Price',
        isAr ? 'الدفعة الأولى' : 'Advance',
        isAr ? 'القسط اليومي' : 'Installment',
        isAr ? 'إجمالي الواصل' : 'Total Paid',
        isAr ? 'المتبقي' : 'Remaining',
        isAr ? 'الحالة' : 'Status',
        isAr ? 'المندوب' : 'Rep',
      ];

      let sumTotalPrice = 0;
      let sumTotalReceived = 0;
      let sumTotalRemaining = 0;

      const rows: (string | number)[][] = targetEntries.map(({ contract }, idx) => {
        const rawTotalReceived = (contract.advancePayment || 0) + (contract.totalPaid || 0);
        const totalReceived =
          contract.totalPrice > 0 ? Math.min(contract.totalPrice, rawTotalReceived) : rawTotalReceived;
        const remaining = Number(contract.remainingBalance || 0);
        const totalPrice = Number(contract.totalPrice || 0);
        const isCompleted = remaining <= 0 || contract.status === 'completed';

        sumTotalPrice += totalPrice;
        sumTotalReceived += totalReceived;
        sumTotalRemaining += remaining;

        return [
          contract.recordNumber && contract.recordNumber > 0 ? contract.recordNumber : idx + 1,
          contract.customerName || '',
          contract.customerPhone || '',
          contract.customerAddress || '',
          contract.listName || (isAr ? 'عام' : 'General'),
          contract.itemName || '',
          contract.startDate || '',
          totalPrice,
          Number(contract.advancePayment || 0),
          Number(contract.dailyInstallment || 0),
          totalReceived,
          remaining,
          isCompleted ? (isAr ? 'مكتمل' : 'Completed') : (isAr ? 'نشط' : 'Active'),
          contract.repName || '',
        ];
      });

      rows.push([
        '',
        isAr ? `المجموع الكلي (${targetEntries.length})` : `Total (${targetEntries.length})`,
        '',
        '',
        '',
        '',
        '',
        sumTotalPrice,
        '',
        '',
        sumTotalReceived,
        sumTotalRemaining,
        '',
        '',
      ]);

      const activeListObj = selectedListId !== 'all' ? customerLists.find((l) => l.id === selectedListId) : null;
      const listSlug = (activeListObj?.name || (isAr ? 'جميع_القوائم' : 'all_lists')).replace(/[\\/:*?"<>|]/g, '_');
      const result = await exportToExcelFile({
        filename: `الزبائن_${listSlug}_${getLocalDateString()}`,
        sheets: [
          {
            sheetName: isAr ? 'الزبائن' : 'Customers',
            headers,
            rows,
          },
        ],
        title: isAr ? 'قائمة الزبائن' : 'Customers Export',
      });
      if (result.success) {
        showToast(isAr ? 'تم سحب ملف Excel للزبائن بنجاح' : 'Customers Excel exported successfully');
      } else {
        showToast(isAr ? `تعذر التصدير: ${result.error}` : 'Export failed');
      }
    } finally {
      setIsExportingCustomersExcel(false);
    }
  };

  const closeAllBoxModals = () => {
    setIsSalesBoxModalOpen(false);
    setIsAppointmentsBoxModalOpen(false);
    setIsCustomerMapsModalOpen(false);
    setIsRepsModalOpen(false);
    setIsPaymentsHistoryOpen(false);
    setIsRepsPaymentsSummaryOpen(false);
    setIsStatementModalOpen(false);
    setIsPrinterSettingsOpen(false);
    setIsFormModalOpen(false);
    setIsInventoryModalOpen(false);
    setIsServerQueriesOpen(false);
    setIsBackgroundSyncOpen(false);
    setIsOfflineConflictsOpen(false);
    setIsImportExcelModalOpen(false);
    setIsDatabaseSchemaOpen(false);
    setSelectedContract(null);
    setAddPaymentModalContract(null);
    setIsAddAppointmentModalOpen(false);
    setIsReceiptModalOpen(false);
  };

  const activeSidebarModalId =
    isSalesBoxModalOpen
      ? 'sales-box'
      : isAppointmentsBoxModalOpen
        ? 'appointments'
        : isCustomerMapsModalOpen
          ? 'maps'
          : isRepsModalOpen
            ? 'reps-management'
            : isRepsPaymentsSummaryOpen
              ? 'reps-payments'
              : isPaymentsHistoryOpen
                ? 'payments-history'
                : isStatementModalOpen
                  ? 'statement'
                  : isFormModalOpen && !editingContract
                    ? 'add-customer'
                    : isPrinterSettingsOpen
                      ? 'settings'
                      : null;

  return (
    <WindowsDesktopFrame
      lang={lang}
      onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
      activeTab={activeTab}
      isSidebarOpen={isDesktopSidebarOpen}
      onToggleSidebar={handleToggleDesktopSidebar}
      onLockApp={handleLockApp}
      repName={effectiveRep?.name}
      displayedCustomersCount={filteredContracts.length}
      isSyncing={isSyncing}
      syncError={syncError}
      pendingCount={pendingCount}
      titleBarContent={
        <HeaderAndStats
          inTitleBar
          isSidebarOpen={isDesktopSidebarOpen}
          currentRep={effectiveRep}
          reps={reps}
          customerLists={customerLists}
          selectedListId={selectedListId}
          onSelectListId={(id) => {
            handleSelectListId(id);
            setSelectedContractIds([]);
          }}
          onOpenRepsModal={() => {
            if (effectiveRep?.role !== 'admin' && effectiveRep?.role !== 'supervisor') {
              showToast(isAr ? 'عذراً، إدارة المندوبين مقتصرة على المشرف أو المدير فقط' : 'Reps management is restricted to Admin/Supervisor');
              return;
            }
            setIsRepsModalOpen(true);
          }}
          onOpenStatementModal={() => setIsStatementModalOpen(true)}
          onViewSplash={() => setShowSplash(true)}
          onUpdateRep={handleUpdateRep}
          onLogoutRep={handleLockApp}
          activeTab={activeTab}
          onTabChange={(tab) => {
            if (tab === 'history') {
              setCustomerPaymentsFilter(null);
              setIsPaymentsHistoryOpen(true);
              return;
            }
            navigateTab(tab);
            if (tab === 'customers') {
              setShowCustomerList(true);
            }
          }}
          onOpenPaymentsHistoryWithFilter={(customerName) => {
            setCustomerPaymentsFilter(customerName);
            setIsPaymentsHistoryOpen(true);
          }}
          onSettleExcessPayment={handleSettleExcessPayment}
          onUpdatePayment={handleUpdatePayment}
          onDeletePayment={handleDeletePayment}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          contracts={contractsWithLiveBalances}
          displayedContractsCount={filteredContracts.length}
          onExportCustomersExcel={handleExportCustomersExcel}
          isExportingCustomersExcel={isExportingCustomersExcel}
          selectedCustomersCount={selectedContractIds.length}
          canExportCustomersExcel={filteredContractEntries.length > 0}
          payments={payments}
          employees={employees}
          employeeTransactions={employeeTransactions}
          inventoryCount={inventory.length}
          lang={lang}
          onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
          onOpenAddModal={() => {
            if (currentRep?.role !== 'admin' && currentRep?.canSell === false) {
              showToast(isAr ? 'عفواً، لا تملك صلاحية إجراء مبيعات جديدة' : 'You do not have permission to create sales');
              return;
            }
            setEditingContract(null);
            setIsFormModalOpen(true);
          }}
          onOpenInventoryModal={() => setIsInventoryModalOpen(true)}
          onOpenServerQueries={() => setIsServerQueriesOpen(true)}
          onOpenPrinterSettings={() => setIsPrinterSettingsOpen(true)}
          onOpenOfflineConflictsModal={() => setIsOfflineConflictsOpen(true)}
          paymentConflicts={paymentConflicts}
          onRejectConflict={async (conflict) => {
            try {
              setPaymentConflicts((prev) => prev.filter((c) => c.id !== conflict.id));
              await rejectPaymentConflictInFirestore(
                conflict,
                effectiveRep?.name || 'المدير'
              );
              showToast(isAr ? 'تم حذف الدفعة المعلقة بنجاح' : 'Conflict deleted successfully');
            } catch (err: any) {
              console.error('Error rejecting conflict:', err);
              showToast(isAr ? 'حدث خطأ أثناء حذف الدفعة' : 'Error deleting conflict');
            }
          }}
          isSyncing={isSyncing}
          syncError={syncError}
          pendingCount={pendingCount}
          appointments={appointments}
          onOpenAppointmentsBox={() => setIsAppointmentsBoxModalOpen(true)}
          onOpenBackgroundSync={() => setIsBackgroundSyncOpen(true)}
          onManualSync={async () => {
            setIsSyncing(true);
            try {
              const res = await reconcileAllLocalWithDatabase({ force: true, forcePushAll: true });
              const flushRes = await flushPendingQueue();
              if (flushRes && typeof flushRes.remaining === 'number') {
                setPendingCount(flushRes.remaining);
              }
              if (res.success) {
                setSyncError(false);
                showToast(isAr ? 'تمت المطابقة الشاملة ورفع البيانات للسيرفر بنجاح' : 'All data reconciled and synced to server successfully');
              } else {
                showToast(isAr ? (res.message || 'تمت محاولة المزامنة') : 'Sync attempted');
              }
            } catch (e) {
              showToast(isAr ? 'تعذر الاتصال بالخادم للمزامنة' : 'Sync connection failed');
            } finally {
              setTimeout(() => setIsSyncing(false), 300);
            }
          }}
        />
      }
    >
      {/* Desktop Body: Right Sidebar (closes ONLY when pressing طي) + Workspace Column */}
      <div className="flex-1 flex min-h-0 overflow-hidden dir-rtl">
        <DesktopSidebar
          isOpen={isDesktopSidebarOpen}
          onToggleOpen={handleToggleDesktopSidebar}
          activeModalId={activeSidebarModalId}
          lang={lang}
          activeTab={activeTab}
          currentRep={effectiveRep}
          canSell={canSell}
          uniqueAllCustomersCount={uniqueAllCustomersCount}
          uniqueRepCustomersCount={uniqueRepCustomersCount}
          repsCount={reps.length}
          contractsCount={contracts.length}
          appointmentsCount={appointments.length}
          accessibleContractsWithLocationCount={accessibleContractsWithLocationCount}
          inventoryCount={inventory.length}
          fundsCount={funds.length}
          employeesCount={employees.length}
          repTodayPaymentsCount={repTodayPayments.length}
          repTodayCollected={repTodayCollected}
          todayAllCollected={todayAllCollected}
          currentRepDebt={currentRepDebt}
          onOpenCustomers={() => {
            closeAllBoxModals();
            setSelectedListId('all');
            setShowCustomerList(false);
            navigateTab('customers');
          }}
          onOpenAddCustomerModal={() => {
            if (currentRep?.role !== 'admin' && currentRep?.canSell === false) {
              showToast(isAr ? 'عفواً، لا تملك صلاحية إجراء مبيعات جديدة' : 'You do not have permission to create sales');
              return;
            }
            closeAllBoxModals();
            setEditingContract(null);
            setIsFormModalOpen(true);
          }}
          onOpenStatementModal={() => {
            closeAllBoxModals();
            setIsStatementModalOpen(true);
          }}
          onOpenRepsPaymentsSummary={() => {
            closeAllBoxModals();
            setIsRepsPaymentsSummaryOpen(true);
          }}
          onOpenSalesBox={() => {
            closeAllBoxModals();
            setIsSalesBoxModalOpen(true);
          }}
          onOpenAppointmentsBox={() => {
            closeAllBoxModals();
            setIsAppointmentsBoxModalOpen(true);
          }}
          onOpenCustomerMaps={(showOnlineReps) => {
            closeAllBoxModals();
            setCustomerMapsInitialContract(null);
            setCustomerMapsAutoDrawRoute(false);
            setCustomerMapsInitialRepId(null);
            setCustomerMapsShowOnlineReps(showOnlineReps);
            setIsCustomerMapsModalOpen(true);
          }}
          onOpenPaymentsHistory={() => {
            closeAllBoxModals();
            setCustomerPaymentsFilter(null);
            setPaymentsHistoryInitialSubTab('customers');
            setIsPaymentsHistoryOpen(true);
          }}
          onOpenPaymentsHistorySubTab={(subTab) => {
            closeAllBoxModals();
            setCustomerPaymentsFilter(null);
            setPaymentsHistoryInitialSubTab(subTab);
            setIsPaymentsHistoryOpen(true);
          }}
          onOpenInventory={() => {
            closeAllBoxModals();
            navigateTab('inventory');
          }}
          onOpenRepsModal={() => {
            if (effectiveRep?.role !== 'admin' && effectiveRep?.role !== 'supervisor') {
              showToast(isAr ? 'عذراً، إدارة المندوبين مقتصرة على المشرف أو المدير فقط' : 'Reps management is restricted to Admin/Supervisor');
              return;
            }
            closeAllBoxModals();
            setIsRepsModalOpen(true);
          }}
          onOpenFunds={() => {
            closeAllBoxModals();
            navigateTab('funds');
          }}
          onOpenEmployees={() => {
            closeAllBoxModals();
            navigateTab('employees');
          }}
          onOpenSettings={() => {
            closeAllBoxModals();
            setIsPrinterSettingsOpen(true);
          }}
        />

        <div
          ref={workspaceContainerRef}
          className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden relative"
          style={{ transform: 'translate3d(0, 0, 0)' }}
        >
          {/* View Switcher based on Active Tab (Full-Width Workspace) */}
          <main
            className={`flex-1 min-w-0 px-1.5 sm:px-2.5 pt-1.5 dir-rtl transition-all duration-300 ${
              activeTab === 'customers' || activeTab === 'home'
                ? 'flex flex-col min-h-0 overflow-hidden pb-1.5'
                : 'overflow-y-auto pb-8'
            }`}
          >

        {activeTab === 'funds' && currentRep?.role === 'admin' && (
          <FundsView
            funds={funds}
            customerLists={customerLists}
            transactions={fundTransactions}
            currentRep={currentRep}
            lang={lang}
            contracts={contractsWithLiveBalances}
            onAddFund={handleAddFund}
            onUpdateFund={handleUpdateFund}
            onDeleteFund={handleDeleteFund}
            onReorderFunds={handleReorderFunds}
            onReorderLists={handleReorderLists}
            onRecalculateBalances={handleRecalculateFundBalances}
            onAddDepositOrWithdrawal={handleAddDepositOrWithdrawal}
            onTransfer={handleTransferBetweenFunds}
            onAddList={handleAddList}
            onUpdateList={handleUpdateList}
            onDeleteList={handleDeleteList}
            onDeleteFundTransaction={handleDeleteFundTransaction}
            onUpdateFundTransaction={handleUpdateFundTransaction}
          />
        )}

        {activeTab === 'employees' && (
          <EmployeesView
            employees={employees}
            funds={funds}
            transactions={employeeTransactions}
            currentRep={currentRep}
            reps={reps}
            lang={lang}
            onAddEmployee={handleAddEmployee}
            onUpdateEmployee={handleUpdateEmployee}
            onDeleteEmployee={handleDeleteEmployee}
            onDeleteAllEmployees={handleDeleteAllEmployees}
            onProcessDebtTransaction={handleProcessEmployeeDebt}
            onDeleteEmployeeTransaction={handleDeleteEmployeeTransaction}
            onUpdateEmployeeTransaction={handleUpdateEmployeeTransaction}
            onSyncDebtBalances={handleSyncDebtBalances}
          />
        )}

        {activeTab === 'inventory' && currentRep?.role === 'admin' && (
          <InventoryView
            items={inventory}
            lang={lang}
            onAddItem={handleAddInventoryItem}
            onUpdateItem={handleUpdateInventoryItem}
            onDeleteItem={handleDeleteInventoryItem}
            currentRep={currentRep}
          />
        )}

        {(activeTab === 'customers' || activeTab === 'home') && (
          <div className="flex-1 min-h-0 flex flex-col gap-2 w-full">
            {searchQuery && (
              <div className="flex items-center justify-between gap-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl px-3 py-1">
                <span className="text-[11px] text-amber-700 dark:text-amber-300 font-extrabold">
                  {isAr ? `نتائج البحث: "${searchQuery}"` : `Search: "${searchQuery}"`}
                </span>
                <button
                  type="button"
                  onClick={handleClearSearch}
                  className="text-[11px] font-black text-amber-800 dark:text-amber-200 hover:underline cursor-pointer flex items-center gap-1"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isAr ? 'مسح البحث' : 'Clear'}</span>
                </button>
              </div>
            )}

            {/* Bulk Selection Action Bar (Appears ONLY AFTER selecting customers) */}
            {selectedContractIds.length > 0 && (
              <div className="bg-[#134e4a] text-white border-2 border-teal-400/70 rounded-2xl px-3.5 py-2 shadow-lg flex flex-wrap items-center justify-between gap-2 animate-in fade-in duration-150">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse shrink-0" />
                  <span className="text-xs font-black">
                    {isAr
                      ? `تم تحديد (${selectedContractIds.length}) زبون`
                      : `${selectedContractIds.length} customer(s) selected`}
                  </span>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {canMoveCustomerPerm && allowedMoveLists.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSingleMoveContract(null);
                        setIsBulkMoveModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                      <span>{isAr ? `نقل المحددين (${selectedContractIds.length})` : `Move (${selectedContractIds.length})`}</span>
                    </button>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setIsBulkDeleteConfirmOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isAr ? `حذف المحددين (${selectedContractIds.length})` : `Delete (${selectedContractIds.length})`}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedContractIds([])}
                    className="px-3 py-1.5 rounded-xl bg-teal-900/80 hover:bg-teal-950 text-teal-100 border border-teal-600/70 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{isAr ? 'إلغاء التحديد' : 'Clear'}</span>
                  </button>
                </div>
              </div>
            )}

            {filteredContractEntries.length > 0 ? (
              /* Always Horizontal Fields & Columns Table View — Full Height with Grand Total Pinned at Bottom of Screen */
              <div className="flex-1 min-h-0 bg-white dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-2xl shadow-xs overflow-hidden w-full flex flex-col">
                <div
                  ref={customersTableScrollRef}
                  onScroll={(e) => {
                    if (customersTotalsScrollRef.current) {
                      customersTotalsScrollRef.current.scrollLeft = e.currentTarget.scrollLeft;
                    }
                    if (openRowActionsMenu) {
                      setOpenRowActionsMenu(null);
                    }
                  }}
                  className="flex-1 min-h-0 overflow-x-auto overflow-y-auto w-full"
                >
                  <table
                    ref={customersTableRef}
                    className="w-full min-w-[960px] table-fixed text-right text-sm border-collapse"
                  >
                    <colgroup>
                      {(canDelete || canMoveCustomerPerm) && <col style={{ width: '42px' }} />}
                      <col style={{ width: '50px' }} />
                      <col style={{ width: '21%' }} />
                      <col style={{ width: '12%' }} />
                      <col style={{ width: '11%' }} />
                      <col style={{ width: '14%' }} />
                      <col style={{ width: '11%' }} />
                      <col style={{ width: '11%' }} />
                      <col style={{ width: '11%' }} />
                      <col style={{ width: '185px' }} />
                    </colgroup>
                    <thead className="sticky top-0 z-20 bg-[#134e4a] text-white font-black text-xs sm:text-[13px] shadow-xs">
                      <tr>
                        {(canDelete || canMoveCustomerPerm) && (
                          <th className="py-3 px-2.5 text-center">
                              <input
                                type="checkbox"
                                checked={
                                  filteredContractEntries.length > 0 &&
                                  filteredContractEntries.every((e) => selectedContractIds.includes(e.contract.id))
                                }
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setSelectedContractIds(filteredContractEntries.map((item) => item.contract.id));
                                  } else {
                                    setSelectedContractIds([]);
                                  }
                                }}
                                className="w-4 h-4 rounded border-teal-300 text-amber-500 focus:ring-amber-400 cursor-pointer accent-amber-400"
                                title={isAr ? 'تحديد الكل' : 'Select All'}
                              />
                            </th>
                          )}
                          <th className="py-3 px-2.5 text-center whitespace-nowrap">#</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">{isAr ? 'اسم الزبون' : 'Customer'}</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">{isAr ? 'الهاتف' : 'Phone'}</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">{isAr ? 'القائمة' : 'List'}</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">{isAr ? 'المادة' : 'Item'}</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">{isAr ? 'سعر البيع' : 'Total'}</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">{isAr ? 'الواصل' : 'Paid'}</th>
                          <th className="py-3 px-3.5 whitespace-nowrap">{isAr ? 'المتبقي' : 'Remaining'}</th>
                          <th className="py-3 px-3.5 text-center whitespace-nowrap">{isAr ? 'الإجراءات' : 'Actions'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-700/70 font-bold text-slate-800 dark:text-slate-200">
                        {filteredContractEntries.map(({ contract, distanceMeters }, index) => {
                          const isRowSelected = selectedContractIds.includes(contract.id);
                          const rawTotalReceived = (contract.advancePayment || 0) + (contract.totalPaid || 0);
                          const totalReceived =
                            contract.totalPrice > 0 ? Math.min(contract.totalPrice, rawTotalReceived) : rawTotalReceived;
                          const isCompleted = contract.remainingBalance <= 0 || contract.status === 'completed';
                          return (
                            <tr
                              key={contract.id}
                              className={`transition-colors ${
                                isRowSelected
                                  ? 'bg-teal-50/90 dark:bg-teal-950/50'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-700/40'
                              }`}
                            >
                              {(canDelete || canMoveCustomerPerm) && (
                                <td
                                  className="py-2.5 px-2.5 text-center"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isRowSelected}
                                    onChange={() => handleToggleSelectContract(contract.id)}
                                    className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer accent-teal-600"
                                  />
                                </td>
                              )}
                              <td className="py-2.5 px-2.5 text-center font-mono text-xs sm:text-[13px] text-slate-500 dark:text-slate-400">
                                {contract.recordNumber && contract.recordNumber > 0 ? contract.recordNumber : index + 1}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap overflow-hidden">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-sm sm:text-[15px] font-black text-slate-900 dark:text-white truncate">
                                    {contract.customerName}
                                  </span>
                                  {isCompleted && (
                                    <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 shrink-0">
                                      {isAr ? 'مكتمل' : 'Paid'}
                                    </span>
                                  )}
                                  {distanceMeters != null && Number.isFinite(distanceMeters) && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/70 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 shrink-0">
                                      {Math.round(distanceMeters) < 1000
                                        ? `${Math.round(distanceMeters)}م`
                                        : `${(distanceMeters / 1000).toFixed(1)}كم`}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap dir-ltr text-right truncate" onClick={(e) => e.stopPropagation()}>
                                <a
                                  href={`tel:${contract.customerPhone}`}
                                  className="text-[13px] sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                  {contract.customerPhone || '-'}
                                </a>
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap truncate">
                                <span className="text-xs font-black px-2.5 py-1 rounded-md bg-teal-50 dark:bg-teal-950/80 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800">
                                  {contract.listName || (isAr ? 'عام' : 'General')}
                                </span>
                              </td>
                              <td className="py-2.5 px-3.5 truncate text-[13px] sm:text-sm">
                                {contract.itemName || '-'}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-[13px] sm:text-sm font-bold text-indigo-700 dark:text-indigo-300 dir-ltr text-right">
                                {Number(contract.totalPrice || 0).toLocaleString('en-US')}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-[13px] sm:text-sm font-bold text-emerald-700 dark:text-emerald-300 dir-ltr text-right">
                                {Number(totalReceived || 0).toLocaleString('en-US')}
                              </td>
                              <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-[13px] sm:text-sm font-black text-rose-700 dark:text-rose-300 dir-ltr text-right">
                                {Number(contract.remainingBalance || 0).toLocaleString('en-US')}
                              </td>
                              <td
                                className="py-2.5 px-3.5 whitespace-nowrap text-center"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-1.5">
                                  {!isCompleted && (
                                    <button
                                      type="button"
                                      onClick={(e) => handleQuickPay(e, contract)}
                                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-black cursor-pointer"
                                    >
                                      {isAr ? 'تسديد' : 'Pay'}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={(e) => handleViewCustomerPayments(e, contract)}
                                    className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-black cursor-pointer"
                                  >
                                    {isAr ? 'التسديدات' : 'Payments'}
                                  </button>
                                  {(canEdit || (canMoveCustomerPerm && allowedMoveLists.length > 0) || canDelete) && (
                                    <button
                                      type="button"
                                      onMouseDown={(e) => e.stopPropagation()}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (openRowActionsMenu?.contract.id === contract.id) {
                                          setOpenRowActionsMenu(null);
                                          return;
                                        }
                                        const btnRect = e.currentTarget.getBoundingClientRect();
                                        const wsRect = workspaceContainerRef.current?.getBoundingClientRect();
                                        const wsTop = wsRect ? wsRect.top : 0;
                                        const wsLeft = wsRect ? wsRect.left : 0;
                                        const wsBottom = wsRect ? wsRect.bottom : window.innerHeight;
                                        const spaceBelow = wsBottom - btnRect.bottom;
                                        const openUpwards = spaceBelow < 160;
                                        setOpenRowActionsMenu({
                                          contract,
                                          top: openUpwards ? null : btnRect.bottom - wsTop + 4,
                                          bottom: openUpwards ? wsBottom - btnRect.top + 4 : null,
                                          left: Math.max(8, btnRect.left - wsLeft),
                                        });
                                      }}
                                      className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                                        openRowActionsMenu?.contract.id === contract.id
                                          ? 'bg-teal-600 text-white border-teal-500'
                                          : 'bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-600'
                                      }`}
                                      title={isAr ? 'خيارات إضافية' : 'More options'}
                                    >
                                      <MoreVertical className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Fixed Bottom Totals Bar — Always pinned at the very bottom of the screen aligned to numeric columns */}
                  <div
                    ref={customersTotalsScrollRef}
                    className="shrink-0 overflow-hidden bg-[#0e3936] text-white border-t-2 border-teal-400 shadow-[0_-2px_8px_rgba(0,0,0,0.18)] w-full"
                  >
                    <table
                      style={customersTotalsWidth ? { width: `${customersTotalsWidth}px` } : undefined}
                      className="w-full min-w-[960px] table-fixed text-right font-black text-xs sm:text-[13px] border-collapse"
                    >
                      <colgroup>
                        {(canDelete || canMoveCustomerPerm) && <col style={{ width: '42px' }} />}
                        <col style={{ width: '50px' }} />
                        <col style={{ width: '21%' }} />
                        <col style={{ width: '12%' }} />
                        <col style={{ width: '11%' }} />
                        <col style={{ width: '14%' }} />
                        <col style={{ width: '11%' }} />
                        <col style={{ width: '11%' }} />
                        <col style={{ width: '11%' }} />
                        <col style={{ width: '185px' }} />
                      </colgroup>
                      <tbody>
                        <tr>
                          {(canDelete || canMoveCustomerPerm) && (
                            <td className="py-2.5 px-2.5 text-center text-teal-200">—</td>
                          )}
                          <td className="py-2.5 px-2.5 text-center font-mono text-teal-200">
                            {filteredContractEntries.length}
                          </td>
                          <td colSpan={4} className="py-2.5 px-3.5 text-right whitespace-nowrap text-teal-100">
                            {isAr ? 'المجموع الكلي:' : 'Grand Total:'}
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-[13px] sm:text-sm font-black text-indigo-200 dir-ltr text-right">
                            {customerTableTotals.totalPrice.toLocaleString('en-US')}
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-[13px] sm:text-sm font-black text-emerald-300 dir-ltr text-right">
                            {customerTableTotals.totalReceived.toLocaleString('en-US')}
                          </td>
                          <td className="py-2.5 px-3.5 whitespace-nowrap font-mono text-[13px] sm:text-sm font-black text-rose-300 dir-ltr text-right">
                            {customerTableTotals.totalRemaining.toLocaleString('en-US')}
                          </td>
                          <td className="py-2.5 px-3.5 text-center whitespace-nowrap text-xs text-teal-200">
                            {isAr ? 'د.ع' : 'IQD'}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
            ) : (
              <EmptyState
                searchQuery={searchQuery}
                lang={lang}
                canSell={canSell}
                onOpenAddModal={() => {
                  if (!canSell) {
                    showToast(isAr ? 'عفواً، لا تملك صلاحية إجراء مبيعات جديدة' : 'You do not have permission to create sales');
                    return;
                  }
                  setEditingContract(null);
                  setIsFormModalOpen(true);
                }}
                onClearSearch={handleClearSearch}
              />
            )}
          </div>
        )}
          </main>

      {/* Reps Payments Summary Box Modal (accessible from sidebar on any tab) */}
      {isRepsPaymentsSummaryOpen && (
        <RepsPaymentsSummaryBox
          currentRep={effectiveRep}
          reps={reps}
          payments={payments}
          contracts={contractsWithLiveBalances}
          customerLists={customerLists}
          selectedListId={selectedListId}
          lang={lang}
          onClose={() => setIsRepsPaymentsSummaryOpen(false)}
        />
      )}

      {/* Modals (conditionally mounted only when open to keep RAM & render speed fast) */}
      {Boolean(addPaymentModalContract) && (
        <AddPaymentModal
          contract={addPaymentModalContract}
          isOpen={Boolean(addPaymentModalContract)}
          onClose={() => setAddPaymentModalContract(null)}
          onSavePayment={handleRecordCustomPayment}
          lang={lang}
          isAdmin={isAdmin}
          paymentCount={
            addPaymentModalContract
              ? payments.filter((p) => p.contractId === addPaymentModalContract.id).length
              : 0
          }
        />
      )}

      <ReceiptPrintTemplate receipt={activeReceiptData} />

      {isReceiptModalOpen && (
        <ReceiptModal
          receipt={activeReceiptData}
          isOpen={isReceiptModalOpen}
          onClose={() => {
            setIsReceiptModalOpen(false);
            setAutoTriggerReceiptPrint(false);
          }}
          autoTriggerPrint={autoTriggerReceiptPrint}
          onOpenPrinterSettings={() => setIsPrinterSettingsOpen(true)}
        />
      )}

      {Boolean(selectedContract) && (
        <ContractDetailsModal
          contract={liveSelectedContract}
          payments={payments}
          customerLists={customerLists}
          isOpen={Boolean(selectedContract)}
          onClose={() => setSelectedContract(null)}
          onRecordPayment={handleRecordCustomPayment}
          onUpdatePayment={handleUpdatePayment}
          onDeletePayment={handleDeletePayment}
          onPrintReceipt={(receipt) => {
            setActiveReceiptData(receipt);
            directPrintReceipt(receipt);
            showToast(isAr ? 'تم إرسال الوصل للطباعة المباشرة' : 'Receipt sent to printer');
          }}
          onEdit={(c) => {
            setEditingContract(c);
            setIsFormModalOpen(true);
          }}
          onDelete={handleDeleteContract}
          onMoveCustomer={handleMoveCustomer}
          onOpenPaymentKeypad={(c) => {
            setSelectedContract(null);
            setAddPaymentModalContract(c);
          }}
          onSettleExcess={handleSettleExcessPayment}
          onOpenCustomerMaps={(c) => {
            setSelectedContract(null);
            setCustomerMapsInitialContract(c);
            setCustomerMapsAutoDrawRoute(false);
            setIsCustomerMapsModalOpen(true);
          }}
          onDrawRouteOnMap={(c) => {
            setSelectedContract(null);
            setCustomerMapsInitialContract(c);
            setCustomerMapsAutoDrawRoute(true);
            setIsCustomerMapsModalOpen(true);
          }}
          lang={lang}
          currentRep={effectiveRep}
        />
      )}

      {isFormModalOpen && (
        <ContractFormModal
          isOpen={isFormModalOpen}
          onClose={() => {
            setIsFormModalOpen(false);
            setEditingContract(null);
          }}
          onSave={handleSaveContract}
          editingContract={editingContract}
          inventory={inventory}
          customerLists={customerLists}
          defaultListId={selectedListId !== 'all' ? selectedListId : customerLists[0]?.id}
          lang={lang}
          currentRep={effectiveRep}
          reps={reps}
          onAddItemToInventory={handleAddInventoryItem}
          onUpdateInventoryItem={handleUpdateInventoryItem}
          onDeleteInventoryItem={handleDeleteInventoryItem}
        />
      )}

      {isAdmin && isImportExcelModalOpen && (
        <ImportExcelModal
          isOpen={isAdmin && isImportExcelModalOpen}
          onClose={() => setIsImportExcelModalOpen(false)}
          lang={lang}
          customerLists={customerLists}
          defaultListId={selectedListId !== 'all' ? selectedListId : customerLists[0]?.id}
          currentRep={effectiveRep}
          onConfirmImport={handleImportExcelRows}
        />
      )}

      {isInventoryModalOpen && (
        <InventoryModal
          isOpen={isInventoryModalOpen}
          onClose={() => setIsInventoryModalOpen(false)}
          items={inventory}
          lang={lang}
          onAddItem={handleAddInventoryItem}
          onUpdateItem={handleUpdateInventoryItem}
          onDeleteItem={handleDeleteInventoryItem}
        />
      )}

      {isDatabaseSchemaOpen && (
        <DatabaseSchemaModal
          isOpen={isDatabaseSchemaOpen}
          onClose={() => setIsDatabaseSchemaOpen(false)}
        />
      )}

      {isPaymentsHistoryOpen && (
        <PaymentsHistoryModal
          isOpen={isPaymentsHistoryOpen}
          onClose={handleClosePaymentsHistory}
          customerFilterId={customerPaymentsFilter}
          payments={
            customerPaymentsFilter
              ? (() => {
                  const filterTrim = String(customerPaymentsFilter).trim();
                  const normFilter = normalizeEntityName(customerPaymentsFilter);
                  const exactContractById = contractsWithLiveBalances.find((c) => String(c.id).trim() === filterTrim);
                  if (exactContractById) {
                    const targetCid = String(exactContractById.id).trim();
                    const targetNorm = normalizeEntityName(exactContractById.customerName);
                    return payments.filter((p) => {
                      const pCid = p.contractId ? String(p.contractId).trim() : '';
                      if (pCid) return pCid === targetCid;
                      return Boolean(p.customerName && targetNorm && normalizeEntityName(p.customerName) === targetNorm);
                    });
                  }
                  return payments.filter((p) => {
                    const pCid = p.contractId ? String(p.contractId).trim() : '';
                    if (pCid && pCid === filterTrim) return true;
                    if (p.customerName && normFilter && normalizeEntityName(p.customerName) === normFilter) return true;
                    return false;
                  });
                })()
              : payments
          }
          contracts={contractsWithLiveBalances}
          customerLists={customerLists}
          reps={reps}
          selectedListId={selectedListId}
          initialSubTab={paymentsHistoryInitialSubTab}
          lang={lang}
          currentRep={effectiveRep}
          onUpdatePayment={handleUpdatePayment}
          onUpdateMultiplePaymentsDate={handleUpdateMultiplePaymentsDate}
          onDeletePayment={handleDeletePayment}
          onDeleteMultiplePayments={handleDeleteMultiplePayments}
          onSettleExcessPayment={handleSettleExcessPayment}
          onPrintReceipt={(receipt) => {
            setActiveReceiptData(receipt);
            directPrintReceipt(receipt);
            showToast(isAr ? 'تم إرسال الوصل للطباعة المباشرة' : 'Receipt sent to printer');
          }}
        />
      )}

      {isRepsModalOpen && (
        <RepsManagementModal
          isOpen={isRepsModalOpen}
          onClose={() => setIsRepsModalOpen(false)}
          reps={reps}
          customerLists={customerLists}
          currentRep={effectiveRep}
          onSelectRep={(rep) => {
            setCurrentRep(rep);
            try {
              localStorage.setItem(REP_STORAGE_KEY, JSON.stringify(rep));
            } catch (e) {}
            setIsRepsModalOpen(false);
            showToast(isAr ? `تم التبديل إلى حساب: ${rep.name}` : `Switched to ${rep.name}`);
          }}
          onAddRep={handleAddRep}
          onUpdateRep={handleUpdateRep}
          onDeleteRep={handleDeleteRep}
          onOpenRepLiveMap={(repId) => {
            setCustomerMapsInitialContract(null);
            setCustomerMapsAutoDrawRoute(false);
            setCustomerMapsInitialRepId(repId);
            setCustomerMapsShowOnlineReps(false);
            setIsCustomerMapsModalOpen(true);
          }}
          lang={lang}
        />
      )}

      {isStatementModalOpen && (
        <CustomerStatementModal
          isOpen={isStatementModalOpen}
          onClose={handleCloseCustomerStatement}
          contracts={contractsWithLiveBalances}
          payments={payments}
          customerLists={customerLists}
          lang={lang}
          currentRep={currentRep}
        />
      )}

      {isSalesBoxModalOpen && (
        <SalesBoxModal
          isOpen={isSalesBoxModalOpen}
          onClose={() => setIsSalesBoxModalOpen(false)}
          contracts={contractsWithLiveBalances}
          customerLists={customerLists}
          inventory={inventory}
          reps={reps}
          currentRep={currentRep}
          lang={lang}
          onOpenCustomerHistory={(contract) => {
            setSelectedContract(contract);
            navigateTab('customers');
            setShowCustomerList(false);
          }}
        />
      )}

      {isPrinterSettingsOpen && (
        <PrinterSettingsModal
          isOpen={isPrinterSettingsOpen}
          onClose={() => setIsPrinterSettingsOpen(false)}
          lang={lang}
          onOpenServerQueries={() => setIsServerQueriesOpen(true)}
          onOpenImportExcel={() => setIsImportExcelModalOpen(true)}
          currentRep={currentRep}
          isAdmin={isAdmin}
        />
      )}

      {isBackgroundSyncOpen && (
        <BackgroundSyncModal
          isOpen={isBackgroundSyncOpen}
          onClose={() => setIsBackgroundSyncOpen(false)}
          lang={lang}
        />
      )}

      {isServerQueriesOpen && (
        <ServerQueriesModal
          isOpen={isServerQueriesOpen}
          onClose={() => setIsServerQueriesOpen(false)}
          lang={lang}
          appContracts={contractsWithLiveBalances}
          appPayments={payments}
          appFunds={funds}
          appInventory={inventory}
          appEmployees={employees}
          appReps={reps}
          appCustomerLists={customerLists}
          onRefreshApp={async () => {
            await verifyAndReconcileWithServer().catch(() => {});
            await forceRefreshAllDataFromPostgres();
          }}
          onDeleteAllCustomersAndPayments={handleDeleteAllCustomersAndPayments}
        />
      )}

      {isOfflineConflictsOpen && (
        <OfflinePaymentConflictsModal
          isOpen={isOfflineConflictsOpen}
          onClose={() => setIsOfflineConflictsOpen(false)}
          conflicts={paymentConflicts}
          contracts={contractsWithLiveBalances}
          currentRep={currentRep}
          onResolveConflict={handleResolveConflict}
          onRejectConflict={async (conflict) => {
            try {
              setPaymentConflicts((prev) => prev.filter((c) => c.id !== conflict.id));
              await rejectPaymentConflictInFirestore(
                conflict,
                currentRep?.name || 'المدير'
              );
              showToast(isAr ? 'تم إلغاء الدفعة المعلقة بنجاح' : 'Payment conflict rejected');
            } catch (err: any) {
              console.error('Error rejecting payment conflict:', err);
              showToast(isAr ? `حدث خطأ أثناء الإلغاء: ${err?.message || err}` : `Error rejecting conflict: ${err?.message || err}`);
            }
          }}
          lang={lang}
        />
      )}

      {/* Add Appointment Modal */}
      {isAddAppointmentModalOpen && (
        <AddAppointmentModal
          isOpen={isAddAppointmentModalOpen}
          onClose={() => setIsAddAppointmentModalOpen(false)}
          contract={selectedContractForAppointment}
          currentRep={currentRep}
          lang={lang}
          onSaveAppointment={handleSaveAppointment}
        />
      )}

      {/* Appointments Box Modal */}
      {isAppointmentsBoxModalOpen && (
        <AppointmentsBoxModal
          isOpen={isAppointmentsBoxModalOpen}
          onClose={() => setIsAppointmentsBoxModalOpen(false)}
          appointments={appointments}
          customerLists={customerLists}
          contracts={contractsWithLiveBalances}
          currentRep={currentRep}
          isAdmin={isAdmin}
          lang={lang}
          onDeleteAppointment={handleDeleteAppointment}
          onUpdateAppointment={handleUpdateAppointment}
          onOpenAddModal={() => {
            if (contractsWithLiveBalances.length > 0) {
              setSelectedContractForAppointment(contractsWithLiveBalances[0]);
              setIsAddAppointmentModalOpen(true);
            }
          }}
          onSelectCustomer={(contract) => {
            setSelectedContract(contract);
            setIsAppointmentsBoxModalOpen(false);
          }}
        />
      )}

      {/* Customer Maps Modal (صندوق خرائط الزبائن ومواقع المندوبين المباشرة) */}
      {isCustomerMapsModalOpen && (
        <CustomerMapsModal
          isOpen={isCustomerMapsModalOpen}
          onClose={() => {
            setIsCustomerMapsModalOpen(false);
            setCustomerMapsInitialContract(null);
            setCustomerMapsAutoDrawRoute(false);
            setCustomerMapsInitialRepId(null);
            setCustomerMapsShowOnlineReps(false);
          }}
          contracts={contractsWithLiveBalances}
          customerLists={customerLists}
          customers={customers}
          currentRep={currentRep}
          isAdmin={isAdmin}
          lang={lang}
          initialCustomer={customerMapsInitialContract}
          autoDrawRoute={customerMapsAutoDrawRoute}
          initialRepId={customerMapsInitialRepId}
          initialShowOnlineReps={customerMapsShowOnlineReps}
          reps={reps}
          onSelectCustomer={(contract) => {
            setSelectedContract(contract);
            setIsCustomerMapsModalOpen(false);
          }}
          onViewCustomerPayments={(contract) => {
            setCustomerPaymentsFilter(contract.id);
            setIsPaymentsHistoryOpen(true);
          }}
        />
      )}



      {/* Bulk Move Selected Customers Modal */}
      {isBulkMoveModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 dir-rtl"
          onClick={() => {
            if (!isProcessingBulkContracts) {
              setIsBulkMoveModalOpen(false);
              setSingleMoveContract(null);
            }
          }}
        >
          <div
            className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-700/60">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400">
                  <ArrowRightLeft className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                    {singleMoveContract
                      ? (isAr ? 'نقل الزبون إلى قائمة أخرى' : 'Move Customer')
                      : (isAr ? `نقل (${selectedContractIds.length}) زبون محدد` : `Move ${selectedContractIds.length} Selected`)}
                  </h3>
                  {singleMoveContract && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 font-bold truncate">
                      {singleMoveContract.customerName}
                    </p>
                  )}
                </div>
              </div>
              <button
                type="button"
                disabled={isProcessingBulkContracts}
                onClick={() => {
                  setIsBulkMoveModalOpen(false);
                  setSingleMoveContract(null);
                }}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                {isAr ? 'اختر القائمة المطلوب النقل إليها:' : 'Select destination list:'}
              </p>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {allowedMoveLists
                  .filter((l) => !singleMoveContract || l.id !== singleMoveContract.listId)
                  .map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      disabled={isProcessingBulkContracts}
                      onClick={() => handleBulkMoveCustomers(l.id, l.name)}
                      className="w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-indigo-50 dark:bg-slate-900/60 dark:hover:bg-indigo-950/60 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 text-slate-800 dark:text-slate-200 font-extrabold text-xs transition-all flex items-center justify-between group cursor-pointer disabled:opacity-50"
                    >
                      <span>{l.name}</span>
                      <ArrowRightLeft className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors" />
                    </button>
                  ))}
              </div>
            </div>

            <button
              type="button"
              disabled={isProcessingBulkContracts}
              onClick={() => {
                setIsBulkMoveModalOpen(false);
                setSingleMoveContract(null);
              }}
              className="w-full py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 font-extrabold text-xs transition-colors cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      {/* Bulk Delete Selected Customers Confirmation Modal */}
      {isBulkDeleteConfirmOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150 dir-rtl"
          onClick={() => {
            if (!isProcessingBulkContracts) setIsBulkDeleteConfirmOpen(false);
          }}
        >
          <div
            className="bg-white dark:bg-slate-800 border border-rose-300 dark:border-rose-800 rounded-2xl w-full max-w-sm p-5 shadow-2xl space-y-4 text-right"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <div className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-sm text-slate-900 dark:text-slate-100">
                  {isAr ? 'تأكيد حذف الزبائن المحددين' : 'Confirm Bulk Delete'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-bold mt-0.5">
                  {isAr
                    ? `سيتم حذف (${selectedContractIds.length}) زبون بشكل نهائي. هل أنت متأكد؟`
                    : `Permanently delete ${selectedContractIds.length} selected customers?`}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={isProcessingBulkContracts}
                onClick={() => setIsBulkDeleteConfirmOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 text-slate-700 dark:text-slate-200 font-extrabold text-xs cursor-pointer"
              >
                {isAr ? 'تراجع' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isProcessingBulkContracts}
                onClick={handleBulkDeleteCustomers}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {isProcessingBulkContracts ? (
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{isAr ? `نعم، حذف (${selectedContractIds.length})` : 'Yes, Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Floating 3-Dots Action Menu (Move / Edit / Delete) */}
      {openRowActionsMenu && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          style={{
            position: 'fixed',
            top: openRowActionsMenu.top !== null ? `${openRowActionsMenu.top}px` : undefined,
            bottom: openRowActionsMenu.bottom !== null ? `${openRowActionsMenu.bottom}px` : undefined,
            left: `${openRowActionsMenu.left}px`,
          }}
          className="z-50 w-44 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xl p-1.5 space-y-1 dir-rtl animate-in fade-in zoom-in-95 duration-100"
        >
          {canEdit && (
            <button
              type="button"
              onClick={(e) => {
                const c = openRowActionsMenu.contract;
                setOpenRowActionsMenu(null);
                handleEditContractCard(e, c);
              }}
              className="w-full px-3 py-2 rounded-lg text-right text-xs font-black text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Edit3 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-300" />
              <span>{isAr ? 'تعديل' : 'Edit'}</span>
            </button>
          )}
          {canMoveCustomerPerm && allowedMoveLists.length > 0 && (
            <button
              type="button"
              onClick={() => {
                const c = openRowActionsMenu.contract;
                setOpenRowActionsMenu(null);
                setSingleMoveContract(c);
                setIsBulkMoveModalOpen(true);
              }}
              className="w-full px-3 py-2 rounded-lg text-right text-xs font-black text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 flex items-center gap-2 cursor-pointer transition-colors"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>{isAr ? 'نقل للقائمة' : 'Move to List'}</span>
            </button>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={(e) => {
                const c = openRowActionsMenu.contract;
                setOpenRowActionsMenu(null);
                handleDeleteContractCard(e, c);
              }}
              className="w-full px-3 py-2 rounded-lg text-right text-xs font-black text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>{isAr ? 'حذف' : 'Delete'}</span>
            </button>
          )}
        </div>
      )}
        </div>
      </div>

      {/* Toast Notification Banner */}
      {toastMessage && (
        <div
          onClick={() => setToastMessage(null)}
          className="fixed bottom-10 left-1/2 -translate-x-1/2 z-[100] px-4 py-2.5 rounded-2xl bg-slate-900/95 text-white dark:bg-slate-100 dark:text-slate-900 text-xs font-extrabold shadow-2xl backdrop-blur-sm animate-in fade-in slide-in-from-bottom-2 duration-200 dir-rtl cursor-pointer select-none"
        >
          {toastMessage}
        </div>
      )}
    </WindowsDesktopFrame>
  );
}
