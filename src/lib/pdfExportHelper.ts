import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { InstallmentContract, Language, PaymentRecord } from '../types';
import { formatPaymentDateTime, getLocalDateString } from './dateUtils';
import { numberToArabicWords } from './tafqeet';
import { openUniversalPdfPrintWindow } from './bluetoothPrinter';

function escapeHtml(value: string | number | undefined | null): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function exportCustomerPaymentsToPdf({
  customerName,
  contract,
  payments,
  lang = 'ar',
  listName,
}: {
  customerName: string;
  contract?: InstallmentContract | null;
  payments: PaymentRecord[];
  lang?: Language;
  listName?: string;
}): Promise<{ success: boolean; method: string; error?: string }> {
  const isAr = lang === 'ar';
  const safePayments = Array.isArray(payments) ? payments.filter(Boolean) : [];
  const totalPaidFromList = safePayments.reduce(
    (sum, p) => sum + (Number(p.amountPaid ?? (p as any).amount ?? (p as any).amount_paid ?? 0) || 0),
    0
  );

  const totalPrice = Number(contract?.totalPrice || 0);
  const advancePayment = Number(contract?.advancePayment || 0);
  const netFinanced = Math.max(0, totalPrice - advancePayment);
  const liveTotalPaid = netFinanced > 0 ? Math.min(netFinanced, totalPaidFromList) : totalPaidFromList;
  const liveRemaining = contract ? Math.max(0, netFinanced - totalPaidFromList) : 0;

  const todayStr = getLocalDateString();
  const safeNameForFile = (customerName || 'الزبون')
    .trim()
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_');
  const cleanFilename = `تسديدات_${safeNameForFile}_${todayStr}.pdf`;

  const rowsHtml =
    safePayments.length === 0
      ? `<tr><td colspan="5" style="padding:18px;text-align:center;color:#64748b;font-weight:700;">${
          isAr ? 'لا توجد دفعات مسجلة لهذا الزبون' : 'No payments recorded for this customer'
        }</td></tr>`
      : safePayments
          .map((p, idx) => {
            const amt = Number(p.amountPaid ?? (p as any).amount ?? (p as any).amount_paid ?? 0) || 0;
            const dateStr = formatPaymentDateTime(p, isAr);
            const rep = p.repName || '-';
            const note = p.note || '-';
            const bg = idx % 2 === 0 ? '#ffffff' : '#f8fafc';
            return `
              <tr style="background:${bg};">
                <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;font-weight:800;color:#475569;">${idx + 1}</td>
                <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;font-weight:900;color:#047857;direction:ltr;">${amt.toLocaleString('en-US')} ${isAr ? 'د.ع' : 'IQD'}</td>
                <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;font-weight:700;color:#334155;direction:ltr;">${escapeHtml(dateStr)}</td>
                <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;font-weight:700;color:#0f172a;">${escapeHtml(rep)}</td>
                <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:right;font-weight:600;color:#475569;">${escapeHtml(note)}</td>
              </tr>
            `;
          })
          .join('');

  const htmlDocument = `<!DOCTYPE html>
<html lang="${isAr ? 'ar' : 'en'}" dir="${isAr ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(cleanFilename)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 24px;
      background: #ffffff;
      color: #0f172a;
      font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
      width: 794px;
    }
  </style>
</head>
<body>
  <div style="border:2px solid #0f766e;border-radius:14px;overflow:hidden;background:#ffffff;">
    <div style="background:#134e4a;color:#ffffff;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        <div style="font-size:18px;font-weight:900;margin-bottom:4px;">${isAr ? 'الكرار للتقسيط — كشف تسديدات الزبون' : 'Al-Karrar Installment — Customer Payments'}</div>
        <div style="font-size:13px;font-weight:700;color:#ccfbf1;">${isAr ? 'الزبون:' : 'Customer:'} ${escapeHtml(customerName)}</div>
      </div>
      <div style="text-align:${isAr ? 'left' : 'right'};font-size:11px;font-weight:700;color:#99f6e4;">
        <div>${isAr ? 'تاريخ التصدير:' : 'Export Date:'} ${escapeHtml(todayStr)}</div>
        <div>${isAr ? 'عدد الدفعات:' : 'Payments Count:'} ${safePayments.length}</div>
      </div>
    </div>

    <div style="padding:14px 20px;background:#f8fafc;border-bottom:1px solid #cbd5e1;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;">
      <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;">
        <div style="font-size:10px;color:#64748b;font-weight:700;">${isAr ? 'السعر الكلي' : 'Total Price'}</div>
        <div style="font-size:13px;font-weight:900;color:#0f172a;margin-top:2px;">${totalPrice.toLocaleString('en-US')} ${isAr ? 'د.ع' : 'IQD'}</div>
      </div>
      <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;">
        <div style="font-size:10px;color:#64748b;font-weight:700;">${isAr ? 'الدفعة الأولى' : 'Advance'}</div>
        <div style="font-size:13px;font-weight:900;color:#1d4ed8;margin-top:2px;">${advancePayment.toLocaleString('en-US')} ${isAr ? 'د.ع' : 'IQD'}</div>
      </div>
      <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:8px 10px;">
        <div style="font-size:10px;color:#047857;font-weight:700;">${isAr ? 'إجمالي الواصل (الأقساط)' : 'Total Paid'}</div>
        <div style="font-size:13px;font-weight:900;color:#065f46;margin-top:2px;">${liveTotalPaid.toLocaleString('en-US')} ${isAr ? 'د.ع' : 'IQD'}</div>
      </div>
      <div style="background:#fff1f2;border:1px solid #fecdd3;border-radius:8px;padding:8px 10px;">
        <div style="font-size:10px;color:#be123c;font-weight:700;">${isAr ? 'المبلغ المتبقي' : 'Remaining'}</div>
        <div style="font-size:13px;font-weight:900;color:#9f1239;margin-top:2px;">${liveRemaining.toLocaleString('en-US')} ${isAr ? 'د.ع' : 'IQD'}</div>
      </div>
    </div>

    ${
      contract
        ? `<div style="padding:10px 20px;background:#ffffff;border-bottom:1px solid #e2e8f0;font-size:11.5px;font-weight:700;color:#334155;display:flex;flex-wrap:wrap;gap:16px;">
            ${contract.customerPhone ? `<span><strong>${isAr ? 'الهاتف:' : 'Phone:'}</strong> ${escapeHtml(contract.customerPhone)}</span>` : ''}
            ${contract.itemName ? `<span><strong>${isAr ? 'المادة:' : 'Item:'}</strong> ${escapeHtml(contract.itemName)}</span>` : ''}
            ${(listName || contract.listName) ? `<span><strong>${isAr ? 'القائمة:' : 'List:'}</strong> ${escapeHtml(listName || contract.listName)}</span>` : ''}
            ${contract.customerAddress ? `<span><strong>${isAr ? 'العنوان:' : 'Address:'}</strong> ${escapeHtml(contract.customerAddress)}</span>` : ''}
          </div>`
        : ''
    }

    <div style="padding:16px 20px;">
      <table style="width:100%;border-collapse:collapse;font-size:12px;">
        <thead>
          <tr style="background:#e2e8f0;color:#0f172a;">
            <th style="padding:9px 10px;border:1px solid #94a3b8;text-align:center;width:44px;">#</th>
            <th style="padding:9px 10px;border:1px solid #94a3b8;text-align:right;">${isAr ? 'المبلغ المدفوع' : 'Amount Paid'}</th>
            <th style="padding:9px 10px;border:1px solid #94a3b8;text-align:right;">${isAr ? 'التاريخ والوقت' : 'Date & Time'}</th>
            <th style="padding:9px 10px;border:1px solid #94a3b8;text-align:right;">${isAr ? 'المحصل / المندوب' : 'Collector'}</th>
            <th style="padding:9px 10px;border:1px solid #94a3b8;text-align:right;">${isAr ? 'الملاحظات' : 'Notes'}</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
        <tfoot>
          <tr style="background:#f1f5f9;font-weight:900;">
            <td style="padding:10px;border:1px solid #94a3b8;text-align:center;">∑</td>
            <td style="padding:10px;border:1px solid #94a3b8;text-align:right;color:#065f46;direction:ltr;">${totalPaidFromList.toLocaleString('en-US')} ${isAr ? 'د.ع' : 'IQD'}</td>
            <td colspan="3" style="padding:10px;border:1px solid #94a3b8;text-align:right;color:#334155;">
              ${isAr ? `كتابة: فقط ${escapeHtml(numberToArabicWords(totalPaidFromList))} دينار عراقي لا غير` : `Total payments: ${safePayments.length}`}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  </div>
</body>
</html>`;

  // Render inside an isolated iframe so Tailwind v4 oklch() colors never interfere with html2canvas
  let iframe: HTMLIFrameElement | null = null;
  try {
    iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = '840px';
    iframe.style.height = '1200px';
    iframe.style.border = 'none';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc) {
      throw new Error('Could not initialize PDF rendering frame');
    }

    doc.open();
    doc.write(htmlDocument);
    doc.close();

    await new Promise((resolve) => setTimeout(resolve, 180));

    const targetEl = doc.body;
    const canvas = await html2canvas(targetEl, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      logging: false,
      windowWidth: 794,
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pageWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pageHeight;

    while (heightLeft > 2) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;
    }

    if (Capacitor.isNativePlatform()) {
      try {
        const dataUri = pdf.output('datauristring');
        const base64Pdf = dataUri.split(',')[1] || '';
        const writeRes = await Filesystem.writeFile({
          path: cleanFilename,
          data: base64Pdf,
          directory: Directory.Cache,
          recursive: true,
        });
        const fileUri =
          writeRes.uri ||
          (await Filesystem.getUri({ path: cleanFilename, directory: Directory.Cache })).uri;
        await Share.share({
          title: cleanFilename,
          text: isAr ? `كشف تسديدات الزبون: ${customerName}` : `Customer payments: ${customerName}`,
          files: [fileUri],
          dialogTitle: isAr ? 'حفظ ومشاركة ملف PDF' : 'Save & Share PDF',
        });
        return { success: true, method: 'capacitor_share' };
      } catch (capErr) {
        console.warn('Capacitor PDF share fallback:', capErr);
      }
    }

    pdf.save(cleanFilename);
    return { success: true, method: 'pdf_download' };
  } catch (err: any) {
    console.warn('html2canvas/jsPDF export failed, falling back to print window:', err);
    try {
      openUniversalPdfPrintWindow(htmlDocument, false, cleanFilename);
      return { success: true, method: 'print_fallback' };
    } catch (printErr: any) {
      return {
        success: false,
        method: 'error',
        error: printErr?.message || err?.message || 'PDF export failed',
      };
    }
  } finally {
    if (iframe && document.body.contains(iframe)) {
      document.body.removeChild(iframe);
    }
  }
}
