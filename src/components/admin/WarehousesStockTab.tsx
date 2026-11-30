import { useState, type FormEvent } from 'react';
import {
  Warehouse as WarehouseIcon,
  Plus,
  PackageMinus,
  PackagePlus,
  AlertTriangle,
  Truck,
  Trash2,
} from 'lucide-react';
import type {
  StockItem,
  StockMovement,
  Vendor,
  Warehouse,
} from '../../types.ts';
import { formatCurrency } from '../../lib/calculations.ts';

interface WarehousesStockTabProps {
  adminToken: string;
  warehouses: Warehouse[];
  vendors: Vendor[];
  stockItems: StockItem[];
  stockMovements: StockMovement[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
}

export function WarehousesStockTab({
  adminToken,
  warehouses,
  vendors,
  stockItems,
  stockMovements,
  currencySymbol,
  onRefresh,
}: WarehousesStockTabProps) {
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [showAddWarehouse, setShowAddWarehouse] = useState(false);
  const [showAddVendor, setShowAddVendor] = useState(false);
  const [showAddStock, setShowAddStock] = useState(false);

  // Movement modal state (manual_out or restock)
  const [movementTarget, setMovementTarget] = useState<{
    item: StockItem;
    type: 'manual_out' | 'restock';
  } | null>(null);
  const [movementQty, setMovementQty] = useState('1');
  const [movementNote, setMovementNote] = useState('');
  const [busy, setBusy] = useState(false);

  // Add Warehouse form
  const [whName, setWhName] = useState('');
  const [whLocation, setWhLocation] = useState('');
  const [whManager, setWhManager] = useState('');
  const [whPhone, setWhPhone] = useState('');

  // Add Vendor form
  const [venName, setVenName] = useState('');
  const [venContact, setVenContact] = useState('');
  const [venPhone, setVenPhone] = useState('');
  const [venEmail, setVenEmail] = useState('');
  const [venCategory, setVenCategory] = useState('');

  // Add Stock form
  const [stkSku, setStkSku] = useState('');
  const [stkName, setStkName] = useState('');
  const [stkCategory, setStkCategory] = useState('Steel & Framing');
  const [stkWarehouseId, setStkWarehouseId] = useState(warehouses[0]?.id || '');
  const [stkVendorId, setStkVendorId] = useState(vendors[0]?.id || '');
  const [stkUnit, setStkUnit] = useState('pcs');
  const [stkCost, setStkCost] = useState('10');
  const [stkSell, setStkSell] = useState('20');
  const [stkQty, setStkQty] = useState('100');
  const [stkThreshold, setStkThreshold] = useState('20');

  const filteredStock = stockItems.filter((item) => {
    const whMatch =
      selectedWarehouseId === 'all' || item.warehouseId === selectedWarehouseId;
    const q = search.trim().toLowerCase();
    const qMatch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.sku.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q);
    return whMatch && qMatch;
  });

  async function handleAddWarehouse(e: FormEvent) {
    e.preventDefault();
    if (!whName.trim()) return;
    setBusy(true);
    try {
      await fetch('/api/admin/warehouses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: whName.trim(),
          location: whLocation.trim(),
          managerName: whManager.trim(),
          phone: whPhone.trim(),
        }),
      });
      setWhName('');
      setWhLocation('');
      setWhManager('');
      setWhPhone('');
      setShowAddWarehouse(false);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAddVendor(e: FormEvent) {
    e.preventDefault();
    if (!venName.trim()) return;
    setBusy(true);
    try {
      await fetch('/api/admin/vendors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: venName.trim(),
          contactPerson: venContact.trim(),
          phone: venPhone.trim(),
          email: venEmail.trim(),
          supplyCategory: venCategory.trim(),
        }),
      });
      setVenName('');
      setVenContact('');
      setVenPhone('');
      setVenEmail('');
      setVenCategory('');
      setShowAddVendor(false);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleAddStock(e: FormEvent) {
    e.preventDefault();
    if (!stkName.trim()) return;
    setBusy(true);
    try {
      await fetch('/api/admin/stock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          sku: stkSku.trim() || undefined,
          name: stkName.trim(),
          category: stkCategory,
          warehouseId: stkWarehouseId || warehouses[0]?.id,
          vendorId: stkVendorId || vendors[0]?.id,
          unit: stkUnit,
          costPrice: Number(stkCost || 0),
          sellPrice: Number(stkSell || 0),
          quantity: Number(stkQty || 0),
          minThreshold: Number(stkThreshold || 10),
        }),
      });
      setStkSku('');
      setStkName('');
      setShowAddStock(false);
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleMovementSubmit(e: FormEvent) {
    e.preventDefault();
    if (!movementTarget) return;
    setBusy(true);
    try {
      await fetch(`/api/admin/stock/${movementTarget.item.id}/movement`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          type: movementTarget.type,
          qty: Math.max(1, Number(movementQty || 1)),
          note:
            movementNote.trim() ||
            (movementTarget.type === 'restock'
              ? 'Warehouse restock'
              : 'Manual warehouse takeout'),
        }),
      });
      setMovementTarget(null);
      setMovementQty('1');
      setMovementNote('');
      await onRefresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteStock(id: string) {
    await fetch(`/api/admin/stock/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      {/* Top Action Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold text-[#112226]">
            Warehouses, Vendors &amp; Stock Control
          </h2>
          <p className="text-xs text-[#4B676B]">
            Track remaining stock, total deducted units, vendor buy cost vs selling price, and low-stock email thresholds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAddWarehouse((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#D6E8E6] bg-white px-4 text-xs font-semibold text-[#112226] hover:bg-[#E8F4F3] cursor-pointer"
          >
            <WarehouseIcon className="h-4 w-4 text-[#0E7B73]" />
            <span>+ Warehouse</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddVendor((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#D6E8E6] bg-white px-4 text-xs font-semibold text-[#112226] hover:bg-[#E8F4F3] cursor-pointer"
          >
            <Truck className="h-4 w-4 text-[#0E7B73]" />
            <span>+ Vendor</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStkWarehouseId(warehouses[0]?.id || '');
              setStkVendorId(vendors[0]?.id || '');
              setShowAddStock((v) => !v);
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-teal px-4 text-xs font-semibold text-white shadow-glow hover:opacity-95 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Stock Item</span>
          </button>
        </div>
      </div>

      {/* Add Warehouse Inline Panel */}
      {showAddWarehouse && (
        <form
          onSubmit={handleAddWarehouse}
          className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
        >
          <div className="text-sm font-bold text-slate-900">Add Storage Warehouse / Shop</div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={whName}
              onChange={(e) => setWhName(e.target.value)}
              placeholder="Warehouse Name *"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={whLocation}
              onChange={(e) => setWhLocation(e.target.value)}
              placeholder="Address / Postcode"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={whManager}
              onChange={(e) => setWhManager(e.target.value)}
              placeholder="Manager Name"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="tel"
              value={whPhone}
              onChange={(e) => setWhPhone(e.target.value)}
              placeholder="Contact Phone"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddWarehouse(false)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white"
            >
              Save Warehouse
            </button>
          </div>
        </form>
      )}

      {/* Add Vendor Inline Panel */}
      {showAddVendor && (
        <form
          onSubmit={handleAddVendor}
          className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3"
        >
          <div className="text-sm font-bold text-slate-900">Add Material Vendor / Supplier</div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              required
              value={venName}
              onChange={(e) => setVenName(e.target.value)}
              placeholder="Vendor Company *"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={venContact}
              onChange={(e) => setVenContact(e.target.value)}
              placeholder="Contact Person"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="tel"
              value={venPhone}
              onChange={(e) => setVenPhone(e.target.value)}
              placeholder="Phone"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="email"
              value={venEmail}
              onChange={(e) => setVenEmail(e.target.value)}
              placeholder="Email"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={venCategory}
              onChange={(e) => setVenCategory(e.target.value)}
              placeholder="Supplies (e.g. Box Bars)"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddVendor(false)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white"
            >
              Save Vendor
            </button>
          </div>
        </form>
      )}

      {/* Add Stock Item Inline Panel */}
      {showAddStock && (
        <form
          onSubmit={handleAddStock}
          className="rounded-2xl border border-amber-200 bg-white p-4 space-y-3"
        >
          <div className="text-sm font-bold text-slate-900">
            Add Product / Material to Warehouse
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={stkName}
              onChange={(e) => setStkName(e.target.value)}
              placeholder="Item Name (e.g. Box Bar 40x40) *"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm sm:col-span-2"
            />
            <input
              type="text"
              value={stkSku}
              onChange={(e) => setStkSku(e.target.value)}
              placeholder="SKU Code (auto if blank)"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />
            <input
              type="text"
              value={stkCategory}
              onChange={(e) => setStkCategory(e.target.value)}
              placeholder="Category"
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
            />

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Warehouse
              </label>
              <select
                value={stkWarehouseId}
                onChange={(e) => setStkWarehouseId(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Purchased From Vendor
              </label>
              <select
                value={stkVendorId}
                onChange={(e) => setStkVendorId(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 bg-white px-3 text-sm"
              >
                {vendors.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Buy Cost ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                value={stkCost}
                onChange={(e) => setStkCost(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Customer Sell Price ({currencySymbol})
              </label>
              <input
                type="number"
                step="0.01"
                value={stkSell}
                onChange={(e) => setStkSell(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Opening Quantity
              </label>
              <input
                type="number"
                value={stkQty}
                onChange={(e) => setStkQty(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Unit (pcs / pack / m)
              </label>
              <input
                type="text"
                value={stkUnit}
                onChange={(e) => setStkUnit(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-slate-500 mb-1">
                Low-Stock Alert Threshold
              </label>
              <input
                type="number"
                value={stkThreshold}
                onChange={(e) => setStkThreshold(e.target.value)}
                className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddStock(false)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="min-h-[40px] rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white"
            >
              Save to Warehouse
            </button>
          </div>
        </form>
      )}

      {/* Warehouse Filter Tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedWarehouseId('all')}
            className={`min-h-[38px] rounded-full px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              selectedWarehouseId === 'all'
                ? 'bg-[#0F2429] text-[#E5A93B]'
                : 'bg-white border border-[#D6E8E6] text-[#4B676B] hover:bg-[#E8F4F3]'
            }`}
          >
            All Warehouses ({stockItems.length})
          </button>
          {warehouses.map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedWarehouseId(w.id)}
              className={`min-h-[38px] rounded-full px-4 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                selectedWarehouseId === w.id
                  ? 'bg-[#0F2429] text-[#E5A93B]'
                  : 'bg-white border border-[#D6E8E6] text-[#4B676B] hover:bg-[#E8F4F3]'
              }`}
            >
              {w.name}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search stock name or SKU..."
          className="min-h-[40px] w-full sm:w-64 rounded-full border border-[#D6E8E6] bg-white px-4 text-sm focus:border-[#0E7B73] focus:outline-none"
        />
      </div>

      {/* Stock Cards Grid (Mobile-First, crisp tabular metrics) */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredStock.map((item) => {
          const wh = warehouses.find((w) => w.id === item.warehouseId);
          const vendor = vendors.find((v) => v.id === item.vendorId);
          const isLow = item.quantity <= item.minThreshold;

          return (
            <div
              key={item.id}
              className="rounded-3xl border border-[#D6E8E6] bg-white p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-[#4B676B]">
                      <span className="font-mono text-[#0E7B73]">{item.sku}</span> · {wh?.name || 'Warehouse'}
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-slate-900">
                      {item.name}
                    </h3>
                    <div className="mt-0.5 text-xs text-slate-500">
                      Vendor: {vendor?.name || '—'}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isLow ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Low Stock
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-emerald-700">
                        In Stock
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteStock(item.id)}
                      className="p-1.5 text-slate-400 hover:text-red-600"
                      aria-label="Delete stock item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-4 gap-2 border-y border-slate-100 py-3 text-center">
                  <div>
                    <div className="text-[11px] text-slate-500">Remaining</div>
                    <div
                      className={`font-mono text-base font-bold tabular-nums ${
                        isLow ? 'text-red-600' : 'text-slate-900'
                      }`}
                    >
                      {item.quantity} <span className="text-[11px] font-normal">{item.unit}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Taken Out</div>
                    <div className="font-mono text-base font-semibold text-slate-700 tabular-nums">
                      {item.totalDeducted}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Buy Cost</div>
                    <div className="font-mono text-sm font-semibold text-slate-700 tabular-nums">
                      {formatCurrency(item.costPrice, currencySymbol)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-slate-500">Sell Price</div>
                    <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                      {formatCurrency(item.sellPrice, currencySymbol)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-slate-500 tabular-nums">
                  Alert below: {item.minThreshold} {item.unit}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMovementTarget({ item, type: 'manual_out' });
                      setMovementQty('1');
                      setMovementNote('');
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#D6E8E6] bg-[#F5FBFB] px-3.5 text-xs font-semibold text-[#112226] hover:bg-[#E8F4F3] cursor-pointer"
                  >
                    <PackageMinus className="h-3.5 w-3.5 text-[#DF9422]" />
                    <span>Take Out</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMovementTarget({ item, type: 'restock' });
                      setMovementQty('20');
                      setMovementNote('Vendor restock');
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-teal px-4 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
                  >
                    <PackagePlus className="h-3.5 w-3.5" />
                    <span>Restock</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Stock Movement History */}
      <div className="rounded-3xl border border-[#D6E8E6] bg-white p-5">
        <h3 className="font-display text-sm font-bold text-[#112226]">
          Warehouse Movement &amp; Deduction Log
        </h3>
        <div className="mt-3 divide-y divide-slate-100">
          {stockMovements.slice(0, 12).map((mov) => (
            <div
              key={mov.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
            >
              <div>
                <span className="font-semibold text-slate-900">{mov.stockItemName}</span>
                <span className="text-slate-500"> · {mov.warehouseName}</span>
                <div className="text-slate-500">{mov.note}</div>
              </div>
              <div className="text-right">
                <div
                  className={`font-mono font-bold tabular-nums ${
                    mov.quantityDelta < 0 ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {mov.quantityDelta > 0 ? `+${mov.quantityDelta}` : mov.quantityDelta}
                </div>
                <div className="text-[11px] text-slate-400">
                  {new Date(mov.createdAt).toLocaleDateString('en-GB')}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick Takeout / Restock Modal */}
      {movementTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 p-0 sm:p-4">
          <form
            onSubmit={handleMovementSubmit}
            className="w-full max-w-md rounded-t-3xl sm:rounded-2xl bg-white p-5 space-y-4 shadow-xl"
          >
            <div>
              <div className="text-xs font-semibold text-amber-700">
                {movementTarget.type === 'manual_out'
                  ? 'Mark Taken Out from Warehouse'
                  : 'Restock Warehouse Item'}
              </div>
              <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                {movementTarget.item.name}
              </h3>
              <p className="text-xs text-slate-500 tabular-nums">
                Currently in stock: {movementTarget.item.quantity} {movementTarget.item.unit}
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Quantity ({movementTarget.item.unit})
              </label>
              <input
                type="number"
                min="1"
                required
                value={movementQty}
                onChange={(e) => setMovementQty(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 font-mono text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Reason / Project Note
              </label>
              <input
                type="text"
                value={movementNote}
                onChange={(e) => setMovementNote(e.target.value)}
                placeholder="e.g. Taken for Wembley shop shutter job"
                className="min-h-[44px] w-full rounded-xl border border-slate-200 px-3 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMovementTarget(null)}
                className="min-h-[44px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] rounded-xl bg-slate-900 px-5 text-xs font-semibold text-white"
              >
                {movementTarget.type === 'manual_out' ? 'Confirm Takeout' : 'Confirm Restock'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
