import React, { useState } from 'react';
import {
  Users,
  Wallet,
  CalendarClock,
  MapPinned,
  HandCoins,
  Settings,
  ShoppingCart,
  History,
  TrendingUp,
  Building2,
  ChevronDown,
  ChevronLeft,
  LayoutGrid,
  UserPlus,
  FolderKanban,
  Receipt,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { ActiveTab, Language, SalesRepresentative } from '../types';

export interface DesktopSidebarProps {
  isOpen?: boolean;
  onToggleOpen?: () => void;
  activeModalId?: string | null;
  lang: Language;
  activeTab: ActiveTab;
  currentRep: SalesRepresentative | null;
  canSell?: boolean;
  uniqueAllCustomersCount: number;
  uniqueRepCustomersCount: number;
  repsCount: number;
  contractsCount: number;
  appointmentsCount: number;
  accessibleContractsWithLocationCount: number;
  inventoryCount: number;
  fundsCount: number;
  employeesCount: number;
  repTodayPaymentsCount: number;
  repTodayCollected: number;
  todayAllCollected: number;
  currentRepDebt: number;
  onOpenCustomers: () => void;
  onOpenAddCustomerModal?: () => void;
  onOpenStatementModal?: () => void;
  onOpenRepsPaymentsSummary: () => void;
  onOpenSalesBox: () => void;
  onOpenAppointmentsBox: () => void;
  onOpenCustomerMaps: (showOnlineReps: boolean) => void;
  onOpenPaymentsHistory: () => void;
  onOpenPaymentsHistorySubTab?: (subTab: 'customers' | 'reps') => void;
  onOpenInventory: () => void;
  onOpenRepsModal: () => void;
  onOpenFunds: () => void;
  onOpenEmployees: () => void;
  onOpenSettings: () => void;
}

interface SidebarSubItem {
  id: string;
  title: string;
  badge?: string;
  icon: React.ReactNode;
  iconStyle: string;
  onClick: () => void;
}

interface SidebarBoxItem {
  id: string;
  title: string;
  badge?: string;
  alertBadge?: boolean;
  icon: React.ReactNode;
  iconStyle: string;
  isActive?: boolean;
  onClick: () => void;
  subItems?: SidebarSubItem[];
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  isOpen = true,
  onToggleOpen,
  activeModalId = null,
  lang,
  activeTab,
  currentRep,
  canSell = true,
  uniqueAllCustomersCount,
  uniqueRepCustomersCount,
  repsCount,
  contractsCount,
  appointmentsCount,
  accessibleContractsWithLocationCount,
  inventoryCount,
  fundsCount,
  employeesCount,
  repTodayPaymentsCount,
  repTodayCollected,
  todayAllCollected,
  currentRepDebt,
  onOpenCustomers,
  onOpenAddCustomerModal,
  onOpenStatementModal,
  onOpenRepsPaymentsSummary,
  onOpenSalesBox,
  onOpenAppointmentsBox,
  onOpenCustomerMaps,
  onOpenPaymentsHistory,
  onOpenPaymentsHistorySubTab,
  onOpenInventory,
  onOpenRepsModal,
  onOpenFunds,
  onOpenEmployees,
  onOpenSettings,
}) => {
  const isAr = lang === 'ar';
  const isAdmin = currentRep?.role === 'admin';
  const [expandedGroupId, setExpandedGroupId] = useState<string | null>(null);

  const toggleGroupExpand = (id: string) => {
    setExpandedGroupId((prev) => (prev === id ? null : id));
  };

  const isCustomersActive = !activeModalId && (activeTab === 'customers' || activeTab === 'home');

  const customerSubItems: SidebarSubItem[] = [
    ...(canSell && onOpenAddCustomerModal
      ? [
          {
            id: 'add-customer',
            title: isAr ? 'إضافة زبون' : 'Add Customer',
            icon: <UserPlus className="w-3.5 h-3.5" />,
            iconStyle: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
            onClick: onOpenAddCustomerModal,
          },
        ]
      : []),
    ...(onOpenStatementModal
      ? [
          {
            id: 'statement',
            title: isAr ? 'كشف الحساب' : 'Statement',
            icon: <FolderKanban className="w-3.5 h-3.5" />,
            iconStyle: 'bg-indigo-500/25 text-indigo-300 border-indigo-400/50',
            onClick: onOpenStatementModal,
          },
        ]
      : []),
  ];

  const paymentsHistorySubItems: SidebarSubItem[] = [
    {
      id: 'customer-payments',
      title: isAr ? 'تسديدات الزبائن' : 'Customer Payments',
      badge: isAdmin
        ? `${todayAllCollected.toLocaleString('en-US')}`
        : `${repTodayCollected.toLocaleString('en-US')}`,
      icon: <Receipt className="w-3.5 h-3.5" />,
      iconStyle: 'bg-cyan-500/20 text-cyan-300 border-cyan-400/50',
      onClick: () =>
        onOpenPaymentsHistorySubTab
          ? onOpenPaymentsHistorySubTab('customers')
          : onOpenPaymentsHistory(),
    },
    {
      id: 'reps-payments',
      title: isAr ? 'تسديدات المندوبين' : 'Reps Payments',
      badge: isAdmin ? `${repsCount}` : `${repTodayPaymentsCount}`,
      icon: <Wallet className="w-3.5 h-3.5" />,
      iconStyle: 'bg-amber-500/25 text-amber-300 border-amber-400/50',
      onClick: () =>
        onOpenPaymentsHistorySubTab
          ? onOpenPaymentsHistorySubTab('reps')
          : onOpenRepsPaymentsSummary(),
    },
  ];

  const boxItems: SidebarBoxItem[] = isAdmin
    ? [
        {
          id: 'customers',
          title: isAr ? 'قسم الزبائن' : 'Customers',
          badge: `${uniqueAllCustomersCount}`,
          icon: <Users className="w-3.5 h-3.5" />,
          iconStyle: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
          isActive: isCustomersActive || activeModalId === 'statement' || activeModalId === 'add-customer',
          onClick: () => {
            if (!isCustomersActive) {
              onOpenCustomers();
              setExpandedGroupId('customers');
            } else {
              toggleGroupExpand('customers');
            }
          },
          subItems: customerSubItems,
        },
        {
          id: 'payments-history',
          title: isAr ? 'سجل التسديدات' : 'Payments History',
          badge: `${todayAllCollected.toLocaleString('en-US')}`,
          icon: <History className="w-3.5 h-3.5" />,
          iconStyle: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
          isActive: activeModalId === 'payments-history' || activeModalId === 'reps-payments',
          onClick: () => toggleGroupExpand('payments-history'),
          subItems: paymentsHistorySubItems,
        },
        {
          id: 'sales-box',
          title: isAr ? 'صندوق المبيعات والشراء' : 'Sales & Purchase',
          badge: `${contractsCount}`,
          icon: <ShoppingCart className="w-3.5 h-3.5" />,
          iconStyle: 'bg-orange-500/20 text-orange-300 border-orange-400/50',
          isActive: activeModalId === 'sales-box',
          onClick: onOpenSalesBox,
        },
        {
          id: 'appointments',
          title: isAr ? 'صندوق المواعيد' : 'Appointments',
          badge: `${appointmentsCount}`,
          icon: <CalendarClock className="w-3.5 h-3.5" />,
          iconStyle: 'bg-amber-400/25 text-amber-300 border-amber-400/60',
          isActive: activeModalId === 'appointments',
          onClick: onOpenAppointmentsBox,
        },
        {
          id: 'maps',
          title: isAr ? 'خرائط الزبائن' : 'Maps',
          badge: `${accessibleContractsWithLocationCount}`,
          icon: <MapPinned className="w-3.5 h-3.5" />,
          iconStyle: 'bg-rose-500/20 text-rose-300 border-rose-400/50',
          isActive: activeModalId === 'maps',
          onClick: () => onOpenCustomerMaps(true),
        },
        {
          id: 'inventory',
          title: isAr ? 'المخزن والمواد' : 'Inventory',
          badge: `${inventoryCount}`,
          icon: <TrendingUp className="w-3.5 h-3.5" />,
          iconStyle: 'bg-violet-500/20 text-violet-300 border-violet-400/50',
          isActive: !activeModalId && activeTab === 'inventory',
          onClick: onOpenInventory,
        },
        {
          id: 'reps-management',
          title: isAr ? 'إدارة المندوبين' : 'Reps Mgmt',
          badge: `${repsCount}`,
          icon: <Building2 className="w-3.5 h-3.5" />,
          iconStyle: 'bg-blue-500/20 text-blue-300 border-blue-400/50',
          isActive: activeModalId === 'reps-management',
          onClick: onOpenRepsModal,
        },
        {
          id: 'funds',
          title: isAr ? 'الصناديق والخزائن' : 'Funds',
          badge: `${fundsCount}`,
          icon: <Wallet className="w-3.5 h-3.5" />,
          iconStyle: 'bg-yellow-500/20 text-yellow-300 border-yellow-400/50',
          isActive: !activeModalId && activeTab === 'funds',
          onClick: onOpenFunds,
        },
        {
          id: 'employees',
          title: isAr ? 'الديون والسلف' : 'Debts & Loans',
          badge: `${employeesCount}`,
          icon: <HandCoins className="w-3.5 h-3.5" />,
          iconStyle: 'bg-red-500/20 text-red-300 border-red-400/50',
          isActive: !activeModalId && activeTab === 'employees',
          onClick: onOpenEmployees,
        },
        {
          id: 'settings',
          title: isAr ? 'الإعدادات والمزامنة' : 'Settings',
          badge: isAr ? 'ضبط' : 'Config',
          icon: <Settings className="w-3.5 h-3.5" />,
          iconStyle: 'bg-teal-400/20 text-teal-200 border-teal-300/50',
          isActive: activeModalId === 'settings',
          onClick: onOpenSettings,
        },
      ]
    : [
        {
          id: 'customers',
          title: isAr ? 'قسم الزبائن' : 'Customers',
          badge: `${uniqueRepCustomersCount}`,
          icon: <Users className="w-3.5 h-3.5" />,
          iconStyle: 'bg-sky-500/20 text-sky-300 border-sky-400/50',
          isActive: isCustomersActive || activeModalId === 'statement' || activeModalId === 'add-customer',
          onClick: () => {
            if (!isCustomersActive) {
              onOpenCustomers();
              setExpandedGroupId('customers');
            } else {
              toggleGroupExpand('customers');
            }
          },
          subItems: customerSubItems,
        },
        {
          id: 'payments-history',
          title: isAr ? 'سجل التسديدات' : 'Payments History',
          badge: `${repTodayPaymentsCount}`,
          icon: <History className="w-3.5 h-3.5" />,
          iconStyle: 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50',
          isActive: activeModalId === 'payments-history' || activeModalId === 'reps-payments',
          onClick: () => toggleGroupExpand('payments-history'),
          subItems: paymentsHistorySubItems,
        },
        {
          id: 'appointments',
          title: isAr ? 'صندوق المواعيد' : 'Appointments',
          badge: `${appointmentsCount}`,
          icon: <CalendarClock className="w-3.5 h-3.5" />,
          iconStyle: 'bg-amber-400/25 text-amber-300 border-amber-400/60',
          isActive: activeModalId === 'appointments',
          onClick: onOpenAppointmentsBox,
        },
        {
          id: 'maps',
          title: isAr ? 'خرائط الزبائن' : 'Maps',
          badge: `${accessibleContractsWithLocationCount}`,
          icon: <MapPinned className="w-3.5 h-3.5" />,
          iconStyle: 'bg-rose-500/20 text-rose-300 border-rose-400/50',
          isActive: activeModalId === 'maps',
          onClick: () => onOpenCustomerMaps(false),
        },
        {
          id: 'employees',
          title: isAr ? 'ديوني والسلف' : 'My Debts',
          badge: `${currentRepDebt.toLocaleString('en-US')}`,
          alertBadge: currentRepDebt > 0,
          icon: <HandCoins className="w-3.5 h-3.5" />,
          iconStyle: 'bg-red-500/20 text-red-300 border-red-400/50',
          isActive: !activeModalId && activeTab === 'employees',
          onClick: onOpenEmployees,
        },
        {
          id: 'settings',
          title: isAr ? 'الضبط والمزامنة' : 'Settings',
          badge: isAr ? 'ضبط' : 'Config',
          icon: <Settings className="w-3.5 h-3.5" />,
          iconStyle: 'bg-teal-400/20 text-teal-200 border-teal-300/50',
          isActive: activeModalId === 'settings',
          onClick: onOpenSettings,
        },
      ];

  // Compact folded mode — ONLY entered when user explicitly clicks "طي"
  if (!isOpen) {
    return (
      <aside
        dir={isAr ? 'rtl' : 'ltr'}
        className="w-12 shrink-0 bg-[#0d3b38] text-white border-l border-teal-800/90 flex flex-col items-center z-30 shadow-xl transition-all duration-200"
      >
        <div className="w-full py-2 border-b border-teal-800/80 flex items-center justify-center bg-[#0b312f] shrink-0">
          <button
            type="button"
            onClick={onToggleOpen}
            className="w-8 h-8 rounded-lg bg-teal-600/80 hover:bg-teal-500 border border-teal-400/60 flex items-center justify-center text-white cursor-pointer shadow-xs transition-colors"
            title={isAr ? 'فتح القائمة الجانبية' : 'Expand Sidebar'}
          >
            <PanelRightOpen className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 w-full overflow-y-auto py-2 px-1.5 flex flex-col items-center gap-1.5">
          {boxItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.subItems && item.subItems.length > 0 && item.id === 'payments-history') {
                  onOpenPaymentsHistory();
                } else {
                  item.onClick();
                }
              }}
              className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer transition-all relative ${
                item.isActive
                  ? 'bg-[#175e59] border-teal-300 ring-1 ring-teal-300/50 shadow-sm'
                  : 'bg-[#134e4a] border-teal-700 hover:border-teal-400 hover:bg-[#165954]'
              }`}
              title={item.title}
            >
              <span className={`w-6 h-6 rounded-lg border flex items-center justify-center ${item.iconStyle}`}>
                {item.icon}
              </span>
              {item.alertBadge && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-red-500 animate-ping" />
              )}
            </button>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside
      dir={isAr ? 'rtl' : 'ltr'}
      className="w-56 sm:w-60 md:w-64 shrink-0 bg-[#0d3b38] text-white border-l border-teal-800/90 flex flex-col z-30 shadow-xl transition-all duration-200"
    >
      {/* Top Sidebar Header with explicit "طي" button (Sidebar never closes unless "طي" is clicked) */}
      <div className="px-2.5 py-2 border-b border-teal-800/80 flex items-center justify-between gap-2 bg-[#0b312f] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-teal-500/25 border border-teal-400/50 flex items-center justify-center text-teal-200 shrink-0 shadow-xs">
            <LayoutGrid className="w-3.5 h-3.5" />
          </div>
          <div className="text-[11px] font-black text-white truncate">
            {isAr ? 'القائمة الجانبية' : 'Sidebar Menu'}
          </div>
        </div>

        {onToggleOpen && (
          <button
            type="button"
            onClick={onToggleOpen}
            className="px-2 py-1 rounded-lg bg-[#134e4a] hover:bg-teal-700 border border-teal-600/80 text-teal-100 hover:text-white text-[10.5px] font-black inline-flex items-center gap-1 shrink-0 cursor-pointer transition-colors"
            title={isAr ? 'طي القائمة الجانبية' : 'Fold Sidebar'}
          >
            <PanelRightClose className="w-3.5 h-3.5" />
            <span>{isAr ? 'طي' : 'Fold'}</span>
          </button>
        )}
      </div>

      {/* Scrollable Sidebar Body — Always visible directly (NO upward collapse) */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
        {boxItems.map((item) => {
          const hasSubItems = Boolean(item.subItems && item.subItems.length > 0);
          const isGroupExpanded = expandedGroupId === item.id;

          return (
            <div key={item.id} className="space-y-1">
              <div
                className={`w-full rounded-xl transition-all flex items-center justify-between gap-1 border group shadow-2xs ${
                  item.isActive
                    ? 'bg-[#175e59] border-teal-300 shadow-xs ring-1 ring-teal-300/40 text-white font-black'
                    : 'bg-[#134e4a] border-teal-700 hover:border-teal-400 hover:bg-[#165954] text-teal-100 font-bold'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (!hasSubItems) {
                      setExpandedGroupId(null);
                    }
                    item.onClick();
                  }}
                  className="flex-1 min-w-0 px-2 py-1.5 text-right cursor-pointer flex items-center justify-between gap-1.5"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 shadow-2xs ${item.iconStyle}`}
                    >
                      {item.icon}
                    </span>
                    <span className="text-[11px] truncate tracking-tight">
                      {item.title}
                    </span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[9px] font-black px-1.5 py-0.5 rounded-md border whitespace-nowrap shrink-0 ${
                        item.alertBadge
                          ? 'bg-red-600 text-white border-red-400 animate-pulse'
                          : 'bg-teal-950 text-teal-100 border-teal-600/80'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>

                {hasSubItems ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleGroupExpand(item.id);
                    }}
                    className="pl-2 pr-1 py-1.5 text-teal-200 hover:text-white cursor-pointer shrink-0"
                    title={isAr ? 'إظهار / إخفاء الفرعيات' : 'Toggle sub-items'}
                  >
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform duration-200 ${
                        isGroupExpanded ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                ) : (
                  <span className="pl-2 text-teal-200 pointer-events-none shrink-0">
                    <ChevronLeft className="w-3 h-3 rtl:rotate-0 ltr:rotate-180 group-hover:-translate-x-0.5 transition-transform" />
                  </span>
                )}
              </div>

              {/* Nested Sub-Items under الزبائن and سجل التسديدات */}
              {hasSubItems && isGroupExpanded && (
                <div className="pr-3 pl-1 space-y-1 border-r-2 border-teal-600/50 mr-2.5">
                  {item.subItems!.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={sub.onClick}
                      className="w-full rounded-lg px-2 py-1.5 text-right transition-all cursor-pointer flex items-center justify-between gap-1.5 border bg-[#0f423e] border-teal-700/70 hover:border-teal-400 hover:bg-[#15524d] text-teal-100 font-bold group shadow-2xs"
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${sub.iconStyle}`}
                        >
                          {sub.icon}
                        </span>
                        <span className="text-[10.5px] truncate tracking-tight">
                          {sub.title}
                        </span>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {sub.badge && (
                          <span className="text-[8.5px] font-black px-1.5 py-0.5 rounded-md bg-teal-950/90 text-teal-100 border border-teal-700/80 whitespace-nowrap">
                            {sub.badge}
                          </span>
                        )}
                        <ChevronLeft className="w-2.5 h-2.5 text-teal-300 rtl:rotate-0 ltr:rotate-180 group-hover:-translate-x-0.5 transition-transform" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
