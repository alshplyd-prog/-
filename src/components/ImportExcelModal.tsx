import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  X,
  Upload,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  Layers,
  Calendar,
  Trash2,
  RefreshCw,
  Receipt,
  Users,
} from 'lucide-react';
import { CustomerList, Language, SalesRepresentative, InstallmentContract } from '../types';
import {
  parseExcelOrCsvFile,
  mapRawRowsToImportPreview,
  mapRawRowsToExistingPaymentsPreview,
  downloadImportTemplate,
  ParsedImportFileResult,
  ParsedImportRow,
  ExistingPaymentImportRow,
} from '../lib/excelImportHelper';
import { getLocalDateString } from '../lib/dateUtils';

interface ImportExcelModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  customerLists: CustomerList[];
  contracts?: InstallmentContract[];
  defaultListId?: string;
  currentRep: SalesRepresentative | null;
  onConfirmImport: (payload: {
    rows: ParsedImportRow[];
    listId: string;
    listName: string;
  }) => Promise<void>;
  onConfirmExistingPaymentsImport?: (payload: {
    rows: ExistingPaymentImportRow[];
    listId: string;
  }) => Promise<void>;
}

export const ImportExcelModal: React.FC<ImportExcelModalProps> = ({
  isOpen,
  onClose,
  lang,
  customerLists,
  contracts = [],
  defaultListId,
  currentRep,
  onConfirmImport,
  onConfirmExistingPaymentsImport,
}) => {
  const isAr = lang === 'ar';
  const fileInputRef = useRef<HTMLInputElement>(null);

  const accessibleLists = useMemo(() => {
    if (!currentRep || currentRep.role === 'admin' || !Array.isArray(currentRep.allowedListIds) || currentRep.allowedListIds.includes('all')) {
      return customerLists;
    }
    const filtered = customerLists.filter((l) => currentRep.allowedListIds?.includes(l.id));
    return filtered.length > 0 ? filtered : customerLists;
  }, [customerLists, currentRep]);

  const [importType, setImportType] = useState<'new_customers' | 'existing_payments'>('new_customers');
  const [targetListId, setTargetListId] = useState<string>('');
  const [parsedFile, setParsedFile] = useState<ParsedImportFileResult | null>(null);
  const [skipFirstRow, setSkipFirstRow] = useState<boolean>(true);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isReadingFile, setIsReadingFile] = useState<boolean>(false);
  const [isImporting, setIsImporting] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const todayStr = getLocalDateString();

  useEffect(() => {
    if (isOpen) {
      const preferredId =
        defaultListId && defaultListId !== 'all' && accessibleLists.some((l) => l.id === defaultListId)
          ? defaultListId
          : (accessibleLists[0]?.id || '');
      setTargetListId(preferredId);
      setImportType('new_customers');
      setParsedFile(null);
      setParseError(null);
      setIsReadingFile(false);
      setIsImporting(false);
      setIsDragging(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }, [isOpen, defaultListId, accessibleLists]);

  const matchingExistingContracts = useMemo(() => {
    return contracts.filter(
      (c) =>
        (targetListId && (c.listId === targetListId || c.listName === customerLists.find(l => l.id === targetListId)?.name)) ||
        (!targetListId && (!c.listId || c.listId === 'all'))
    ).sort((a, b) => (Number(a.recordNumber) || 0) - (Number(b.recordNumber) || 0));
  }, [contracts, targetListId, customerLists]);

  const previewNewRows = useMemo(() => {
    if (!parsedFile || importType !== 'new_customers') return [];
    return mapRawRowsToImportPreview(parsedFile.rawRows, skipFirstRow);
  }, [parsedFile, skipFirstRow, importType]);

  const previewExistingRows = useMemo(() => {
    if (!parsedFile || importType !== 'existing_payments') return [];
    return mapRawRowsToExistingPaymentsPreview(parsedFile.rawRows, skipFirstRow, matchingExistingContracts);
  }, [parsedFile, skipFirstRow, importType, matchingExistingContracts]);

  const validNewRows = useMemo(() => previewNewRows.filter((r) => r.isValid), [previewNewRows]);
  const validExistingRows = useMemo(() => previewExistingRows.filter((r) => r.isValid), [previewExistingRows]);

  const newTotals = useMemo(() => {
    return validNewRows.reduce(
      (acc, r) => {
        acc.totalSales += r.totalPrice;
        acc.totalPaid += r.paidAmount;
        acc.totalRemaining += r.remainingBalance;
        return acc;
      },
      { totalSales: 0, totalPaid: 0, totalRemaining: 0 }
    );
  }, [validNewRows]);

  const existingTotalPaid = useMemo(() => {
    return validExistingRows.reduce((sum, r) => sum + r.paidAmount, 0);
  }, [validExistingRows]);

  if (!isOpen) return null;

  const handleSelectedFile = async (file: File | null | undefined) => {
    if (!file) return;
    setParseError(null);
    setIsReadingFile(true);
    try {
      const result = await parseExcelOrCsvFile(file);
      if (!result.rawRows || result.rawRows.length === 0) {
        setParsedFile(null);
        setParseError(
          isAr
            ? 'الملف فارغ أو لا يحتوي على صفوف صالحة للقراءة.'
            : 'The selected file is empty or contains no readable rows.'
        );
        return;
      }
      setParsedFile(result);
      setSkipFirstRow(result.detectedHasHeader);
    } catch (err: any) {
      console.error('Excel/CSV parse error:', err);
      setParsedFile(null);
      setParseError(
        isAr
          ? 'تعذر قراءة الملف. تأكد أنه بصيغة Excel (.xlsx / .xls) أو CSV صحيحة.'
          : 'Failed to parse file. Please upload a valid Excel or CSV file.'
      );
    } finally {
      setIsReadingFile(false);
    }
  };

  const handleConfirm = async () => {
    if (isImporting) return;
    setIsImporting(true);
    setParseError(null);
    try {
      const selectedList = accessibleLists.find((l) => l.id === targetListId);
      if (importType === 'existing_payments') {
        if (validExistingRows.length === 0 || !onConfirmExistingPaymentsImport) return;
        await onConfirmExistingPaymentsImport({
          rows: validExistingRows,
          listId: selectedList?.id || targetListId || '',
        });
      } else {
        if (validNewRows.length === 0) return;
        await onConfirmImport({
          rows: validNewRows,
          listId: selectedList?.id || targetListId || '',
          listName: selectedList?.name || '',
        });
      }
      onClose();
    } catch (err: any) {
      console.error('Import confirmation error:', err);
      setParseError(
        err?.message ||
          (isAr ? 'حدث خطأ أثناء حفظ البيانات المستوردة.' : 'Error saving imported rows.')
      );
    } finally {
      setIsImporting(false);
    }
  };

  const resetFile = () => {
    setParsedFile(null);
    setParseError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-900/75 backdrop-blur-xs animate-in fade-in duration-150 dir-rtl">
      <div className="bg-white dark:bg-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-700 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-right">
        {/* Header */}
        <div className="px-4 py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="p-2 rounded-xl bg-white/20 shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-black truncate">
                {isAr ? 'استيراد البيانات من ملف Excel أو CSV' : 'Import Data from Excel / CSV'}
              </h2>
              <p className="text-[11px] text-emerald-100 font-semibold truncate">
                {isAr
                  ? 'إدراج جماعي للزبائن أو استيراد تسديدات (الواصل) بالتتابع حسب القائمة'
                  : 'Bulk customer import or sequential payments import by list'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isImporting}
            className="p-1.5 rounded-xl hover:bg-white/20 text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Selector Tabs */}
        <div className="px-4 py-2 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setImportType('new_customers');
              resetFile();
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
              importType === 'new_customers'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{isAr ? 'استيراد زبائن جدد مع المبيعات' : 'Import New Customers'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setImportType('existing_payments');
              resetFile();
            }}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
              importType === 'existing_payments'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
            }`}
          >
            <Receipt className="w-4 h-4" />
            <span>{isAr ? 'استيراد تسديدات (الواصل) للزبائن الموجودين' : 'Import Payments for Existing'}</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3.5 sm:p-5 space-y-4">
          {/* Target List Selector & File Upload */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 dark:text-slate-300">
                {isAr ? 'القائمة المستهدفة:' : 'Target List:'}
              </label>
              <select
                value={targetListId}
                onChange={(e) => setTargetListId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {accessibleLists.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 dark:text-slate-300">
                {isAr ? 'اختر ملف Excel (.xlsx) أو CSV:' : 'Select Excel or CSV File:'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,text/csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(e) => handleSelectedFile(e.target.files?.[0])}
                  className="hidden"
                  id="excel_file_input_modal"
                />
                <label
                  htmlFor="excel_file_input_modal"
                  className="flex-1 px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-black flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-2xs truncate"
                >
                  <Upload className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {parsedFile ? parsedFile.fileName : (isAr ? 'اختر الملف...' : 'Choose file...')}
                  </span>
                </label>
                {parsedFile && (
                  <button
                    type="button"
                    onClick={resetFile}
                    className="p-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 transition-colors cursor-pointer"
                    title={isAr ? 'إلغاء الملف' : 'Reset file'}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Mode Instructions */}
          {importType === 'new_customers' ? (
            <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                  {isAr ? 'ترتيب الأعمدة المطلوب داخل الملف (من اليمين لليسار):' : 'Required Column Order:'}
                </span>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => downloadImportTemplate('xlsx')}
                    className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isAr ? 'نموذج Excel' : 'Excel Template'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadImportTemplate('csv')}
                    className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/60 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[11px] font-black inline-flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isAr ? 'نموذج CSV' : 'CSV Template'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5 text-center">
                {[
                  { num: '1', label: isAr ? 'الاسم' : 'Name' },
                  { num: '2', label: isAr ? 'الرقم' : 'Phone' },
                  { num: '3', label: isAr ? 'القسط' : 'Installment' },
                  { num: '4', label: isAr ? 'نوع المادة' : 'Item' },
                  { num: '5', label: isAr ? 'سعر البيع' : 'Total Price' },
                  { num: '6', label: isAr ? 'الواصل' : 'Paid Today' },
                ].map((col) => (
                  <div
                    key={col.num}
                    className="px-2 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-2xs"
                  >
                    <div className="text-[10px] font-black text-teal-600 dark:text-teal-400">
                      {isAr ? `عمود ${col.num}` : `Col ${col.num}`}
                    </div>
                    <div className="text-[11px] font-extrabold text-slate-800 dark:text-slate-100 truncate">
                      {col.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-teal-50/70 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-950 dark:text-teal-200 flex items-start gap-2.5">
              <Receipt className="w-5 h-5 text-teal-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-black">آلية استيراد تسديدات (الواصل) بالتتابع:</span>{' '}
                سيتم مطابقة مبالغ التسديدات من الملف المستورد مع زبائن القائمة المحددة بالترتيب التصاعدي (أول تسديد في الملف سيُسجل لأول زبون، والثاني للثاني، وهكذا)، مع تحديث الأرصدة المتبقية وصندوق القائمة تلقائياً.
                <div className="mt-1 text-[11px] font-semibold text-teal-800 dark:text-teal-300">
                  عدد الزبائن الحاليين في هذه القائمة: <span className="font-black">{matchingExistingContracts.length} زبون</span>
                </div>
              </div>
            </div>
          )}

          {/* Parsed File Preview Section */}
          {parsedFile && importType === 'new_customers' && (
            <div className="space-y-3 animate-fadeIn">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-right">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {isAr ? 'عدد الزبائن الصالحين' : 'Valid Customers'}
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    {validNewRows.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/60">
                  <div className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                    {isAr ? 'إجمالي سعر البيع' : 'Total Sales'}
                  </div>
                  <div className="text-sm font-black text-indigo-900 dark:text-indigo-100">
                    {newTotals.totalSales.toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60">
                  <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {isAr ? `الواصل (دفعة ${todayStr})` : `Paid (${todayStr})`}
                  </div>
                  <div className="text-sm font-black text-emerald-900 dark:text-emerald-100">
                    {newTotals.totalPaid.toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60">
                  <div className="text-[10px] font-bold text-amber-700 dark:text-amber-300">
                    {isAr ? 'الباقي المحسوب تلقائياً' : 'Auto Remaining'}
                  </div>
                  <div className="text-sm font-black text-amber-900 dark:text-amber-100">
                    {newTotals.totalRemaining.toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                  </div>
                </div>
              </div>

              {/* New Customers Preview Table */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
                <div className="max-h-64 overflow-auto">
                  <table className="w-full text-[11px] sm:text-xs text-right border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-900 sticky top-0 z-10 text-slate-700 dark:text-slate-200 font-black">
                      <tr>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">#</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'الاسم' : 'Name'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'الرقم' : 'Phone'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'القسط' : 'Installment'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'نوع المادة' : 'Item'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'سعر البيع' : 'Price'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'الواصل' : 'Paid'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'الباقي' : 'Remaining'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                      {previewNewRows.map((row) => (
                        <tr
                          key={row.rowNumber}
                          className={
                            !row.isValid
                              ? 'bg-rose-50/70 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-900/40'
                          }
                        >
                          <td className="px-2.5 py-2 font-bold text-slate-400">{row.rowNumber}</td>
                          <td className="px-2.5 py-2 font-black text-slate-900 dark:text-slate-100 whitespace-nowrap">
                            {row.customerName || <span className="text-rose-600 text-[10px]">({row.errorReason})</span>}
                          </td>
                          <td className="px-2.5 py-2 font-mono text-slate-600 dark:text-slate-300 whitespace-nowrap dir-ltr text-right">
                            {row.customerPhone || '—'}
                          </td>
                          <td className="px-2.5 py-2 font-bold whitespace-nowrap">{row.dailyInstallment.toLocaleString('en-US')}</td>
                          <td className="px-2.5 py-2 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">{row.itemName || '—'}</td>
                          <td className="px-2.5 py-2 font-black text-indigo-700 dark:text-indigo-300 whitespace-nowrap">{row.totalPrice.toLocaleString('en-US')}</td>
                          <td className="px-2.5 py-2 font-black text-emerald-700 dark:text-emerald-300 whitespace-nowrap">{row.paidAmount.toLocaleString('en-US')}</td>
                          <td className="px-2.5 py-2 font-black text-amber-700 dark:text-amber-300 whitespace-nowrap">{row.remainingBalance.toLocaleString('en-US')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {parsedFile && importType === 'existing_payments' && (
            <div className="space-y-3 animate-fadeIn">
              <div className="grid grid-cols-2 gap-2 text-right">
                <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                    {isAr ? 'عدد التسديدات المطابقة بالتتابع' : 'Mapped Payments'}
                  </div>
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    {validExistingRows.length} من {matchingExistingContracts.length} زبون
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/60">
                  <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                    {isAr ? 'إجمالي الواصل المستورد الجديد' : 'Total Imported Paid'}
                  </div>
                  <div className="text-sm font-black text-emerald-900 dark:text-emerald-100">
                    {existingTotalPaid.toLocaleString('en-US')} {isAr ? 'د.ع' : 'IQD'}
                  </div>
                </div>
              </div>

              {/* Existing Payments Preview Table */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden">
                <div className="max-h-64 overflow-auto">
                  <table className="w-full text-[11px] sm:text-xs text-right border-collapse">
                    <thead className="bg-slate-100 dark:bg-slate-900 sticky top-0 z-10 text-slate-700 dark:text-slate-200 font-black">
                      <tr>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">#</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'اسم الزبون في القائمة' : 'Customer Name'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'المادة / العقد' : 'Item'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'الرصيد الحالي' : 'Current Balance'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'مبلغ الواصل المستورد' : 'Imported Paid'}</th>
                        <th className="px-2.5 py-2 border-b border-slate-200 dark:border-slate-700">{isAr ? 'الرصيد الجديد' : 'New Balance'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                      {previewExistingRows.map((row) => (
                        <tr key={row.rowNumber} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                          <td className="px-2.5 py-2 font-bold text-slate-400">{row.rowNumber}</td>
                          <td className="px-2.5 py-2 font-black text-slate-900 dark:text-slate-100 whitespace-nowrap">{row.customerName}</td>
                          <td className="px-2.5 py-2 font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">{row.itemName || '—'}</td>
                          <td className="px-2.5 py-2 font-black text-amber-700 dark:text-amber-300 whitespace-nowrap">{row.currentBalance.toLocaleString('en-US')}</td>
                          <td className="px-2.5 py-2 font-black text-emerald-700 dark:text-emerald-300 whitespace-nowrap">+{row.paidAmount.toLocaleString('en-US')}</td>
                          <td className="px-2.5 py-2 font-black text-indigo-700 dark:text-indigo-300 whitespace-nowrap">{row.newBalance.toLocaleString('en-US')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {parseError && (
            <div className="px-3 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{parseError}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            disabled={isImporting}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 text-xs font-black cursor-pointer transition-colors disabled:opacity-50"
          >
            {isAr ? 'إلغاء' : 'Cancel'}
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={
              isImporting ||
              isReadingFile ||
              (importType === 'new_customers' && validNewRows.length === 0) ||
              (importType === 'existing_payments' && validExistingRows.length === 0)
            }
            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs sm:text-sm font-black inline-flex items-center gap-2 shadow-md cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isImporting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>{isAr ? 'جاري الاستيراد والحفظ...' : 'Importing...'}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {importType === 'existing_payments'
                    ? (isAr ? `تأكيد وتسجيل ${validExistingRows.length} تسديد` : `Confirm ${validExistingRows.length} Payments`)
                    : (isAr ? `تأكيد واستيراد (${validNewRows.length} زبون)` : `Confirm Import (${validNewRows.length})`)}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
