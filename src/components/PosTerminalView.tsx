import React, { useState, useMemo } from 'react';
import {
  Search,
  ScanBarcode,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  Receipt,
  CreditCard,
  Banknote,
  Smartphone,
  User,
} from 'lucide-react';
import { Product, PosSale, StoreSettings } from '../types';
import { PrintableInvoiceData } from './InvoiceModal';

export const PosTerminalView: React.FC<{
  products: Product[];
  posSales: PosSale[];
  settings: StoreSettings | null;
  onSaleCompleted: () => Promise<void>;
  onOpenInvoice: (invoice: PrintableInvoiceData) => void;
}> = ({ products, posSales, settings, onSaleCompleted, onOpenInvoice }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [posCart, setPosCart] = useState<Array<{ product: Product; quantity: number }>>([]);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerMobile, setCustomerMobile] = useState('');
  const [doctorName, setDoctorName] = useState('Self / OTC');
  const [extraDiscount, setExtraDiscount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'CARD' | 'SPLIT'>('CASH');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.genericName.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.batchNumber.toLowerCase().includes(q)
    );
  }, [products, searchQuery]);

  const addToPosCart = (product: Product) => {
    if (product.availableStock <= 0) {
      setStatusMessage({
        type: 'error',
        text: `${product.name} is out of stock (Available: 0). Negative stock is prohibited.`,
      });
      return;
    }

    setPosCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity + 1 > product.availableStock) {
          setStatusMessage({
            type: 'error',
            text: `Cannot exceed available counter stock (${product.availableStock}) for ${product.name}.`,
          });
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setStatusMessage(null);
  };

  const handleBarcodeScan = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim();
    if (!code) return;
    const matched = products.find(
      (p) =>
        p.barcode.toLowerCase() === code.toLowerCase() ||
        p.batchNumber.toLowerCase() === code.toLowerCase()
    );
    if (matched) {
      addToPosCart(matched);
      setBarcodeInput('');
      setStatusMessage({
        type: 'success',
        text: `Scanned Barcode ${matched.barcode}: Added ${matched.name}`,
      });
    } else {
      setStatusMessage({
        type: 'error',
        text: `No medicine matched barcode or batch "${code}".`,
      });
    }
  };

  const updatePosQty = (productId: number, delta: number) => {
    setPosCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty > item.product.availableStock) {
            setStatusMessage({
              type: 'error',
              text: `Maximum available stock is ${item.product.availableStock}.`,
            });
            return item;
          }
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const calculations = useMemo(() => {
    let grossTotal = 0;
    let mrpTotal = 0;
    let totalGst = 0;

    for (const item of posCart) {
      const sell = Number(item.product.sellingPrice) * item.quantity;
      const mrp = Number(item.product.mrp) * item.quantity;
      const gstRate = Number(item.product.gstPercent || 12);
      const gstAmt = sell - sell / (1 + gstRate / 100);
      grossTotal += sell;
      mrpTotal += mrp;
      totalGst += gstAmt;
    }

    const extraDisc = Math.max(0, Number(extraDiscount || 0));
    const netPayable = Math.max(0, grossTotal - extraDisc);
    const taxableValue = Math.max(0, grossTotal - totalGst);

    return {
      mrpTotal,
      grossTotal,
      taxableValue,
      totalGst,
      extraDisc,
      netPayable,
      totalSavings: Math.max(0, mrpTotal - netPayable),
    };
  }, [posCart, extraDiscount]);

  const handleCompletePosSale = async () => {
    if (posCart.length === 0) {
      setStatusMessage({ type: 'error', text: 'Please add at least one medicine to the POS bill.' });
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    try {
      const response = await fetch('/api/pos/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim() || 'Walk-in Customer',
          customerMobile: customerMobile.trim(),
          doctorName: doctorName.trim() || 'Self / OTC',
          extraDiscount: calculations.extraDisc,
          paymentMethod,
          billedBy: 'Counter POS #1 (Domjur Store)',
          items: posCart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate POS invoice');
      }

      const printable: PrintableInvoiceData = {
        invoiceNumber: data.invoiceNumber,
        invoiceType: 'POS',
        date: new Date().toLocaleString('en-IN'),
        customerName: customerName.trim() || 'Walk-in Customer',
        customerMobile: customerMobile.trim(),
        doctorName: doctorName.trim() || 'Self / OTC',
        paymentMethod,
        subtotal: calculations.taxableValue,
        discountAmount: calculations.extraDisc,
        gstAmount: calculations.totalGst,
        totalAmount: calculations.netPayable,
        items: posCart.map((c) => ({
          name: c.product.name,
          batchNumber: c.product.batchNumber,
          expiryDate: c.product.expiryDate,
          hsnCode: c.product.hsnCode,
          quantity: c.quantity,
          mrp: Number(c.product.mrp),
          unitPrice: Number(c.product.sellingPrice),
          gstPercent: c.product.gstPercent,
          total: Number(c.product.sellingPrice) * c.quantity,
        })),
      };

      setPosCart([]);
      setExtraDiscount('0');
      setCustomerName('Walk-in Customer');
      setCustomerMobile('');
      await onSaleCompleted();
      onOpenInvoice(printable);
      setStatusMessage({
        type: 'success',
        text: `POS Invoice ${data.invoiceNumber} generated & live medicine stock updated!`,
      });
    } catch (err: any) {
      setStatusMessage({ type: 'error', text: err.message || 'POS billing error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Physical Pharmacy Counter · Domjur Main Road Store · Drug Licence:{' '}
            {settings?.drugLicenseNo1 || 'WB/HWR/20B/14892'}
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Pharmacy POS Billing & Barcode Terminal
          </h1>
        </div>

        {/* Barcode Scanner Input */}
        <form onSubmit={handleBarcodeScan} className="flex items-center gap-2 w-full md:w-auto">
          <div className="relative flex-1 md:w-72">
            <ScanBarcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan barcode or enter batch..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600 tabular-nums"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Scan Item
          </button>
        </form>
      </div>

      {statusMessage && (
        <div
          className={`mt-4 p-3.5 rounded-lg border text-xs font-medium flex items-center justify-between ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-red-50 border-red-200 text-red-800'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="underline ml-4 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6">
        {/* Left 7 Cols: Medicine Search & Quick-Scan Inventory */}
        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by medicine name, generic salt, batch number, or barcode..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2.5 px-3 font-semibold">Medicine / Generic Salt</th>
                    <th className="py-2.5 px-3 font-semibold">Batch · Expiry</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Stock</th>
                    <th className="py-2.5 px-3 font-semibold text-right">MRP / Rate</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/80">
                  {filteredProducts.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-slate-900">{p.name}</div>
                        <div className="text-slate-500 mt-0.5">
                          {p.genericName} · Barcode: {p.barcode}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        <div>{p.batchNumber}</div>
                        <div className="text-slate-500">Exp: {p.expiryDate}</div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <span
                          className={`font-semibold ${
                            p.availableStock <= p.minStockLevel
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          {p.availableStock} units
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <div className="font-bold text-slate-900">₹{p.sellingPrice}</div>
                        <div className="text-slate-400 line-through">₹{p.mrp}</div>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => addToPosCart(p)}
                          disabled={p.availableStock <= 0}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-sky-700 rounded-lg hover:bg-sky-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent POS Counter Invoices */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Recent Physical Counter Sales ({posSales.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 px-2 font-semibold">Invoice No</th>
                    <th className="py-2 px-2 font-semibold">Customer</th>
                    <th className="py-2 px-2 font-semibold">Payment</th>
                    <th className="py-2 px-2 font-semibold text-right">GST</th>
                    <th className="py-2 px-2 font-semibold text-right">Total</th>
                    <th className="py-2 px-2 font-semibold text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70">
                  {posSales.slice(0, 6).map((sale) => (
                    <tr key={sale.id}>
                      <td className="py-2.5 px-2 font-mono font-semibold text-slate-900">
                        {sale.invoiceNumber}
                      </td>
                      <td className="py-2.5 px-2 text-slate-700">
                        {sale.customerName}
                        {sale.customerMobile ? ` · ${sale.customerMobile}` : ''}
                      </td>
                      <td className="py-2.5 px-2 text-slate-600">{sale.paymentMethod}</td>
                      <td className="py-2.5 px-2 text-right text-slate-600">₹{sale.gstAmount}</td>
                      <td className="py-2.5 px-2 text-right font-bold text-slate-900">
                        ₹{sale.totalAmount}
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenInvoice({
                              invoiceNumber: sale.invoiceNumber,
                              invoiceType: 'POS',
                              date: new Date(sale.createdAt).toLocaleString('en-IN'),
                              customerName: sale.customerName,
                              customerMobile: sale.customerMobile,
                              doctorName: sale.doctorName,
                              paymentMethod: sale.paymentMethod,
                              subtotal: Number(sale.subtotal),
                              discountAmount: Number(sale.discountAmount),
                              gstAmount: Number(sale.gstAmount),
                              totalAmount: Number(sale.totalAmount),
                              items: (sale.items || []).map((i) => ({
                                name: i.productName,
                                batchNumber: i.batchNumber,
                                expiryDate: i.expiryDate,
                                hsnCode: i.hsnCode,
                                quantity: i.quantity,
                                mrp: Number(i.mrp),
                                unitPrice: Number(i.sellingPrice),
                                gstPercent: i.gstPercent,
                                total: Number(i.totalAmount),
                              })),
                            })
                          }
                          className="inline-flex items-center gap-1 text-sky-700 hover:text-sky-900 font-medium cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" /> View / Print
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right 5 Cols: Active POS Invoice Builder */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sticky top-20 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-sky-700" />
                <h2 className="text-base font-bold text-slate-900">Active POS Bill</h2>
              </div>
              <span className="text-xs text-slate-500 tabular-nums">
                {posCart.reduce((acc, c) => acc + c.quantity, 0)} items selected
              </span>
            </div>

            {/* Patient / Customer Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Patient / Customer
                </label>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-sky-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Mobile No</label>
                <input
                  type="text"
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  placeholder="+91 98300..."
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-sky-600 tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Prescribing Doctor
                </label>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-sky-600"
                />
              </div>
            </div>

            {/* POS Cart Items */}
            <div className="border border-slate-200 rounded-lg divide-y divide-slate-200 max-h-60 overflow-y-auto">
              {posCart.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  Scan a barcode or click &ldquo;Add&rdquo; on any medicine from the left table to
                  begin counter billing.
                </div>
              ) : (
                posCart.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-3 flex items-center justify-between gap-3 text-xs tabular-nums"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900 truncate">{item.product.name}</p>
                      <p className="text-slate-500">
                        Batch: {item.product.batchNumber} · ₹{item.product.sellingPrice} ×{' '}
                        {item.quantity} (GST {item.product.gstPercent}%)
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => updatePosQty(item.product.id, -1)}
                        className="p-1 rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updatePosQty(item.product.id, 1)}
                        className="p-1 rounded border border-slate-200 hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updatePosQty(item.product.id, -item.quantity)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded ml-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="font-bold text-slate-900 w-16 text-right shrink-0">
                      ₹{(Number(item.product.sellingPrice) * item.quantity).toFixed(2)}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Extra Discount & Payment Method */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Additional Bill Discount (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  value={extraDiscount}
                  onChange={(e) => setExtraDiscount(e.target.value)}
                  className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Payment Mode
                </label>
                <div className="grid grid-cols-4 gap-1 bg-slate-100 p-1 rounded-lg">
                  {(
                    [
                      { id: 'CASH', label: 'Cash', icon: Banknote },
                      { id: 'UPI', label: 'UPI', icon: Smartphone },
                      { id: 'CARD', label: 'Card', icon: CreditCard },
                      { id: 'SPLIT', label: 'Split', icon: Receipt },
                    ] as const
                  ).map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`py-1 px-1.5 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                        paymentMethod === pm.id
                          ? 'bg-white text-sky-800 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Bill Breakdown */}
            <div className="bg-slate-50 p-4 rounded-lg border border-slate-200/80 space-y-1.5 text-xs tabular-nums">
              <div className="flex justify-between text-slate-600">
                <span>Total MRP Value:</span>
                <span>₹{calculations.mrpTotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Taxable Subtotal (Excl. GST):</span>
                <span>₹{calculations.taxableValue.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Included CGST + SGST:</span>
                <span>₹{calculations.totalGst.toFixed(2)}</span>
              </div>
              {calculations.totalSavings > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Total Customer Savings:</span>
                  <span>-₹{calculations.totalSavings.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
                <span>Net POS Payable:</span>
                <span>₹{calculations.netPayable.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCompletePosSale}
              disabled={submitting || posCart.length === 0}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              {submitting
                ? 'Generating GST Invoice & Updating Stock...'
                : `Complete POS Sale & Print Invoice (₹${calculations.netPayable.toFixed(2)})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
