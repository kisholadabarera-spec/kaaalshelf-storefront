import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Plus,
  FileText,
  Receipt,
  Trash2,
  Printer,
  CheckCircle2,
  Upload,
  ArrowRightCircle,
  Copy,
  X,
} from 'lucide-react';
import type {
  Invoice,
  Quotation,
  QuotationExternalItem,
  QuotationWarehouseItem,
  SiteSettings,
  StockItem,
  Warehouse,
} from '../../types.ts';
import {
  calculateProjectFinancials,
  formatCurrency,
} from '../../lib/calculations.ts';

interface QuotationsInvoicesTabProps {
  adminToken: string;
  mode: 'quotations' | 'invoices';
  quotations: Quotation[];
  invoices: Invoice[];
  stockItems: StockItem[];
  warehouses: Warehouse[];
  settings: SiteSettings;
  onRefresh: () => Promise<void>;
  onSwitchMode: (mode: 'quotations' | 'invoices') => void;
}

export function QuotationsInvoicesTab({
  adminToken,
  mode,
  quotations,
  invoices,
  stockItems,
  warehouses,
  settings,
  onRefresh,
  onSwitchMode,
}: QuotationsInvoicesTabProps) {
  const cur = settings.currencySymbol || '£';
  const [editingQuote, setEditingQuote] = useState<Quotation | null>(null);
  const [previewDoc, setPreviewDoc] = useState<{
    kind: 'quotation' | 'invoice';
    doc: Quotation | Invoice;
  } | null>(null);
  const [paymentModalInvoice, setPaymentModalInvoice] = useState<Invoice | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer');
  const [payStatus, setPayStatus] = useState<'unpaid' | 'partial' | 'paid'>('paid');
  const [busy, setBusy] = useState(false);

  // Builder state
  const [selectedStockToAdd, setSelectedStockToAdd] = useState(stockItems[0]?.id || '');
  const [extItemName, setExtItemName] = useState('');
  const [extSupplier, setExtSupplier] = useState('');
  const [extQty, setExtQty] = useState('1');
  const [extBuyCost, setExtBuyCost] = useState('0');
  const [extSellPrice, setExtSellPrice] = useState('0');

  function startNewQuotation() {
    const now = new Date().toISOString();
    setSelectedStockToAdd(stockItems[0]?.id || '');
    setEditingQuote({
      id: '',
      quoteNumber: 'NEW',
      customerName: '',
      customerCompany: '',
      customerPhone: '',
      customerEmail: '',
      siteAddress: '',
      projectTitle: '',
      status: 'draft',
      designAttachmentUrl: '',
      designNotes: '',
      warehouseItems: [],
      externalItems: [],
      labourCharge: 0,
      discountType: 'fixed',
      discountValue: 0,
      vatRate: 20,
      notes: '',
      createdAt: now,
      updatedAt: now,
    });
  }

  function handleDesignUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editingQuote) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setEditingQuote({ ...editingQuote, designAttachmentUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  function addWarehouseItemToQuote() {
    if (!editingQuote) return;
    const stock = stockItems.find((s) => s.id === selectedStockToAdd);
    if (!stock) return;
    const wh = warehouses.find((w) => w.id === stock.warehouseId);
    const newItem: QuotationWarehouseItem = {
      id: `qwi-${Date.now().toString(36)}`,
      stockItemId: stock.id,
      warehouseId: stock.warehouseId,
      itemName: stock.name,
      warehouseName: wh?.name || 'Warehouse',
      unit: stock.unit,
      qty: 1,
      baseCostPrice: stock.costPrice,
      standardSellPrice: stock.sellPrice,
      quotedUnitPrice: stock.sellPrice,
    };
    setEditingQuote({
      ...editingQuote,
      warehouseItems: [...editingQuote.warehouseItems, newItem],
    });
  }

  function addExternalItemToQuote() {
    if (!editingQuote || !extItemName.trim()) return;
    const newExt: QuotationExternalItem = {
      id: `qei-${Date.now().toString(36)}`,
      itemName: extItemName.trim(),
      supplierName: extSupplier.trim() || 'External Supplier',
      unit: 'pcs',
      qty: Math.max(1, Number(extQty || 1)),
      buyCost: Math.max(0, Number(extBuyCost || 0)),
      customerPrice: Math.max(0, Number(extSellPrice || 0)),
    };
    setEditingQuote({
      ...editingQuote,
      externalItems: [...editingQuote.externalItems, newExt],
    });
    setExtItemName('');
    setExtSupplier('');
    setExtQty('1');
    setExtBuyCost('0');
    setExtSellPrice('0');
  }

  async function handleSaveQuotation(e: FormEvent) {
    e.preventDefault();
    if (!editingQuote) return;
    setBusy(true);
    try {
      const isNew = !editingQuote.id;
      const url = isNew
        ? '/api/admin/quotations'
        : `/api/admin/quotations/${editingQuote.id}`;
      const method = isNew ? 'POST' : 'PUT';
      await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(editingQuote),
      });
      setEditingQuote(null);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleConvertToInvoice(q: Quotation) {
    setBusy(true);
    try {
      await fetch(`/api/admin/quotations/${q.id}/convert-to-invoice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ paidAmount: 0, paymentMethod: 'Bank Transfer' }),
      });
      await onRefresh();
      onSwitchMode('invoices');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteQuotation(id: string) {
    await fetch(`/api/admin/quotations/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await onRefresh();
  }

  async function handleSavePayment(e: FormEvent) {
    e.preventDefault();
    if (!paymentModalInvoice) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/invoices/${paymentModalInvoice.id}/payment`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          paidAmount: Number(payAmount || 0),
          paymentMethod: payMethod,
          paymentStatus: payStatus,
        }),
      });
      setPaymentModalInvoice(null);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  function copyQuoteSummary(doc: Quotation | Invoice, kind: 'quotation' | 'invoice') {
    const calc = calculateProjectFinancials({
      warehouseItems: doc.warehouseItems,
      externalItems: doc.externalItems,
      labourCharge: doc.labourCharge,
      discountType: doc.discountType,
      discountValue: doc.discountValue,
      vatRate: doc.vatRate,
    });
    const refNo = kind === 'quotation' ? (doc as Quotation).quoteNumber : (doc as Invoice).invoiceNumber;
    const text = [
      `${settings.brandName} — ${kind.toUpperCase()} ${refNo}`,
      `Project: ${doc.projectTitle}`,
      `Customer: ${doc.customerName}${doc.customerCompany ? ` (${doc.customerCompany})` : ''}`,
      `Total: ${formatCurrency(calc.grandTotal, cur)}`,
      `Contact: ${settings.contactPhone}`,
    ].join('\n');
    navigator.clipboard?.writeText(text);
  }

  const builderCalc = editingQuote
    ? calculateProjectFinancials({
        warehouseItems: editingQuote.warehouseItems,
        externalItems: editingQuote.externalItems,
        labourCharge: editingQuote.labourCharge,
        discountType: editingQuote.discountType,
        discountValue: editingQuote.discountValue,
        vatRate: editingQuote.vatRate,
      })
    : null;

  return (
    <div className="space-y-6">
      {/* Sub-Header Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 rounded-full bg-white border border-[#D6E8E6] p-1">
          <button
            type="button"
            onClick={() => onSwitchMode('quotations')}
            className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'quotations'
                ? 'bg-[#0F2429] text-[#E5A93B]'
                : 'text-[#4B676B] hover:text-[#112226]'
            }`}
          >
            Quotations ({quotations.length})
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('invoices')}
            className={`min-h-[38px] rounded-full px-4 text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'invoices'
                ? 'bg-[#0F2429] text-[#E5A93B]'
                : 'text-[#4B676B] hover:text-[#112226]'
            }`}
          >
            Invoices &amp; Settlement ({invoices.length})
          </button>
        </div>

        {mode === 'quotations' && !editingQuote && (
          <button
            type="button"
            onClick={startNewQuotation}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-teal px-5 text-xs font-semibold text-white shadow-glow hover:opacity-95 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Quotation</span>
          </button>
        )}
      </div>

      {/* QUOTATION BUILDER */}
      {mode === 'quotations' && editingQuote && builderCalc && (
        <form
          onSubmit={handleSaveQuotation}
          className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-6"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingQuote.id
                  ? `Edit Quotation · ${editingQuote.quoteNumber}`
                  : 'Create Project Quotation'}
              </h3>
              <p className="text-xs text-slate-500">
                Stock is NOT deducted during quotation. Warehouse items deduct automatically only when converted to an Invoice.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingQuote(null)}
              className="min-h-[38px] rounded-xl border border-slate-200 px-3 text-xs font-semibold"
            >
              Close
            </button>
          </div>

          {/* Customer & Project Details */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              type="text"
              required
              value={editingQuote.projectTitle}
              onChange={(e) =>
                setEditingQuote({ ...editingQuote, projectTitle: e.target.value })
              }
              placeholder="Project Title (e.g. Shop Gondola & Shutter) *"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm sm:col-span-2"
            />
            <select
              value={editingQuote.status}
              onChange={(e) =>
                setEditingQuote({
                  ...editingQuote,
                  status: e.target.value as Quotation['status'],
                })
              }
              className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm"
            >
              <option value="draft">Draft</option>
              <option value="sent">Sent to Customer</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>

            <input
              type="text"
              required
              value={editingQuote.customerName}
              onChange={(e) =>
                setEditingQuote({ ...editingQuote, customerName: e.target.value })
              }
              placeholder="Customer Name *"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={editingQuote.customerCompany}
              onChange={(e) =>
                setEditingQuote({ ...editingQuote, customerCompany: e.target.value })
              }
              placeholder="Shop / Company Name"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="tel"
              value={editingQuote.customerPhone}
              onChange={(e) =>
                setEditingQuote({ ...editingQuote, customerPhone: e.target.value })
              }
              placeholder="Phone Number"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="email"
              value={editingQuote.customerEmail}
              onChange={(e) =>
                setEditingQuote({ ...editingQuote, customerEmail: e.target.value })
              }
              placeholder="Email Address"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={editingQuote.siteAddress}
              onChange={(e) =>
                setEditingQuote({ ...editingQuote, siteAddress: e.target.value })
              }
              placeholder="Installation Site Address"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm sm:col-span-2"
            />
          </div>

          {/* External CAD / Floorplan Design Attachment */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="text-xs font-bold text-slate-800">
              Shop Map / External Design Tool Attachment
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <Upload className="h-4 w-4" />
                <span>Upload Floorplan / CAD Screenshot</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleDesignUpload}
                  className="sr-only"
                />
              </label>
              <input
                type="url"
                value={
                  editingQuote.designAttachmentUrl.startsWith('data:')
                    ? ''
                    : editingQuote.designAttachmentUrl
                }
                onChange={(e) =>
                  setEditingQuote({
                    ...editingQuote,
                    designAttachmentUrl: e.target.value,
                  })
                }
                placeholder="Or paste CAD / Floorplanner link..."
                className="min-h-[40px] flex-1 min-w-[200px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
              />
            </div>
            {editingQuote.designAttachmentUrl &&
              editingQuote.designAttachmentUrl.startsWith('data:image') && (
                <img
                  src={editingQuote.designAttachmentUrl}
                  alt="Attached floorplan design"
                  className="max-h-40 rounded-lg border border-slate-200 object-contain bg-white"
                />
              )}
            <textarea
              rows={2}
              value={editingQuote.designNotes}
              onChange={(e) =>
                setEditingQuote({ ...editingQuote, designNotes: e.target.value })
              }
              placeholder="Floorplan layout notes (where bays, counters, or shutters go)..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs"
            />
          </div>

          {/* 1. Own Warehouse Materials (with editable sell prices!) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-bold text-slate-900">
                1. Materials from Own Warehouses (Price Adjustable)
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedStockToAdd}
                  onChange={(e) => setSelectedStockToAdd(e.target.value)}
                  className="min-h-[40px] max-w-xs rounded-xl border border-slate-200 bg-white px-3 text-xs"
                >
                  {stockItems.map((s) => {
                    const wh = warehouses.find((w) => w.id === s.warehouseId);
                    return (
                      <option key={s.id} value={s.id}>
                        {s.name} ({wh?.name?.split('—')[0].trim()} · {s.quantity} {s.unit})
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={addWarehouseItemToQuote}
                  className="min-h-[40px] rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white"
                >
                  + Add Warehouse Part
                </button>
              </div>
            </div>

            {editingQuote.warehouseItems.length > 0 && (
              <div className="space-y-2">
                {editingQuote.warehouseItems.map((wi, idx) => (
                  <div
                    key={wi.id}
                    className="grid gap-2 sm:grid-cols-12 items-center rounded-xl border border-slate-200 p-3 text-xs"
                  >
                    <div className="sm:col-span-5">
                      <div className="font-semibold text-slate-900">{wi.itemName}</div>
                      <div className="text-slate-500">
                        {wi.warehouseName} · Buy: {formatCurrency(wi.baseCostPrice, cur)} · Std:{' '}
                        {formatCurrency(wi.standardSellPrice, cur)}
                      </div>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] text-slate-500">Qty ({wi.unit})</label>
                      <input
                        type="number"
                        min="1"
                        value={wi.qty}
                        onChange={(e) => {
                          const next = [...editingQuote.warehouseItems];
                          next[idx] = { ...wi, qty: Math.max(1, Number(e.target.value || 1)) };
                          setEditingQuote({ ...editingQuote, warehouseItems: next });
                        }}
                        className="min-h-[36px] w-full rounded-lg border border-slate-200 px-2 font-mono tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[10px] text-slate-500">
                        Quoted Unit Price ({cur})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={wi.quotedUnitPrice}
                        onChange={(e) => {
                          const next = [...editingQuote.warehouseItems];
                          next[idx] = {
                            ...wi,
                            quotedUnitPrice: Math.max(0, Number(e.target.value || 0)),
                          };
                          setEditingQuote({ ...editingQuote, warehouseItems: next });
                        }}
                        className="min-h-[36px] w-full rounded-lg border border-amber-300 bg-amber-50/40 px-2 font-mono font-semibold tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-between sm:justify-end gap-2">
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {formatCurrency(wi.qty * wi.quotedUnitPrice, cur)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingQuote({
                            ...editingQuote,
                            warehouseItems: editingQuote.warehouseItems.filter((_, i) => i !== idx),
                          })
                        }
                        className="p-1.5 text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. External / Outsourced Items (Bought Outside Warehouse) */}
          <div className="space-y-3 border-t border-slate-100 pt-4">
            <div className="text-sm font-bold text-slate-900">
              2. Extra Outsourced Items (Purchased Outside Warehouse — No Stock Deduction)
            </div>
            <div className="grid gap-2 sm:grid-cols-12">
              <input
                type="text"
                value={extItemName}
                onChange={(e) => setExtItemName(e.target.value)}
                placeholder="Item Name (e.g. Custom Motor / LED)"
                className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs sm:col-span-4"
              />
              <input
                type="text"
                value={extSupplier}
                onChange={(e) => setExtSupplier(e.target.value)}
                placeholder="Outside Supplier"
                className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs sm:col-span-2"
              />
              <input
                type="number"
                min="1"
                value={extQty}
                onChange={(e) => setExtQty(e.target.value)}
                placeholder="Qty"
                className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-mono sm:col-span-1"
              />
              <input
                type="number"
                step="0.01"
                value={extBuyCost}
                onChange={(e) => setExtBuyCost(e.target.value)}
                placeholder="Buy Cost"
                className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-mono sm:col-span-2"
              />
              <input
                type="number"
                step="0.01"
                value={extSellPrice}
                onChange={(e) => setExtSellPrice(e.target.value)}
                placeholder="Sell Price"
                className="min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs font-mono sm:col-span-2"
              />
              <button
                type="button"
                onClick={addExternalItemToQuote}
                className="min-h-[40px] rounded-xl border border-slate-900 bg-white px-3 text-xs font-semibold text-slate-900 hover:bg-slate-100 sm:col-span-1"
              >
                + Add
              </button>
            </div>

            {editingQuote.externalItems.length > 0 && (
              <div className="space-y-2">
                {editingQuote.externalItems.map((ei, idx) => (
                  <div
                    key={ei.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-slate-900">{ei.itemName}</span>
                      <span className="text-slate-500">
                        {' '}
                        · {ei.supplierName} · Qty {ei.qty} · Buy:{' '}
                        {formatCurrency(ei.buyCost, cur)} · Quote:{' '}
                        {formatCurrency(ei.customerPrice, cur)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold tabular-nums">
                        {formatCurrency(ei.qty * ei.customerPrice, cur)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingQuote({
                            ...editingQuote,
                            externalItems: editingQuote.externalItems.filter((_, i) => i !== idx),
                          })
                        }
                        className="text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Labour, Discount, VAT & Margin Summary */}
          <div className="grid gap-4 border-t border-slate-100 pt-4 lg:grid-cols-12">
            <div className="grid gap-3 sm:grid-cols-2 lg:col-span-7">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Installation / Labour Charge ({cur})
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editingQuote.labourCharge}
                  onChange={(e) =>
                    setEditingQuote({
                      ...editingQuote,
                      labourCharge: Number(e.target.value || 0),
                    })
                  }
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 font-mono text-sm tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Discount Type
                  </label>
                  <select
                    value={editingQuote.discountType}
                    onChange={(e) =>
                      setEditingQuote({
                        ...editingQuote,
                        discountType: e.target.value as 'fixed' | 'percent',
                      })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-2 text-xs"
                  >
                    <option value="fixed">Fixed ({cur})</option>
                    <option value="percent">Percent (%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Discount Value
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={editingQuote.discountValue}
                    onChange={(e) =>
                      setEditingQuote({
                        ...editingQuote,
                        discountValue: Number(e.target.value || 0),
                      })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  VAT Rate (%)
                </label>
                <select
                  value={editingQuote.vatRate}
                  onChange={(e) =>
                    setEditingQuote({
                      ...editingQuote,
                      vatRate: Number(e.target.value),
                    })
                  }
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
                >
                  <option value={20}>20% UK Standard VAT</option>
                  <option value={0}>0% Zero-Rated / Cash</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Terms / Notes
                </label>
                <input
                  type="text"
                  value={editingQuote.notes}
                  onChange={(e) =>
                    setEditingQuote({ ...editingQuote, notes: e.target.value })
                  }
                  placeholder="Delivery & payment terms..."
                  className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-2 lg:col-span-5">
              <div className="flex justify-between">
                <span className="text-slate-600">Warehouse Materials (Sell)</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCurrency(builderCalc.warehouseSellTotal, cur)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Outsourced External Items</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCurrency(builderCalc.externalSellTotal, cur)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Labour Charge</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCurrency(builderCalc.labourCharge, cur)}
                </span>
              </div>
              <div className="flex justify-between text-amber-700">
                <span>Discount</span>
                <span className="font-mono font-semibold tabular-nums">
                  -{formatCurrency(builderCalc.discountAmount, cur)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">VAT ({editingQuote.vatRate}%)</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatCurrency(builderCalc.vatAmount, cur)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                <span>Customer Quote Total</span>
                <span className="font-mono tabular-nums">
                  {formatCurrency(builderCalc.grandTotal, cur)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-[11px] text-emerald-700">
                <span>Est. Profit (Ex-VAT minus Material Costs)</span>
                <span className="font-mono font-bold tabular-nums">
                  {formatCurrency(builderCalc.estimatedProfit, cur)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingQuote(null)}
              className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] rounded-full bg-teal px-6 text-xs font-semibold text-white shadow-glow hover:opacity-95 cursor-pointer"
            >
              Save Quotation
            </button>
          </div>
        </form>
      )}

      {/* QUOTATIONS LIST */}
      {mode === 'quotations' && !editingQuote && (
        <div className="grid gap-4">
          {quotations.map((q) => {
            const calc = calculateProjectFinancials({
              warehouseItems: q.warehouseItems,
              externalItems: q.externalItems,
              labourCharge: q.labourCharge,
              discountType: q.discountType,
              discountValue: q.discountValue,
              vatRate: q.vatRate,
            });
            return (
              <div
                key={q.id}
                className="rounded-3xl border border-[#D6E8E6] bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#4B676B]">
                      <span className="font-mono font-semibold text-[#0E7B73]">{q.quoteNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="uppercase font-semibold text-[#DF9422]">{q.status}</span>
                      <span aria-hidden="true">·</span>
                      <span>{new Date(q.createdAt).toLocaleDateString('en-GB')}</span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#112226]">
                      {q.projectTitle}
                    </h3>
                    <div className="text-xs text-[#4B676B]">
                      {q.customerName}
                      {q.customerCompany ? ` · ${q.customerCompany}` : ''} · {q.customerPhone}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-xl font-bold text-[#112226] tabular-nums">
                      {formatCurrency(calc.grandTotal, cur)}
                    </div>
                    <div className="text-[11px] text-[#4B676B] tabular-nums">
                      {q.warehouseItems.length} warehouse · {q.externalItems.length} external
                    </div>
                  </div>
                </div>

                {q.designNotes && (
                  <p className="text-xs text-[#4B676B] bg-[#F5FBFB] rounded-2xl p-3 border border-[#D6E8E6]">
                    {q.designNotes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8F4F3] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc({ kind: 'quotation', doc: q })}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D6E8E6] px-3.5 text-xs font-semibold text-[#112226] hover:bg-[#E8F4F3] cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>View / Print</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingQuote(q)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D6E8E6] px-3.5 text-xs font-semibold text-[#112226] hover:bg-[#E8F4F3] cursor-pointer"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Edit Quote</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuotation(q.id)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#D6E8E6] px-3 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {q.status !== 'invoiced' ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleConvertToInvoice(q)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0F2429] px-4 text-xs font-semibold text-[#ECF9F8] hover:opacity-95 cursor-pointer"
                    >
                      <ArrowRightCircle className="h-4 w-4 text-[#E5A93B]" />
                      <span>Convert to Invoice &amp; Deduct Stock</span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0E7B73]">
                      <CheckCircle2 className="h-4 w-4" />
                      Converted &amp; Stock Deducted
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* INVOICES & COMPLETED PROJECT SETTLEMENT LIST */}
      {mode === 'invoices' && (
        <div className="grid gap-4">
          {invoices.map((inv) => {
            const balance = Math.max(0, inv.grandTotal - inv.paidAmount);
            const totalMaterialCost = inv.warehouseCostTotal + inv.externalCostTotal;
            const netProfit = inv.grandTotal - inv.vatAmount - totalMaterialCost;

            return (
              <div
                key={inv.id}
                className="rounded-3xl border border-[#D6E8E6] bg-white p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#4B676B]">
                      <span className="font-mono font-semibold text-[#112226]">
                        {inv.invoiceNumber}
                      </span>
                      {inv.quoteNumber && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>From {inv.quoteNumber}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold uppercase ${
                          inv.paymentStatus === 'paid'
                            ? 'text-[#0E7B73]'
                            : inv.paymentStatus === 'partial'
                              ? 'text-[#DF9422]'
                              : 'text-red-600'
                        }`}
                      >
                        {inv.paymentStatus}
                      </span>
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-[#112226]">
                      {inv.projectTitle}
                    </h3>
                    <div className="text-xs text-[#4B676B]">
                      {inv.customerName}
                      {inv.customerCompany ? ` · ${inv.customerCompany}` : ''} · {inv.customerPhone}
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-xl font-bold text-[#112226] tabular-nums">
                      {formatCurrency(inv.grandTotal, cur)}
                    </div>
                    <div className="text-xs text-[#4B676B] tabular-nums">
                      Paid: {formatCurrency(inv.paidAmount, cur)} · Due:{' '}
                      <strong className={balance > 0 ? 'text-red-600' : 'text-[#0E7B73]'}>
                        {formatCurrency(balance, cur)}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Project Settlement & Stock Cost Breakdown */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-2xl bg-[#F5FBFB] border border-[#D6E8E6] p-3.5 text-xs">
                  <div>
                    <div className="text-[#4B676B]">Own Warehouse Cost</div>
                    <div className="mt-0.5 font-mono font-bold text-[#112226] tabular-nums">
                      {formatCurrency(inv.warehouseCostTotal, cur)} ({inv.warehouseItems.length} items)
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4B676B]">External Purchases Cost</div>
                    <div className="mt-0.5 font-mono font-bold text-[#112226] tabular-nums">
                      {formatCurrency(inv.externalCostTotal, cur)} ({inv.externalItems.length} items)
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4B676B]">Payment Collected</div>
                    <div className="mt-0.5 font-mono font-bold text-[#0E7B73] tabular-nums">
                      {formatCurrency(inv.paidAmount, cur)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#4B676B]">Project Net Profit</div>
                    <div className="mt-0.5 font-mono font-bold text-[#112226] tabular-nums">
                      {formatCurrency(netProfit, cur)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8F4F3] pt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewDoc({ kind: 'invoice', doc: inv })}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D6E8E6] px-3.5 text-xs font-semibold text-[#112226] hover:bg-[#E8F4F3] cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Invoice Sheet</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => copyQuoteSummary(inv, 'invoice')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#D6E8E6] px-3.5 text-xs font-semibold text-[#112226] hover:bg-[#E8F4F3] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Summary</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setPaymentModalInvoice(inv);
                      setPayAmount(String(inv.grandTotal));
                      setPayMethod(inv.paymentMethod || 'Bank Transfer');
                      setPayStatus(inv.paymentStatus === 'paid' ? 'unpaid' : 'paid');
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#0F2429] px-4 text-xs font-semibold text-[#ECF9F8] hover:opacity-95 cursor-pointer"
                  >
                    <Receipt className="h-4 w-4 text-[#E5A93B]" />
                    <span>
                      {inv.paymentStatus === 'paid' ? 'Update Payment' : 'Record Payment / Mark Paid'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment Status Modal */}
      {paymentModalInvoice && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-0 sm:p-4">
          <form
            onSubmit={handleSavePayment}
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 space-y-4 shadow-xl"
          >
            <div>
              <div className="text-xs font-semibold text-amber-700">
                Invoice Payment Update · {paymentModalInvoice.invoiceNumber}
              </div>
              <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                {paymentModalInvoice.projectTitle}
              </h3>
              <p className="text-xs text-slate-500 tabular-nums">
                Grand Total: {formatCurrency(paymentModalInvoice.grandTotal, cur)}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Payment Status
              </label>
              <select
                value={payStatus}
                onChange={(e) => {
                  const st = e.target.value as 'unpaid' | 'partial' | 'paid';
                  setPayStatus(st);
                  if (st === 'paid') setPayAmount(String(paymentModalInvoice.grandTotal));
                  if (st === 'unpaid') setPayAmount('0');
                }}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                <option value="paid">Paid in Full</option>
                <option value="partial">Partial Payment Collected</option>
                <option value="unpaid">Unpaid</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Collected Amount ({cur})
              </label>
              <input
                type="number"
                step="0.01"
                value={payAmount}
                onChange={(e) => setPayAmount(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Payment Method
              </label>
              <input
                type="text"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaymentModalInvoice(null)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[42px] rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white"
              >
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable Quotation / Invoice Document Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-6 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 sm:p-8 shadow-2xl space-y-5 my-auto">
            <div className="flex items-start justify-between border-b border-slate-200 pb-4">
              <div>
                <div className="font-display text-xl font-extrabold text-slate-900">
                  {settings.brandName}
                </div>
                <div className="text-xs text-slate-500">
                  {settings.companyAddress} · {settings.contactPhone}
                </div>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {(() => {
              const doc = previewDoc.doc;
              const calc = calculateProjectFinancials({
                warehouseItems: doc.warehouseItems,
                externalItems: doc.externalItems,
                labourCharge: doc.labourCharge,
                discountType: doc.discountType,
                discountValue: doc.discountValue,
                vatRate: doc.vatRate,
              });
              const refNo =
                previewDoc.kind === 'quotation'
                  ? (doc as Quotation).quoteNumber
                  : (doc as Invoice).invoiceNumber;

              return (
                <>
                  <div className="flex flex-wrap justify-between gap-4 text-xs">
                    <div>
                      <div className="text-slate-500 uppercase font-semibold">Bill To</div>
                      <div className="mt-1 font-bold text-slate-900 text-sm">
                        {doc.customerName}
                      </div>
                      {doc.customerCompany && <div>{doc.customerCompany}</div>}
                      <div>{doc.siteAddress}</div>
                      <div>{doc.customerPhone}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-slate-500 uppercase font-semibold">
                        {previewDoc.kind}
                      </div>
                      <div className="mt-1 font-mono text-base font-bold text-slate-900">
                        {refNo}
                      </div>
                      <div className="text-slate-600">{doc.projectTitle}</div>
                    </div>
                  </div>

                  <table className="w-full border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 text-left text-slate-500">
                        <th className="py-2">Description</th>
                        <th className="py-2 text-right">Qty</th>
                        <th className="py-2 text-right">Unit</th>
                        <th className="py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {doc.warehouseItems.map((wi) => (
                        <tr key={wi.id}>
                          <td className="py-2 font-medium text-slate-900">{wi.itemName}</td>
                          <td className="py-2 text-right font-mono tabular-nums">{wi.qty}</td>
                          <td className="py-2 text-right font-mono tabular-nums">
                            {formatCurrency(wi.quotedUnitPrice, cur)}
                          </td>
                          <td className="py-2 text-right font-mono font-semibold tabular-nums">
                            {formatCurrency(wi.qty * wi.quotedUnitPrice, cur)}
                          </td>
                        </tr>
                      ))}
                      {doc.externalItems.map((ei) => (
                        <tr key={ei.id}>
                          <td className="py-2 font-medium text-slate-900">{ei.itemName}</td>
                          <td className="py-2 text-right font-mono tabular-nums">{ei.qty}</td>
                          <td className="py-2 text-right font-mono tabular-nums">
                            {formatCurrency(ei.customerPrice, cur)}
                          </td>
                          <td className="py-2 text-right font-mono font-semibold tabular-nums">
                            {formatCurrency(ei.qty * ei.customerPrice, cur)}
                          </td>
                        </tr>
                      ))}
                      {doc.labourCharge > 0 && (
                        <tr>
                          <td className="py-2 font-medium text-slate-900">
                            Installation &amp; Fit-Out Labour
                          </td>
                          <td className="py-2 text-right font-mono">1</td>
                          <td className="py-2 text-right font-mono tabular-nums">
                            {formatCurrency(doc.labourCharge, cur)}
                          </td>
                          <td className="py-2 text-right font-mono font-semibold tabular-nums">
                            {formatCurrency(doc.labourCharge, cur)}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>

                  <div className="ml-auto max-w-xs space-y-1.5 border-t border-slate-200 pt-3 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-600">Subtotal</span>
                      <span className="font-mono tabular-nums">{formatCurrency(calc.subtotal, cur)}</span>
                    </div>
                    {calc.discountAmount > 0 && (
                      <div className="flex justify-between text-amber-700">
                        <span>Discount</span>
                        <span className="font-mono tabular-nums">
                          -{formatCurrency(calc.discountAmount, cur)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-600">VAT ({doc.vatRate}%)</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(calc.vatAmount, cur)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
                      <span>Total</span>
                      <span className="font-mono tabular-nums">
                        {formatCurrency(calc.grandTotal, cur)}
                      </span>
                    </div>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
