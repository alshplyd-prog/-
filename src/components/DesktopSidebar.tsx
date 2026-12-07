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
  PanelRightClose,
  PanelRightOpen,
  Boxes,
  LayoutGrid,
} from 'lucide-react';
import { ActiveTab, Language, SalesRepresentative } from '../types';

export interface DesktopSidebarProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  lang: Language;
  activeTab: ActiveTab;
  currentRep: SalesRepresentative | null;
  // Counts & stats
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
  // Navigation & Modal callbacks
  onOpenCustomers: () => void;
  onOpenRepsPaymentsSummary: () => void;
  onOpenSalesBox: () => void;
  onOpenAppointmentsBox: () => void;
  onOpenCustomerMaps: (showOnlineReps: boolean) => void;
  onOpenPaymentsHistory: () => void;
  onOpenInventory: () => void;
  onOpenRepsModal: () => void;
  onOpenFunds: () => void;
  onOpenEmployees: () => void;
  onOpenSettings: () => void;
}

interface SidebarBoxItem {
  id: string;
  title: string;
  subtitle: string;
  badge?: string;
  subBadge?: string;
  alertBadge?: boolean;
  icon: React.ReactNode;
  isActive?: boolean;
  onClick: () => void;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  isOpen,
  onToggleOpen,
  lang,
  activeTab,
  currentRep,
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
  onOpenRepsPaymentsSummary,
  onOpenSalesBox,
  onOpenAppointmentsBox,
  onOpenCustomerMaps,
  onOpenPaymentsHistory,
  onOpenInventory,
  onOpenRepsModal,
  onOpenFunds,
  onOpenEmployees,
  onOpenSettings,
}) => {
  const isAr = lang === 'ar';
  const isAdmin = currentRep?.role === 'admin';
  const [isBoxesDropdownOpen, setIsBoxesDropdownOpen] = useState(true);

  const isCustomersActive = activeTab === 'customers' || activeTab === 'home';

  const boxItems: SidebarBoxItem[] = isAdmin
    ? [
        {
          id: 'customers',
          title: isAr ? 'قسم الزبائن' : 'Customers Section',
          subtitle: isAr ? 'عرض الزبائن وتحديد القوائم والتسديدات' : 'View clients & payments',
          badge: `${uniqueAllCustomersCount} ${isAr ? 'زبون' : 'Clients'}`,
          icon: <Users className="w-5 h-5" />,
          isActive: isCustomersActive,
          onClick: onOpenCustomers,
        },
        {
          id: 'reps-payments',
          title: isAr ? 'صندوق تسديدات المندوبين' : 'Reps Payments Box',
          subtitle: isAr ? 'تصفية وحصيلة تسديدات المندوبين' : 'Rep payment collections',
          badge: `${repsCount} ${isAr ? 'مندوب' : 'Reps'}`,
          icon: <Wallet className="w-5 h-5" />,
          onClick: onOpenRepsPaymentsSummary,
        },
        {
          id: 'sales-box',
          title: isAr ? 'صندوق المبيعات والشراء' : 'Sales & Purchase Box',
          subtitle: isAr ? 'عرض المبيعات وتصفية القوائم' : 'View sales & filter lists',
          badge: `${contractsCount} ${isAr ? 'عملية' : 'Sales'}`,
          icon: <ShoppingCart className="w-5 h-5" />,
          onClick: onOpenSalesBox,
        },
        {
          id: 'appointments',
          title: isAr ? 'صندوق المواعيد' : 'Appointments Box',
          subtitle: isAr ? 'المواعيد المستحقة والتنبيهات' : 'Scheduled reminders',
          badge: `${appointmentsCount} ${isAr ? 'موعد' : 'Appts'}`,
          icon: <CalendarClock className="w-5 h-5" />,
          onClick: onOpenAppointmentsBox,
        },
        {
          id: 'maps',
          title: isAr ? 'خرائط الزبائن والمندوبين' : 'Customer & Rep Maps',
          subtitle: isAr ? 'المواقع المباشرة على الخريطة' : 'Live GPS map pins',
          badge: `${accessibleContractsWithLocationCount} ${isAr ? 'موقع' : 'Pins'}`,
          icon: <MapPinned className="w-5 h-5" />,
          onClick: () => onOpenCustomerMaps(true),
        },
        {
          id: 'payments-history',
          title: isAr ? 'صندوق سجل التسديدات' : 'Payments History Box',
          subtitle: isAr ? 'سجل التسديدات وكشف الحساب' : 'Payments & ledger',
          badge: `${todayAllCollected.toLocaleString('en-US')} ${isAr ? 'د.ع اليوم' : 'IQD'}`,
          icon: <History className="w-5 h-5" />,
          onClick: onOpenPaymentsHistory,
        },
        {
          id: 'inventory',
          title: isAr ? 'صندوق المخزن والمواد' : 'Inventory & Stock',
          subtitle: isAr ? 'إدارة المواد والكميات المتوفرة' : 'Manage stock items',
          badge: `${inventoryCount} ${isAr ? 'مادة' : 'Items'}`,
          icon: <TrendingUp className="w-5 h-5" />,
          isActive: activeTab === 'inventory',
          onClick: onOpenInventory,
        },
        {
          id: 'reps-management',
          title: isAr ? 'صندوق إدارة المندوبين' : 'Reps Management Box',
          subtitle: isAr ? 'حسابات المندوبين والصلاحيات' : 'Manage reps & permissions',
          badge: `${repsCount} ${isAr ? 'مندوب' : 'Reps'}`,
          icon: <Building2 className="w-5 h-5" />,
          onClick: onOpenRepsModal,
        },
        {
          id: 'funds',
          title: isAr ? 'الصناديق والخزائن' : 'Funds & Treasury',
          subtitle: isAr ? 'سحب وإيداع وتحويلات مالية' : 'Cash & transfers',
          badge: `${fundsCount} ${isAr ? 'صندوق' : 'Funds'}`,
          icon: <Wallet className="w-5 h-5" />,
          isActive: activeTab === 'funds',
          onClick: onOpenFunds,
        },
        {
          id: 'employees',
          title: isAr ? 'صندوق الديون والسلف' : 'Debts & Loans Box',
          subtitle: isAr ? 'ديون وسلف الموظفين والخزائن' : 'Staff loans & repayments',
          badge: `${employeesCount} ${isAr ? 'موظف' : 'Staff'}`,
          icon: <HandCoins className="w-5 h-5" />,
          isActive: activeTab === 'employees',
          onClick: onOpenEmployees,
        },
        {
          id: 'settings',
          title: isAr ? 'الإعدادات والمزامنة الشاملة' : 'Settings & Sync',
          subtitle: isAr ? 'الضبط، المزامنة وطابعة البلوتوث' : 'System, audit & printer',
          badge: isAr ? 'الضبط' : 'Config',
          icon: <Settings className="w-5 h-5" />,
          onClick: onOpenSettings,
        },
      ]
    : [
        {
          id: 'customers',
          title: isAr ? 'قسم الزبائن' : 'Customers Section',
          subtitle: isAr ? 'عرض الزبائن والتحصيل اليومي' : 'Clients & daily collection',
          badge: `${uniqueRepCustomersCount} ${isAr ? 'زبون' : 'Clients'}`,
          icon: <Users className="w-5 h-5" />,
          isActive: isCustomersActive,
          onClick: onOpenCustomers,
        },
        {
          id: 'reps-payments',
          title: isAr ? 'صندوق تسديدات المندوبين' : 'Reps Payments Box',
          subtitle: isAr ? 'حصيلة تسديدات اليوم والتصفية' : 'Today payment summary',
          badge: `${repTodayPaymentsCount} ${isAr ? 'اليوم' : 'Today'}`,
          subBadge: `${repTodayCollected.toLocaleString('en-US')} ${isAr ? 'د.ع' : 'IQD'}`,
          icon: <Wallet className="w-5 h-5" />,
          onClick: onOpenRepsPaymentsSummary,
        },
        {
          id: 'appointments',
          title: isAr ? 'صندوق المواعيد' : 'Appointments Box',
          subtitle: isAr ? 'المواعيد المستحقة والتنبيهات' : 'Scheduled reminders',
          badge: `${appointmentsCount} ${isAr ? 'موعد' : 'Appts'}`,
          icon: <CalendarClock className="w-5 h-5" />,
          onClick: onOpenAppointmentsBox,
        },
        {
          id: 'maps',
          title: isAr ? 'صندوق خرائط الزبائن' : 'Customer Maps Box',
          subtitle: isAr ? 'مواقع الزبائن والتوجيه المباشر' : 'Customer pins & GPS',
          badge: `${accessibleContractsWithLocationCount} ${isAr ? 'موقع' : 'Pins'}`,
          icon: <MapPinned className="w-5 h-5" />,
          onClick: () => onOpenCustomerMaps(false),
        },
        {
          id: 'employees',
          title: isAr ? 'صندوق ديوني والسلف' : 'My Debts & Loans',
          subtitle: isAr ? 'عرض السلف والديون الخاصة بي' : 'My debt & loan history',
          badge: `${currentRepDebt.toLocaleString('en-US')} ${isAr ? 'د.ع' : 'IQD'}`,
          alertBadge: currentRepDebt > 0,
          icon: <HandCoins className="w-5 h-5" />,
          isActive: activeTab === 'employees',
          onClick: onOpenEmployees,
        },
        {
          id: 'settings',
          title: isAr ? 'صندوق الضبط والمزامنة' : 'Settings & Sync Box',
          subtitle: isAr ? 'المزامنة، الأذونات والطابعة' : 'Settings, sync & printer',
          badge: isAr ? 'الضبط' : 'Config',
          icon: <Settings className="w-5 h-5" />,
          onClick: onOpenSettings,
        },
      ];

  return (
    <aside
      dir={isAr ? 'rtl' : 'ltr'}
      className={`shrink-0 bg-[#0d3b38] text-white border-l border-teal-800/90 flex flex-col transition-all duration-300 ease-in-out z-30 shadow-xl ${
        isOpen ? 'w-68 sm:w-72 md:w-80' : 'w-[60px] sm:w-[68px]'
      }`}
    >
      {/* Top Sidebar Control Header */}
      <div className="p-2.5 border-b border-teal-800/80 flex items-center justify-between gap-2 bg-[#0b312f]">
        {isOpen ? (
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#134e4a] border border-teal-600/80 flex items-center justify-center text-teal-200 shrink-0 shadow-xs">
              <LayoutGrid className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-black text-white truncate">
                {isAr ? 'القائمة الجانبية' : 'Sidebar Menu'}
              </div>
              <div className="text-[10px] font-bold text-teal-200/75 truncate">
                {isAr ? 'صناديق النظام والزبائن' : 'Boxes & Customers'}
              </div>
            </div>
          </div>
        ) : (
          <div className="w-full flex justify-center">
            <button
              type="button"
              onClick={onToggleOpen}
              className="p-2 rounded-xl bg-[#134e4a] hover:bg-[#175c57] border border-teal-600 text-teal-100 transition-colors cursor-pointer shadow-xs"
              title={isAr ? 'فتح القائمة الجانبية' : 'Expand Sidebar'}
            >
              <PanelRightOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {isOpen && (
          <button
            type="button"
            onClick={onToggleOpen}
            className="p-1.5 rounded-xl bg-[#134e4a] hover:bg-[#175c57] border border-teal-600/80 text-teal-100 transition-colors cursor-pointer shrink-0"
            title={isAr ? 'طي القائمة الجانبية' : 'Collapse Sidebar'}
          >
            <PanelRightClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Scrollable Sidebar Body */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {isOpen ? (
          <>
            {/* Collapsible Dropdown Header for Boxes ("قائمة جانبية منسدله لليمين") */}
            <div className="rounded-2xl bg-[#0a2d2b]/90 border border-teal-800/80 overflow-hidden">
              <button
                type="button"
                onClick={() => setIsBoxesDropdownOpen((prev) => !prev)}
                className="w-full px-3 py-2.5 bg-[#134e4a] hover:bg-[#175c57] text-white flex items-center justify-between gap-2 transition-colors cursor-pointer border-b border-teal-700/70"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Boxes className="w-4 h-4 text-teal-200 shrink-0" />
                  <span className="text-xs font-black tracking-tight truncate">
                    {isAr ? 'الصناديق والأقسام' : 'Boxes & Sections'}
                  </span>
                  <span className="text-[10px] font-black bg-teal-950 text-teal-100 border border-teal-600 px-1.5 py-0.5 rounded-md">
                    {boxItems.length}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-teal-200 transition-transform duration-200 shrink-0 ${
                    isBoxesDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {/* Dropdown List of Tone 50 Deep Teal Boxes */}
              {isBoxesDropdownOpen && (
                <div className="p-2 space-y-2">
                  {boxItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onClick}
                      className={`w-full rounded-2xl p-2.5 text-right transition-all cursor-pointer flex items-start gap-2.5 border-2 group shadow-sm ${
                        item.isActive
                          ? 'bg-[#175e59] border-teal-300 shadow-md ring-1 ring-teal-300/40'
                          : 'bg-[#134e4a] border-teal-700 hover:border-teal-400 hover:bg-[#165954]'
                      }`}
                    >
                      <div className="p-2 rounded-xl bg-teal-800/85 text-teal-100 border border-teal-600/50 group-hover:scale-105 transition-transform shrink-0 mt-0.5">
                        {item.icon}
                      </div>

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <h4 className="text-xs font-black text-white truncate">
                            {item.title}
                          </h4>
                          <ChevronLeft className="w-3.5 h-3.5 text-teal-200 rtl:rotate-0 ltr:rotate-180 group-hover:-translate-x-0.5 transition-transform shrink-0" />
                        </div>

                        <p className="text-[10px] font-semibold text-teal-100/80 line-clamp-1">
                          {item.subtitle}
                        </p>

                        {(item.badge || item.subBadge) && (
                          <div className="flex items-center gap-1 flex-wrap pt-0.5">
                            {item.badge && (
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md border whitespace-nowrap ${
                                  item.alertBadge
                                    ? 'bg-red-600 text-white border-red-400 animate-pulse'
                                    : 'bg-teal-950 text-teal-100 border-teal-600/80'
                                }`}
                              >
                                {item.badge}
                              </span>
                            )}
                            {item.subBadge && (
                              <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-teal-800/90 text-teal-100 border border-teal-600/60 whitespace-nowrap">
                                {item.subBadge}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : (
          /* Folded Slim Icon Rail: All boxes stay 1-click accessible */
          <div className="space-y-1.5 flex flex-col items-center">
            {boxItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                title={`${item.title}${item.badge ? ` (${item.badge})` : ''}`}
                className={`w-11 h-11 rounded-xl flex items-center justify-center transition-all cursor-pointer border-2 relative group ${
                  item.isActive
                    ? 'bg-[#175e59] border-teal-300 text-white shadow-md'
                    : 'bg-[#134e4a] border-teal-700 hover:border-teal-400 text-teal-100 hover:text-white'
                }`}
              >
                {item.icon}
                {item.alertBadge && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-red-500 border border-white animate-pulse" />
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
