import { useState } from 'react';
import {
  LayoutDashboard,
  Warehouse,
  FileText,
  Receipt,
  Palette,
  Code2,
  Bell,
  ExternalLink,
  AlertTriangle,
  ArrowRight,
  CheckCheck,
  Inbox,
  ShieldAlert,
  CreditCard,
  LogOut,
} from 'lucide-react';
import type { AppDatabase } from '../types.ts';
import { calculateProjectFinancials, formatCurrency } from '../lib/calculations.ts';
import { WarehousesStockTab } from './admin/WarehousesStockTab.tsx';
import { QuotationsInvoicesTab } from './admin/QuotationsInvoicesTab.tsx';
import { CmsAndExportTab } from './admin/CmsAndExportTab.tsx';

export type AdminTab =
  | 'overview'
  | 'warehouses'
  | 'quotations'
  | 'invoices'
  | 'cms'
  | 'php-export';

interface AdminDashboardProps {
  adminToken: string;
  adminEmail: string;
  db: AppDatabase;
  onRefresh: () => Promise<void>;
  onSwitchToStorefront: () => void;
  onLogout: () => void;
}

export function AdminDashboard({
  adminToken,
  adminEmail,
  db,
  onRefresh,
  onSwitchToStorefront,
  onLogout,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const cur = db.settings.currencySymbol || '£';

  const lowStockItems = db.stockItems.filter((s) => s.quantity <= s.minThreshold);
  const totalStockValue = db.stockItems.reduce(
    (sum, s) => sum + s.quantity * s.costPrice,
    0
  );
  const totalInvoiced = db.invoices.reduce((sum, i) => sum + i.grandTotal, 0);
  const totalCollected = db.invoices.reduce((sum, i) => sum + i.paidAmount, 0);
  const pendingQuotesCount = db.quotations.filter(
    (q) => q.status !== 'invoiced' && q.status !== 'rejected'
  ).length;
  const unreadAlerts = db.alerts.filter((a) => !a.read);

  async function handleMarkAlertsRead() {
    await fetch('/api/admin/alerts/mark-read', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await onRefresh();
  }

  async function handleConvertInquiry(inquiryId: string) {
    setConvertingId(inquiryId);
    try {
      await fetch(`/api/admin/inquiries/${inquiryId}/convert`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      await onRefresh();
      setActiveTab('quotations');
    } finally {
      setConvertingId(null);
    }
  }

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: 'Overview & Alerts', icon: LayoutDashboard },
    { id: 'warehouses', label: 'Warehouses & Stock', icon: Warehouse },
    { id: 'quotations', label: 'Quotations', icon: FileText },
    { id: 'invoices', label: 'Invoices & Profit', icon: Receipt },
    { id: 'cms', label: 'Logo, Captions & PayPal', icon: Palette },
    { id: 'php-export', label: 'PHP / MySQLi Files', icon: Code2 },
  ];

  return (
    <div className="min-h-screen bg-[#F5FBFB] text-[#112226] pb-20 lg:pb-0 lg:flex">
      {/* Desktop Deep Petrol Sidebar matching kaal-shelf-studio */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-white/10 bg-[#0F2429] text-[#ECF9F8]">
        <div className="flex h-16 items-center gap-3 border-b border-white/10 px-5">
          {db.settings.logoDataUrl ? (
            <img
              src={db.settings.logoDataUrl}
              alt={db.settings.brandName}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-[#E5A93B]"
            />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gold text-sm font-bold text-[#2E2009] ring-2 ring-white/30 font-display">
              {db.settings.brandName.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="font-display text-lg font-bold text-[#ECF9F8] truncate">
            {db.settings.brandName}
          </span>
        </div>

        <nav className="flex-1 space-y-1.5 p-3">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex min-h-[42px] w-full items-center justify-between rounded-2xl px-3.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-gold text-[#2E2009] shadow-gold'
                    : 'text-[#ECF9F8]/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.id === 'overview' && unreadAlerts.length > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-[#2E2009]' : 'text-[#E5A93B]'
                    }`}
                  >
                    {unreadAlerts.length}
                  </span>
                )}
                {item.id === 'warehouses' && lowStockItems.length > 0 && (
                  <span className="font-mono text-[11px] text-red-400 tabular-nums">
                    {lowStockItems.length}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3 space-y-2">
          <div className="px-2 text-[11px] text-[#ECF9F8]/65 truncate">
            Signed in: <strong className="text-[#ECF9F8]">{adminEmail}</strong>
          </div>
          <button
            type="button"
            onClick={onSwitchToStorefront}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-3 text-xs font-semibold text-[#ECF9F8] hover:bg-white/20 cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[#E5A93B]" />
            <span>View Public Website</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex min-h-[38px] w-full items-center justify-center gap-2 rounded-2xl border border-red-400/30 bg-red-500/15 px-3 text-xs font-semibold text-red-200 hover:bg-red-500/25 cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Lock &amp; Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-[#D6E8E6] bg-white/85 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs text-[#4B676B] hidden sm:inline">Admin Console</span>
            <span className="text-xs text-[#0E7B73] hidden sm:inline">/</span>
            <h1 className="font-display text-sm sm:text-base font-bold text-[#112226] truncate">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="lg:hidden inline-flex min-h-[38px] items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700"
              aria-label="Log out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onSwitchToStorefront}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-teal px-4 text-xs font-semibold text-white shadow-glow hover:opacity-95 whitespace-nowrap cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl p-4 sm:p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => setActiveTab('cms')}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#D6E8E6] bg-white px-3 text-xs font-semibold text-[#112226]"
                >
                  <Palette className="h-4 w-4 text-[#0E7B73]" />
                  <span>CMS &amp; PayPal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('php-export')}
                  className="flex min-h-[44px] items-center justify-center gap-2 rounded-2xl border border-[#D6E8E6] bg-white px-3 text-xs font-semibold text-[#112226]"
                >
                  <Code2 className="h-4 w-4 text-[#E5A93B]" />
                  <span>PHP / MySQLi Zip</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-3xl border border-[#D6E8E6] bg-white p-4">
                  <div className="text-xs text-[#4B676B]">Warehouse Stock Value</div>
                  <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[#112226] tabular-nums">
                    {formatCurrency(totalStockValue, cur)}
                  </div>
                  <div className="mt-1 text-[11px] text-[#4B676B] tabular-nums">
                    {db.stockItems.length} SKUs across {db.warehouses.length} warehouses
                  </div>
                </div>

                <div className="rounded-3xl border border-[#D6E8E6] bg-white p-4">
                  <div className="text-xs text-[#4B676B]">Low-Stock Alerts</div>
                  <div
                    className={`mt-1 font-mono text-xl sm:text-2xl font-bold tabular-nums ${
                      lowStockItems.length > 0 ? 'text-red-600' : 'text-[#0E7B73]'
                    }`}
                  >
                    {lowStockItems.length}
                  </div>
                  <div className="mt-1 text-[11px] text-[#4B676B]">
                    Below minimum threshold
                  </div>
                </div>

                <div className="rounded-3xl border border-[#D6E8E6] bg-white p-4">
                  <div className="text-xs text-[#4B676B]">Active Quotations</div>
                  <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[#112226] tabular-nums">
                    {pendingQuotesCount}
                  </div>
                  <div className="mt-1 text-[11px] text-[#4B676B]">
                    Awaiting approval / invoice
                  </div>
                </div>

                <div className="rounded-3xl border border-[#D6E8E6] bg-white p-4">
                  <div className="text-xs text-[#4B676B]">Collected / Invoiced</div>
                  <div className="mt-1 font-mono text-xl sm:text-2xl font-bold text-[#0E7B73] tabular-nums">
                    {formatCurrency(totalCollected, cur)}
                  </div>
                  <div className="mt-1 text-[11px] text-[#4B676B] tabular-nums">
                    of {formatCurrency(totalInvoiced, cur)} invoiced
                  </div>
                </div>
              </div>

              {/* Website Inquiries & PayPal Orders */}
              <section className="rounded-3xl border border-[#D6E8E6] bg-white p-4 sm:p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Inbox className="h-4 w-4 text-[#0E7B73]" />
                    <h2 className="font-display text-base font-bold text-[#112226]">
                      Website Orders, PayPal Payments &amp; Quote Requests ({db.inquiries.length})
                    </h2>
                  </div>
                </div>

                {db.inquiries.length === 0 ? (
                  <p className="text-xs text-[#4B676B]">
                    No website inquiries submitted yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#E8F4F3]">
                    {db.inquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-semibold text-[#0E7B73] uppercase">
                              {inq.paymentMethod === 'paypal'
                                ? 'PayPal Paid Order'
                                : inq.type === 'order'
                                  ? 'Direct Order'
                                  : 'Quote Request'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#112226]">
                              {inq.companyName || inq.customerName}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#4B676B] tabular-nums">
                              {inq.customerPhone}
                            </span>
                            {inq.paypalTransactionId && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono text-[#0E7B73] font-semibold">
                                  Tx: {inq.paypalTransactionId}
                                </span>
                              </>
                            )}
                          </div>
                          {inq.floorplanNotes && (
                            <p className="text-xs text-[#4B676B]">{inq.floorplanNotes}</p>
                          )}
                          {inq.items.length > 0 && (
                            <div className="text-[11px] text-[#4B676B] tabular-nums">
                              Items: {inq.items.map((x) => `${x.qty}× ${x.name}`).join(', ')} · Total:{' '}
                              {formatCurrency(inq.estimatedTotal, cur)}
                            </div>
                          )}
                        </div>

                        <div className="shrink-0">
                          {inq.status === 'converted' ? (
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTab(
                                  inq.paymentMethod === 'paypal' ? 'invoices' : 'quotations'
                                )
                              }
                              className="min-h-[38px] rounded-full border border-[#0E7B73]/30 bg-[#E8F4F3] px-4 text-xs font-semibold text-[#0E7B73] cursor-pointer"
                            >
                              {inq.paymentMethod === 'paypal'
                                ? 'Paid Invoice Ready'
                                : 'Converted to Quote'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={convertingId === inq.id}
                              onClick={() => handleConvertInquiry(inq.id)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-teal px-4 text-xs font-semibold text-white hover:opacity-95 cursor-pointer"
                            >
                              <span>Convert to Quotation</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Real-Time Security, Low-Stock, PayPal & Order Gmail Alert Feed */}
              <section className="rounded-3xl border border-[#D6E8E6] bg-white p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell className="h-4 w-4 text-[#E5A93B]" />
                    <h2 className="font-display text-base font-bold text-[#112226]">
                      Real-Time Security, PayPal &amp; Stock Gmail Alert Log
                    </h2>
                  </div>
                  {unreadAlerts.length > 0 && (
                    <button
                      type="button"
                      onClick={handleMarkAlertsRead}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#D6E8E6] px-3.5 text-xs font-semibold text-[#112226] hover:bg-[#E8F4F3] cursor-pointer"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      <span>Mark All Read</span>
                    </button>
                  )}
                </div>

                <div className="divide-y divide-[#E8F4F3]">
                  {db.alerts.slice(0, 15).map((alert) => (
                    <div key={alert.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                      <div className="flex items-start gap-2.5">
                        {alert.category === 'security_intrusion' ? (
                          <ShieldAlert className="h-4 w-4 shrink-0 text-red-600 mt-0.5" />
                        ) : alert.category === 'low_stock' ? (
                          <AlertTriangle className="h-4 w-4 shrink-0 text-[#E5A93B] mt-0.5" />
                        ) : alert.category === 'paypal_payment' ? (
                          <CreditCard className="h-4 w-4 shrink-0 text-[#0E7B73] mt-0.5" />
                        ) : (
                          <Bell className="h-4 w-4 shrink-0 text-[#0E7B73] mt-0.5" />
                        )}
                        <div>
                          <div className="font-semibold text-[#112226]">
                            {alert.title}
                            {!alert.read && (
                              <span className="ml-2 text-[11px] font-bold text-[#0E7B73]">
                                New
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-[#4B676B]">{alert.message}</div>
                          <div className="mt-1 text-[11px] text-[#4B676B]/80">
                            Gmail Alert → {alert.recipientEmail} · {new Date(alert.createdAt).toLocaleString('en-GB')}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {db.quotations.length > 0 && (
                <section className="rounded-3xl border border-[#D6E8E6] bg-white p-4 sm:p-5">
                  <h2 className="font-display text-base font-bold text-[#112226]">
                    Recent Quotations Snapshot
                  </h2>
                  <div className="mt-3 divide-y divide-[#E8F4F3] text-xs">
                    {db.quotations.slice(0, 4).map((q) => {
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
                          className="flex items-center justify-between gap-2 py-2.5"
                        >
                          <div>
                            <span className="font-mono font-semibold text-[#0E7B73]">{q.quoteNumber}</span> ·{' '}
                            <span className="font-semibold text-[#112226]">{q.projectTitle}</span>
                          </div>
                          <div className="font-mono font-bold tabular-nums">
                            {formatCurrency(calc.grandTotal, cur)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          )}

          {activeTab === 'warehouses' && (
            <WarehousesStockTab
              adminToken={adminToken}
              warehouses={db.warehouses}
              vendors={db.vendors}
              stockItems={db.stockItems}
              stockMovements={db.stockMovements}
              currencySymbol={cur}
              onRefresh={onRefresh}
            />
          )}

          {(activeTab === 'quotations' || activeTab === 'invoices') && (
            <QuotationsInvoicesTab
              adminToken={adminToken}
              mode={activeTab}
              quotations={db.quotations}
              invoices={db.invoices}
              stockItems={db.stockItems}
              warehouses={db.warehouses}
              settings={db.settings}
              onRefresh={onRefresh}
              onSwitchMode={(m) => setActiveTab(m)}
            />
          )}

          {(activeTab === 'cms' || activeTab === 'php-export') && (
            <CmsAndExportTab
              adminToken={adminToken}
              adminEmail={adminEmail}
              mode={activeTab}
              settings={db.settings}
              catalog={db.catalog}
              onRefresh={onRefresh}
            />
          )}
        </main>
      </div>

      {/* Mobile Admin Bottom Tab Bar matching kaal-shelf-studio Deep Teal */}
      <nav
        aria-label="Admin mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-5 border-t border-white/10 bg-[#0F2429]/95 text-[#ECF9F8] backdrop-blur-md lg:hidden"
      >
        {(
          [
            ['overview', 'Alerts', LayoutDashboard],
            ['warehouses', 'Stock', Warehouse],
            ['quotations', 'Quotes', FileText],
            ['invoices', 'Invoices', Receipt],
            ['cms', 'CMS', Palette],
          ] as const
        ).map(([id, label, Icon]) => {
          const active = activeTab === id || (id === 'cms' && activeTab === 'php-export');
          return (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex min-h-[44px] flex-col items-center justify-center text-[10px] font-semibold ${
                active ? 'text-[#E5A93B]' : 'text-[#ECF9F8]/75'
              }`}
            >
              <Icon className="h-4 w-4 mb-0.5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
