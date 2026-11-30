import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Upload,
  Check,
  Download,
  Copy,
  FileCode2,
  Plus,
  Trash2,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import type { CatalogCategory, CatalogItem, SiteSettings, VisualType } from '../../types.ts';
import {
  buildPhpMySqliBundle,
  downloadPhpZipArchive,
} from '../../lib/phpBundleGenerator.ts';
import { formatCurrency } from '../../lib/calculations.ts';

interface CmsAndExportTabProps {
  adminToken: string;
  adminEmail: string;
  mode: 'cms' | 'php-export';
  settings: SiteSettings;
  catalog: CatalogItem[];
  onRefresh: () => Promise<void>;
}

export function CmsAndExportTab({
  adminToken,
  adminEmail,
  mode,
  settings,
  catalog,
  onRefresh,
}: CmsAndExportTabProps) {
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  // Admin Credentials update state
  const [secEmail, setSecEmail] = useState(adminEmail || settings.alertEmail);
  const [secPassword, setSecPassword] = useState('');
  const [secSaved, setSecSaved] = useState('');

  // Add catalog product state
  const [showAddCat, setShowAddCat] = useState(false);
  const [catName, setCatName] = useState('');
  const [catSku, setCatSku] = useState('');
  const [catCategory, setCatCategory] = useState<CatalogCategory>('Gondola');
  const [catPrice, setCatPrice] = useState('249');
  const [catSpec, setCatSpec] = useState('');
  const [catDims, setCatDims] = useState('2100H × 1000W × 470D mm');
  const [catLoad, setCatLoad] = useState('120 kg / shelf');
  const [catVisual, setCatVisual] = useState<VisualType>('gondola');
  const [catFeatured, setCatFeatured] = useState(false);

  // PHP Export state
  const bundleFiles = buildPhpMySqliBundle(settings);
  const [selectedFilePath, setSelectedFilePath] = useState(bundleFiles[0].path);
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [downloadingZip, setDownloadingZip] = useState(false);

  function handleLogoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm({ ...form, logoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveSettings(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(form),
      });
      await onRefresh();
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdateCredentials(e: FormEvent) {
    e.preventDefault();
    setSecSaved('');
    const res = await fetch('/api/admin/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ email: secEmail.trim(), newPassword: secPassword }),
    });
    const data = await res.json();
    if (res.ok) {
      setSecPassword('');
      setSecSaved(`Admin login & security alert Gmail updated to ${data.adminEmail}`);
      await onRefresh();
    } else {
      setSecSaved(data.error || 'Failed to update credentials');
    }
  }

  async function handleAddCatalogItem(e: FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    await fetch('/api/admin/catalog', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        sku: catSku.trim() || undefined,
        name: catName.trim(),
        category: catCategory,
        price: Number(catPrice || 0),
        shortSpec: catSpec.trim() || 'Heavy-duty commercial retail shelving bay',
        dimensions: catDims,
        loadCapacity: catLoad,
        visualType: catVisual,
        featured: catFeatured,
        unitLabel: 'per bay',
      }),
    });
    setCatName('');
    setCatSku('');
    setCatSpec('');
    setCatFeatured(false);
    setShowAddCat(false);
    await onRefresh();
  }

  async function handleDeleteCatalog(id: string) {
    await fetch(`/api/admin/catalog/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await onRefresh();
  }

  async function handleDownloadZip() {
    setDownloadingZip(true);
    try {
      await downloadPhpZipArchive(settings);
    } finally {
      setDownloadingZip(false);
    }
  }

  function handleCopyFile(path: string, content: string) {
    navigator.clipboard?.writeText(content);
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(null), 1800);
  }

  if (mode === 'php-export') {
    const activeFile =
      bundleFiles.find((f) => f.path === selectedFilePath) || bundleFiles[0];

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#D6E8E6] bg-white p-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#112226]">
              Complete PHP, MySQLi, HTML, CSS &amp; JS Source Package
            </h2>
            <p className="mt-1 text-xs text-[#4B676B]">
              Full <span className="font-mono">index.php</span>, <span className="font-mono">shop.php</span>, <span className="font-mono">about.php</span>, <span className="font-mono">contact.php</span>, <span className="font-mono">cart.php</span> + linked Admin Console, images &amp; <span className="font-mono">database.sql</span>.
            </p>
          </div>
          <button
            type="button"
            disabled={downloadingZip}
            onClick={handleDownloadZip}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-teal px-5 text-xs font-semibold text-white shadow-glow hover:opacity-95 cursor-pointer"
          >
            <Download className="h-4 w-4" />
            <span>{downloadingZip ? 'Packaging ZIP...' : 'Download Complete PHP + MySQLi ZIP'}</span>
          </button>
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          <div className="rounded-3xl border border-[#D6E8E6] bg-white p-3 lg:col-span-4 space-y-1">
            <div className="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[#4B676B]">
              Project Files ({bundleFiles.length})
            </div>
            {bundleFiles.map((f) => (
              <button
                key={f.path}
                type="button"
                onClick={() => setSelectedFilePath(f.path)}
                className={`flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-left text-xs transition-colors cursor-pointer ${
                  activeFile.path === f.path
                    ? 'bg-[#0F2429] text-[#E5A93B]'
                    : 'text-[#112226] hover:bg-[#E8F4F3]'
                }`}
              >
                <FileCode2 className="h-4 w-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-mono font-semibold">{f.path}</div>
                </div>
              </button>
            ))}
          </div>

          <div className="rounded-3xl border border-[#D6E8E6] bg-[#0F2429] text-[#ECF9F8] lg:col-span-8 overflow-hidden flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-4 py-3">
              <div>
                <div className="font-mono text-xs font-bold text-white">{activeFile.path}</div>
                <div className="text-[11px] text-slate-400">{activeFile.description}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyFile(activeFile.path, activeFile.content)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-slate-800 px-3 text-xs font-semibold text-white hover:bg-slate-700"
              >
                {copiedPath === activeFile.path ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>
            <pre className="max-h-[520px] overflow-auto p-4 font-mono text-[11px] leading-relaxed text-slate-200">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSaveSettings}
        className="rounded-3xl border border-[#D6E8E6] bg-white p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8F4F3] pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#112226]">
              Website Brand, Round Logo, Captions &amp; PayPal CMS
            </h2>
            <p className="text-xs text-[#4B676B]">
              Changes broadcast in real time and immediately update the live customer website.
            </p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-teal px-5 text-xs font-semibold text-white shadow-glow hover:opacity-95 cursor-pointer"
          >
            {savedToast ? <Check className="h-4 w-4" /> : null}
            <span>{saving ? 'Saving...' : savedToast ? 'Saved Live ✓' : 'Save & Broadcast Live'}</span>
          </button>
        </div>

        {/* Round Logo Uploader */}
        <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-2 border-slate-300 bg-white">
            {form.logoDataUrl ? (
              <img
                src={form.logoDataUrl}
                alt="Round logo preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="text-[11px] font-bold text-slate-500">Round</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800">
              <Upload className="h-4 w-4" />
              <span>Upload Round Logo</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="sr-only"
              />
            </label>
            {form.logoDataUrl && (
              <button
                type="button"
                onClick={() => setForm({ ...form, logoDataUrl: '' })}
                className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
              >
                Reset to Vector Mark
              </button>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Website Brand Name (currently {form.brandName})
            </label>
            <input
              type="text"
              value={form.brandName}
              onChange={(e) => setForm({ ...form, brandName: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm font-semibold"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Currency Symbol
            </label>
            <input
              type="text"
              value={form.currencySymbol}
              onChange={(e) => setForm({ ...form, currencySymbol: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Hero Eyebrow Caption
            </label>
            <input
              type="text"
              value={form.heroEyebrow}
              onChange={(e) => setForm({ ...form, heroEyebrow: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Hero Headline
            </label>
            <input
              type="text"
              value={form.heroHeadline}
              onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Hero Sub-Caption
            </label>
            <textarea
              rows={2}
              value={form.heroSubcaption}
              onChange={(e) => setForm({ ...form, heroSubcaption: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Primary CTA Button Caption
            </label>
            <input
              type="text"
              value={form.heroPrimaryCta}
              onChange={(e) => setForm({ ...form, heroPrimaryCta: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Secondary CTA Button Caption
            </label>
            <input
              type="text"
              value={form.heroSecondaryCta}
              onChange={(e) => setForm({ ...form, heroSecondaryCta: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Craftsmanship Section Headline
            </label>
            <input
              type="text"
              value={form.storyHeadline}
              onChange={(e) => setForm({ ...form, storyHeadline: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              About / Craftsmanship Caption
            </label>
            <textarea
              rows={2}
              value={form.storyCaption}
              onChange={(e) => setForm({ ...form, storyCaption: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Footer Brand Description
            </label>
            <input
              type="text"
              value={form.footerText || ''}
              onChange={(e) => setForm({ ...form, footerText: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Admin Gmail (Security, Low-Stock &amp; Order Alerts)
            </label>
            <input
              type="email"
              value={form.alertEmail}
              onChange={(e) => setForm({ ...form, alertEmail: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-amber-300 bg-amber-50/40 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Sales Contact Email
            </label>
            <input
              type="email"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Contact Phone
            </label>
            <input
              type="tel"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Company Address
            </label>
            <input
              type="text"
              value={form.companyAddress}
              onChange={(e) => setForm({ ...form, companyAddress: e.target.value })}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
        </div>

        {/* PayPal Payment Gateway Configuration */}
        <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <CreditCard className="h-4 w-4 text-blue-700" />
            <span>PayPal Payment Gateway Settings (GBP £)</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                PayPal Mode
              </label>
              <select
                value={form.paypalMode}
                onChange={(e) =>
                  setForm({ ...form, paypalMode: e.target.value as 'sandbox' | 'live' })
                }
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold"
              >
                <option value="sandbox">Sandbox / Express Test</option>
                <option value="live">Live UK PayPal Checkout</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                PayPal Merchant Email
              </label>
              <input
                type="email"
                value={form.paypalMerchantEmail}
                onChange={(e) => setForm({ ...form, paypalMerchantEmail: e.target.value })}
                placeholder="business@kaaalshelf.co.uk"
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                PayPal Client ID (optional for SDK)
              </label>
              <input
                type="text"
                value={form.paypalClientId}
                onChange={(e) => setForm({ ...form, paypalClientId: e.target.value })}
                placeholder="Leave blank for built-in Express Test"
                className="min-h-[40px] w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Admin Login Credentials Security Update */}
      <form
        onSubmit={handleUpdateCredentials}
        className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-700" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Admin Login Gmail &amp; Password
          </h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Admin Login Gmail
            </label>
            <input
              type="email"
              required
              value={secEmail}
              onChange={(e) => setSecEmail(e.target.value)}
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              New Admin Password (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={secPassword}
              onChange={(e) => setSecPassword(e.target.value)}
              placeholder="Enter new password"
              className="min-h-[42px] w-full rounded-xl border border-slate-200 px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] rounded-full bg-[#0F2429] px-5 text-xs font-semibold text-[#ECF9F8] hover:opacity-95 cursor-pointer"
          >
            Update Admin Password
          </button>
        </div>
        {secSaved && <p className="text-xs font-semibold text-[#0E7B73]">{secSaved}</p>}
      </form>

      {/* Storefront Catalog Manager */}
      <div className="rounded-3xl border border-[#D6E8E6] bg-white p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#112226]">
              Public Storefront Systems ({catalog.length})
            </h3>
            <p className="text-xs text-[#4B676B]">
              Products shown live to UK customers on the website.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddCat((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-teal px-4 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Storefront Product</span>
          </button>
        </div>

        {showAddCat && (
          <form
            onSubmit={handleAddCatalogItem}
            className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="Product Name *"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
            />
            <input
              type="text"
              value={catSku}
              onChange={(e) => setCatSku(e.target.value)}
              placeholder="SKU"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
            />
            <select
              value={catCategory}
              onChange={(e) => setCatCategory(e.target.value as CatalogCategory)}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
            >
              <option value="Gondola">Gondola</option>
              <option value="Wall">Wall</option>
              <option value="Warehouse">Warehouse</option>
              <option value="Specialist">Specialist</option>
            </select>
            <input
              type="number"
              step="0.01"
              value={catPrice}
              onChange={(e) => setCatPrice(e.target.value)}
              placeholder="Price"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-mono"
            />
            <select
              value={catVisual}
              onChange={(e) => setCatVisual(e.target.value as VisualType)}
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
            >
              <option value="gondola">Gondola SVG</option>
              <option value="wall-bay">Wall Bay SVG</option>
              <option value="slatwall">Slatwall SVG</option>
              <option value="pallet-rack">Pallet Rack SVG</option>
              <option value="shutter">Roller Shutter SVG</option>
              <option value="counter">Counter SVG</option>
            </select>
            <input
              type="text"
              value={catDims}
              onChange={(e) => setCatDims(e.target.value)}
              placeholder="Dimensions"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
            />
            <input
              type="text"
              value={catLoad}
              onChange={(e) => setCatLoad(e.target.value)}
              placeholder="Load Capacity"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs"
            />
            <input
              type="text"
              value={catSpec}
              onChange={(e) => setCatSpec(e.target.value)}
              placeholder="Short Specification"
              className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs sm:col-span-2"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-full bg-teal px-4 text-xs font-semibold text-white cursor-pointer"
            >
              Publish Live to Storefront
            </button>
          </form>
        )}

        <div className="divide-y divide-slate-100">
          {catalog.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
            >
              <div>
                <div className="font-semibold text-slate-900">{item.name}</div>
                <div className="text-slate-500">
                  <span className="font-mono">{item.sku}</span> · {item.category} · {item.dimensions}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono font-bold text-slate-900 tabular-nums">
                  {formatCurrency(item.price, settings.currencySymbol)}
                </span>
                <button
                  type="button"
                  onClick={() => handleDeleteCatalog(item.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600"
                  aria-label="Remove product"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
