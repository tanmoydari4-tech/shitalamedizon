import React, { useState } from 'react';
import { Printer, Download, X, FileText, CheckCircle2 } from 'lucide-react';
import { StoreSettings } from '../types';

export interface PrintableInvoiceData {
  invoiceNumber: string;
  invoiceType: 'ONLINE' | 'POS';
  date: string;
  customerName: string;
  customerMobile: string;
  customerAddress?: string;
  doctorName?: string;
  paymentMethod: string;
  subtotal: number;
  discountAmount: number;
  deliveryCharge?: number;
  gstAmount: number;
  totalAmount: number;
  items: Array<{
    name: string;
    batchNumber: string;
    expiryDate?: string;
    hsnCode?: string;
    quantity: number;
    mrp?: number;
    unitPrice: number;
    gstPercent: number;
    total: number;
  }>;
}

export const InvoiceModal: React.FC<{
  invoice: PrintableInvoiceData | null;
  settings: StoreSettings | null;
  onClose: () => void;
}> = ({ invoice, settings, onClose }) => {
  const [printMode, setPrintMode] = useState<'A4' | 'THERMAL'>('A4');

  if (!invoice) return null;

  const storeName = settings?.storeName || 'Ma Shitala Medizone';
  const address =
    settings?.address ||
    'Domjur - Baruipara Main Road, Near Sasthitala Bazar, Howrah, West Bengal - 711405';
  const dl1 = settings?.drugLicenseNo1 || 'WB/HWR/20B/14892';
  const dl2 = settings?.drugLicenseNo2 || 'WB/HWR/21B/14893';
  const gstin = settings?.gstin || '19AABCM8492F1Z6';
  const pharmacist =
    settings?.registeredPharmacist || 'R.P. Subhajit Mondal (Reg: WBPC-83920)';
  const phone = settings?.phone || '+91 98304 57210';

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTextReceipt = () => {
    const lines = [
      `${storeName.toUpperCase()} - GST TAX INVOICE`,
      `${address}`,
      `DL No: ${dl1} / ${dl2} | GSTIN: ${gstin}`,
      `Pharmacist: ${pharmacist} | Phone: ${phone}`,
      `------------------------------------------------------------`,
      `Invoice No: ${invoice.invoiceNumber} | Type: ${invoice.invoiceType}`,
      `Date: ${invoice.date}`,
      `Customer: ${invoice.customerName} (${invoice.customerMobile})`,
      invoice.customerAddress ? `Address: ${invoice.customerAddress}` : '',
      invoice.doctorName ? `Prescribed By: ${invoice.doctorName}` : '',
      `------------------------------------------------------------`,
      `ITEM | BATCH | QTY | RATE | GST% | TOTAL`,
      ...invoice.items.map(
        (it) =>
          `${it.name} | Batch: ${it.batchNumber} | Qty: ${it.quantity} | ₹${it.unitPrice.toFixed(
            2
          )} | ${it.gstPercent}% | ₹${it.total.toFixed(2)}`
      ),
      `------------------------------------------------------------`,
      `Taxable Subtotal: ₹${invoice.subtotal.toFixed(2)}`,
      `CGST + SGST Total: ₹${invoice.gstAmount.toFixed(2)}`,
      `Discount: -₹${invoice.discountAmount.toFixed(2)}`,
      invoice.deliveryCharge !== undefined
        ? `Delivery Charge: ₹${invoice.deliveryCharge.toFixed(2)}`
        : '',
      `GRAND TOTAL: ₹${invoice.totalAmount.toFixed(2)} (${invoice.paymentMethod})`,
      `------------------------------------------------------------`,
      `Get Well Soon! Medicines once sold are returnable only per pharmacy policy.`,
    ].filter(Boolean);

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoiceNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full overflow-hidden shadow-xl my-8">
        {/* Top Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-sky-700" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                GST Compliant Pharmacy Invoice — {invoice.invoiceNumber}
              </h3>
              <p className="text-xs text-slate-500">
                Switch between Full A4 Tax Invoice and 80mm Thermal POS Receipt
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-200/80 p-1 rounded-lg">
              <button
                type="button"
                onClick={() => setPrintMode('A4')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  printMode === 'A4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4 Tax Invoice
              </button>
              <button
                type="button"
                onClick={() => setPrintMode('THERMAL')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  printMode === 'THERMAL'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm Thermal Roll
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Invoice
            </button>

            <button
              type="button"
              onClick={handleDownloadTextReceipt}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-800 rounded-lg cursor-pointer"
              aria-label="Close invoice modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Invoice Area */}
        <div className="p-6 bg-slate-100/60 max-h-[78vh] overflow-y-auto flex justify-center">
          <div
            id="printable-invoice"
            className={`bg-white border border-slate-200 p-6 text-slate-900 ${
              printMode === 'THERMAL' ? 'w-[340px] font-mono text-xs' : 'w-full'
            }`}
          >
            {/* Header */}
            <div className="border-b border-slate-200 pb-4 mb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  {storeName}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5 max-w-md">{address}</p>
                <div className="mt-2 text-xs text-slate-600 space-y-0.5 tabular-nums">
                  <p>
                    Drug Licence: <span className="font-medium text-slate-800">{dl1}</span> ·{' '}
                    <span className="font-medium text-slate-800">{dl2}</span>
                  </p>
                  <p>
                    GSTIN: <span className="font-medium text-slate-800">{gstin}</span> · Phone:{' '}
                    {phone}
                  </p>
                  <p>Reg. Pharmacist: {pharmacist}</p>
                </div>
              </div>

              <div className="sm:text-right text-xs space-y-1 tabular-nums">
                <p className="font-semibold text-sky-800 uppercase tracking-wider">
                  GST Tax Invoice ({invoice.invoiceType})
                </p>
                <p>
                  Invoice No: <span className="font-bold text-slate-900">{invoice.invoiceNumber}</span>
                </p>
                <p>Date: {invoice.date}</p>
                <p>Payment Mode: {invoice.paymentMethod}</p>
              </div>
            </div>

            {/* Customer Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-lg border border-slate-200/80 mb-4 text-xs">
              <div>
                <span className="text-slate-500 block">Billed To Patient / Customer:</span>
                <span className="font-semibold text-slate-900 text-sm">
                  {invoice.customerName}
                </span>
                <span className="text-slate-600 block tabular-nums">
                  Mobile: {invoice.customerMobile || 'N/A'}
                </span>
                {invoice.customerAddress && (
                  <span className="text-slate-600 block mt-0.5">{invoice.customerAddress}</span>
                )}
              </div>
              {invoice.doctorName && (
                <div className="sm:text-right">
                  <span className="text-slate-500 block">Prescribed By Doctor:</span>
                  <span className="font-semibold text-slate-900">{invoice.doctorName}</span>
                  <span className="text-emerald-700 flex sm:justify-end items-center gap-1 mt-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Dispensed under Pharmacist Supervision
                  </span>
                </div>
              )}
            </div>

            {/* Line Items Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-y border-slate-300 bg-slate-50 text-slate-700">
                    <th className="py-2 px-2 font-semibold">Medicine / Item</th>
                    <th className="py-2 px-2 font-semibold">Batch & Exp</th>
                    {printMode === 'A4' && <th className="py-2 px-2 font-semibold">HSN</th>}
                    <th className="py-2 px-2 font-semibold text-right">Qty</th>
                    {printMode === 'A4' && <th className="py-2 px-2 font-semibold text-right">MRP</th>}
                    <th className="py-2 px-2 font-semibold text-right">Rate</th>
                    <th className="py-2 px-2 font-semibold text-right">GST</th>
                    <th className="py-2 px-2 font-semibold text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {invoice.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="py-2 px-2 font-medium text-slate-900">{item.name}</td>
                      <td className="py-2 px-2 text-slate-600">
                        {item.batchNumber}
                        {item.expiryDate ? ` · ${item.expiryDate.slice(0, 7)}` : ''}
                      </td>
                      {printMode === 'A4' && (
                        <td className="py-2 px-2 text-slate-500">{item.hsnCode || '3004'}</td>
                      )}
                      <td className="py-2 px-2 text-right font-medium">{item.quantity}</td>
                      {printMode === 'A4' && (
                        <td className="py-2 px-2 text-right text-slate-500">
                          ₹{(item.mrp || item.unitPrice).toFixed(2)}
                        </td>
                      )}
                      <td className="py-2 px-2 text-right">₹{item.unitPrice.toFixed(2)}</td>
                      <td className="py-2 px-2 text-right text-slate-600">{item.gstPercent}%</td>
                      <td className="py-2 px-2 text-right font-semibold text-slate-900">
                        ₹{item.total.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals & Tax Summary */}
            <div className="mt-4 pt-4 border-t border-slate-300 flex flex-col sm:flex-row justify-between gap-6 text-xs tabular-nums">
              <div className="text-slate-500 space-y-1 max-w-xs">
                <p className="font-medium text-slate-700">Legal & Statutory Declarations:</p>
                <p>1. All batch numbers and expiry dates verified prior to dispensing.</p>
                <p>2. Schedule H/H1 drugs sold only against valid prescription.</p>
                <p className="pt-3 font-medium text-slate-800">
                  Authorized Signatory: {pharmacist}
                </p>
              </div>

              <div className="w-full sm:w-64 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>Taxable Value:</span>
                  <span>₹{invoice.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>CGST (6%) + SGST (6%):</span>
                  <span>₹{invoice.gstAmount.toFixed(2)}</span>
                </div>
                {invoice.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount Savings:</span>
                    <span>-₹{invoice.discountAmount.toFixed(2)}</span>
                  </div>
                )}
                {invoice.deliveryCharge !== undefined && (
                  <div className="flex justify-between text-slate-600">
                    <span>Home Delivery Charge:</span>
                    <span>
                      {invoice.deliveryCharge === 0
                        ? 'FREE (₹0.00)'
                        : `₹${invoice.deliveryCharge.toFixed(2)}`}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-300">
                  <span>Net Payable Amount:</span>
                  <span>₹{invoice.totalAmount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
