import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
} from 'react';
import {
  ArrowRight,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Star,
  Trash2,
  Truck,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import type {
  CatalogCategory,
  CatalogItem,
  InquiryItem,
  SiteSettings,
} from '../types.ts';
import { PayPalCheckoutButton } from './PayPalCheckoutButton.tsx';
import { formatCurrency } from '../lib/calculations.ts';

export type CustomerPage = 'home' | 'shop' | 'about' | 'contact' | 'cart';

interface StorefrontProps {
  settings: SiteSettings;
  catalog: CatalogItem[];
  onSwitchToAdmin: () => void;
  onInquirySubmitted: () => Promise<void>;
}

const CATEGORIES: CatalogCategory[] = ['Gondola', 'Wall', 'Warehouse', 'Specialist'];

const CATEGORY_IMAGES: Record<CatalogCategory, string> = {
  Gondola: '/assets/images/gondola.jpg',
  Wall: '/assets/images/wall-shelving.jpg',
  Warehouse: '/assets/images/warehouse.jpg',
  Specialist: '/assets/images/specialist.jpg',
};

function getProductImage(item: CatalogItem): string {
  return item.imageUrl || CATEGORY_IMAGES[item.category] || '/assets/images/gondola.jpg';
}

function getInitialPage(): CustomerPage {
  const h = window.location.hash.replace('#', '');
  if (h === 'shop' || h === 'about' || h === 'contact' || h === 'cart') {
    return h;
  }
  return 'home';
}

function BrandLogo({
  name,
  logoUrl,
  size = 44,
}: {
  name: string;
  logoUrl?: string;
  size?: number;
}) {
  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={name}
        width={size}
        height={size}
        referrerPolicy="no-referrer"
        className="rounded-full object-cover ring-2 ring-[#E5A93B] shrink-0"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="grid place-items-center rounded-full bg-gold font-display text-lg font-bold text-[#2E2009] ring-2 ring-white/40 shrink-0"
      style={{ width: size, height: size }}
    >
      {(name || 'K').charAt(0).toUpperCase()}
    </span>
  );
}

function Reveal({
  children,
  v = 'up',
  delay = 0,
  className = '',
}: {
  children: ReactNode;
  v?: 'up' | 'left' | 'right' | 'zoom' | 'flip' | 'blur';
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const initialTransform: Record<string, string> = {
    up: 'translate-y-12 opacity-0',
    left: '-translate-x-16 opacity-0',
    right: 'translate-x-16 opacity-0',
    zoom: 'scale-90 opacity-0',
    flip: '[transform:perspective(900px)_rotateX(24deg)] opacity-0 origin-top',
    blur: 'translate-y-5 blur-sm opacity-0',
  };

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`transition-all duration-700 ease-out ${
        visible ? 'opacity-100 translate-x-0 translate-y-0 scale-100 blur-none' : initialTransform[v]
      } ${className}`}
    >
      {children}
    </div>
  );
}

function PageBanner({
  eyebrow,
  title,
  subtitle,
  image,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  image: string;
}) {
  const [scrollOffset, setScrollOffset] = useState(0);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const onScroll = () => setScrollOffset(window.scrollY * 0.35);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const words = title.split(' ');

  return (
    <section className="relative flex min-h-[58vh] items-end overflow-hidden bg-deep pb-16 pt-36 text-deep-foreground">
      <div
        className="absolute inset-0 -top-20 will-change-transform"
        style={{ transform: `translate3d(0, ${scrollOffset}px, 0)` }}
      >
        <img
          src={image}
          alt=""
          referrerPolicy="no-referrer"
          className="h-[120%] w-full object-cover opacity-50"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#0F2429] via-[#0F2429]/65 to-transparent" />
      <div className="absolute -right-20 top-20 h-72 w-72 animate-blob bg-[#E5A93B]/35 blur-3xl pointer-events-none" />
      <div className="relative mx-auto w-full max-w-6xl px-5">
        <span className="glass inline-block rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-[#E5A93B]">
          {eyebrow}
        </span>
        <h1 className="mt-5 max-w-3xl overflow-hidden text-4xl font-bold leading-tight sm:text-6xl text-balance">
          {words.map((word, idx) => (
            <span key={`${word}-${idx}`} className="inline-block overflow-hidden pr-3">
              <span
                className="inline-block animate-word"
                style={{ animationDelay: `${idx * 90}ms` }}
              >
                {word}
              </span>
            </span>
          ))}
        </h1>
        <p
          className="mt-4 max-w-xl text-lg text-[#ECF9F8]/80 animate-pop"
          style={{ animationDelay: '360ms' }}
        >
          {subtitle}
        </p>
      </div>
    </section>
  );
}

function ProductCard({
  product,
  currencySymbol,
  onAdd,
}: {
  product: CatalogItem;
  currencySymbol: string;
  onAdd: (item: CatalogItem) => void;
}) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [addedFlash, setAddedFlash] = useState(false);

  return (
    <div
      ref={cardRef}
      onMouseMove={(e) => {
        const el = cardRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        el.style.transform = `perspective(900px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg) translateY(-6px)`;
      }}
      onMouseLeave={() => {
        if (cardRef.current) cardRef.current.style.transform = '';
      }}
      className="group glass-light flex h-full flex-col overflow-hidden rounded-3xl transition-transform duration-300 ease-out"
    >
      <div className="relative aspect-square overflow-hidden bg-[#E8F4F3]">
        <img
          src={getProductImage(product)}
          alt={product.name}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
        />
        <span className="glass absolute left-3 top-3 rounded-full px-3 py-1 text-xs font-semibold text-[#ECF9F8] bg-[#0F2429]/55">
          {product.category}
        </span>
        {product.featured && (
          <span className="absolute right-3 top-3 rounded-full bg-gold px-3 py-1 text-xs font-bold text-[#2E2009] shadow-gold">
            Bestseller
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold text-[#112226]">{product.name}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-sm text-[#4B676B]">
          {product.shortSpec}
        </p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="font-display text-2xl font-bold text-[#0E7B73] tabular-nums">
            {formatCurrency(product.price, currencySymbol)}
          </span>
          <button
            type="button"
            onClick={() => {
              onAdd(product);
              setAddedFlash(true);
              setTimeout(() => setAddedFlash(false), 1200);
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-teal px-4 py-2 text-sm font-semibold text-white shadow-glow transition hover:scale-105 active:scale-95 cursor-pointer"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>{addedFlash ? 'Added' : 'Add'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function Storefront({
  settings,
  catalog,
  onSwitchToAdmin,
  onInquirySubmitted,
}: StorefrontProps) {
  const cur = settings.currencySymbol || '£';
  const [page, setPage] = useState<CustomerPage>(getInitialPage);
  const [scrolled, setScrolled] = useState(false);
  const [heroScrollY, setHeroScrollY] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<'All' | CatalogCategory>('All');
  const [basket, setBasket] = useState<InquiryItem[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Contact / Checkout form states
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [siteAddress, setSiteAddress] = useState('');
  const [messageText, setMessageText] = useState('');
  const [floorplanImageUrl, setFloorplanImageUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [contactSuccess, setContactSuccess] = useState(false);
  const [paypalReceipt, setPaypalReceipt] = useState<{
    invoiceNumber: string;
    paypalTx: string;
    total: number;
  } | null>(null);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 30);
      setHeroScrollY(y);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onHashChange = () => setPage(getInitialPage());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  function navigateTo(nextPage: CustomerPage, category?: 'All' | CatalogCategory) {
    setPage(nextPage);
    if (category) setActiveCategory(category);
    window.location.hash = nextPage === 'home' ? '' : `#${nextPage}`;
    setMobileMenuOpen(false);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function showToast(msg: string) {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2600);
  }

  function addToBasket(product: CatalogItem) {
    setBasket((prev) => {
      const existing = prev.find((i) => i.catalogId === product.id || i.name === product.name);
      if (existing) {
        return prev.map((i) =>
          i.catalogId === product.id || i.name === product.name ? { ...i, qty: i.qty + 1 } : i
        );
      }
      return [
        ...prev,
        {
          catalogId: product.id,
          sku: product.sku,
          name: product.name,
          qty: 1,
          unitPrice: product.price,
        },
      ];
    });
    showToast(`${product.name} added to basket`);
  }

  function updateQty(index: number, nextQty: number) {
    const safe = Math.max(1, Math.round(nextQty || 1));
    setBasket((prev) => prev.map((it, idx) => (idx === index ? { ...it, qty: safe } : it)));
  }

  function removeItem(index: number) {
    setBasket((prev) => prev.filter((_, idx) => idx !== index));
  }

  const basketCount = basket.reduce((sum, item) => sum + item.qty, 0);
  const basketSubtotal = basket.reduce((sum, item) => sum + item.qty * item.unitPrice, 0);
  const basketVat = Number((basketSubtotal * 0.2).toFixed(2));
  const basketGrandTotal = Number((basketSubtotal + basketVat).toFixed(2));

  const featuredProducts = useMemo(() => {
    const feat = catalog.filter((p) => p.featured);
    return (feat.length >= 3 ? feat : catalog).slice(0, 3);
  }, [catalog]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'All') return catalog;
    return catalog.filter((p) => p.category === activeCategory);
  }, [catalog, activeCategory]);

  const heroHeadlineWords = useMemo(
    () => (settings.heroHeadline || 'Shelving that sells.').split(' '),
    [settings.heroHeadline]
  );

  function handleFloorplanUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setFloorplanImageUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleContactSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError('');
    setContactSuccess(false);
    if (!customerName.trim() || (!customerEmail.trim() && !customerPhone.trim())) {
      setFormError('Please enter your name and email or UK phone.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'quote_request',
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim() || 'Not provided',
          siteAddress: siteAddress.trim(),
          floorplanNotes: messageText.trim(),
          floorplanImageUrl,
          items: [],
          estimatedTotal: 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send.');
      setContactSuccess(true);
      setCustomerName('');
      setCustomerEmail('');
      setCustomerPhone('');
      setSiteAddress('');
      setMessageText('');
      setFloorplanImageUrl('');
      showToast("Thanks! We'll be in touch within 24 hours.");
      await onInquirySubmitted();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not send. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  function validateCartCheckout(): boolean {
    setFormError('');
    if (basket.length === 0) {
      setFormError('Your basket is empty.');
      return false;
    }
    if (!customerName.trim() || !customerPhone.trim()) {
      setFormError('Please enter your name and UK phone number before paying with PayPal.');
      return false;
    }
    return true;
  }

  async function handlePayPalApproved(paypalOrderId: string) {
    setSubmitting(true);
    setFormError('');
    try {
      const res = await fetch('/api/public/paypal/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paypalOrderId,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim(),
          siteAddress: siteAddress.trim(),
          floorplanNotes: messageText.trim(),
          items: basket,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'PayPal checkout failed');
      setPaypalReceipt({
        invoiceNumber: data.invoice.invoiceNumber,
        paypalTx: data.paypalOrderId,
        total: data.invoice.grandTotal,
      });
      setBasket([]);
      showToast(`Payment confirmed (${data.invoice.invoiceNumber})`);
      await onInquirySubmitted();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'PayPal checkout error');
    } finally {
      setSubmitting(false);
    }
  }

  const navLinks: Array<{ id: CustomerPage; label: string }> = [
    { id: 'home', label: 'Home' },
    { id: 'shop', label: 'Shop' },
    { id: 'about', label: 'About' },
    { id: 'contact', label: 'Contact' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F5FBFB] text-[#112226] overflow-x-hidden">
      {/* Toast feedback */}
      {toastMsg && (
        <div className="fixed top-20 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#0F2429] px-5 py-2.5 text-sm font-semibold text-[#ECF9F8] shadow-xl border border-white/20 animate-pop">
          {toastMsg}
        </div>
      )}

      {/* Floating Glass Navbar matching kaal-shelf-studio.lovable.app + Admin Link */}
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3">
        <div
          className={`mx-auto flex max-w-6xl items-center justify-between rounded-full px-4 py-2.5 text-[#ECF9F8] transition-all duration-500 ${
            scrolled || page === 'cart' ? 'glass bg-[#0F2429]/80' : 'glass bg-[#0F2429]/45'
          }`}
        >
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex min-w-0 items-center gap-3 text-left cursor-pointer"
          >
            <BrandLogo name={settings.brandName} logoUrl={settings.logoDataUrl} size={42} />
            <span className="truncate font-display text-xl font-bold whitespace-nowrap">
              {settings.brandName}
            </span>
          </button>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navLinks.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id, item.id === 'shop' ? 'All' : undefined)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-gold text-[#2E2009] font-semibold'
                      : 'hover:bg-white/15 text-[#ECF9F8]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onSwitchToAdmin}
              className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-[#ECF9F8]/90 hover:bg-white/15 transition whitespace-nowrap cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5 text-[#E5A93B]" />
              <span>Admin</span>
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigateTo('cart')}
              aria-label="Basket"
              className="relative grid h-10 w-10 place-items-center rounded-full bg-white/15 transition hover:scale-110 hover:bg-white/25 cursor-pointer"
            >
              <ShoppingBag className="h-5 w-5" />
              {basketCount > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1 text-xs font-bold text-[#2E2009] animate-pop tabular-nums">
                  {basketCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Menu"
              aria-expanded={mobileMenuOpen}
              className="grid h-10 w-10 place-items-center rounded-full bg-white/15 md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile 3-line Hamburger Dropdown */}
        <div
          className={`mx-auto mt-2 max-w-6xl overflow-hidden rounded-3xl transition-all duration-300 md:hidden ${
            mobileMenuOpen ? 'max-h-[420px] opacity-100' : 'max-h-0 opacity-0 pointer-events-none'
          }`}
        >
          <nav className="glass flex flex-col gap-1 rounded-3xl bg-[#0F2429]/90 p-3 text-[#ECF9F8]">
            {navLinks.map((item) => {
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id, item.id === 'shop' ? 'All' : undefined)}
                  className={`rounded-2xl px-4 py-3 text-left font-medium transition ${
                    active ? 'bg-gold text-[#2E2009] font-semibold' : 'hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onSwitchToAdmin();
              }}
              className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-left font-medium text-[#E5A93B] hover:bg-white/10"
            >
              <Lock className="h-4 w-4" />
              <span>Admin Console Login</span>
            </button>
          </nav>
        </div>
      </header>

      {/* ==================== PAGE 1: HOME ==================== */}
      {page === 'home' && (
        <main className="flex-1">
          {/* Parallax Hero */}
          <section className="relative flex min-h-screen items-center overflow-hidden bg-deep text-deep-foreground">
            <img
              src="/assets/images/store-hero.jpg"
              alt="Modern UK shop fitted with shelving"
              referrerPolicy="no-referrer"
              style={{ transform: `translate3d(0, ${heroScrollY * 0.42}px, 0)` }}
              className="absolute inset-0 h-[125%] w-full object-cover opacity-60 will-change-transform"
            />
            <div className="absolute inset-0 bg-gradient-to-br from-[#0F2429] via-[#0F2429]/70 to-[#0E7B73]/30" />

            <div
              className="pointer-events-none absolute inset-0"
              style={{ transform: `translate3d(0, ${-heroScrollY * 0.18}px, 0)` }}
            >
              <div className="absolute left-[8%] top-[20%] h-72 w-72 animate-blob bg-[#3BB5A8]/35 blur-3xl" />
              <div
                className="absolute bottom-[10%] right-[6%] h-96 w-96 animate-blob bg-[#E5A93B]/30 blur-3xl"
                style={{ animationDelay: '-5s' }}
              />
            </div>

            <div className="relative mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pb-20 pt-32 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <span className="glass inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm animate-pop">
                  <Star className="h-4 w-4 fill-[#E5A93B] text-[#E5A93B]" />
                  <span>{settings.heroEyebrow}</span>
                </span>

                <h1 className="mt-6 text-5xl font-bold leading-[1.05] sm:text-7xl">
                  {heroHeadlineWords.map((word, idx) => (
                    <span
                      key={`${word}-${idx}`}
                      className="inline-block overflow-hidden pr-4 align-bottom"
                    >
                      <span
                        className={`inline-block animate-word ${
                          idx === heroHeadlineWords.length - 1 ? 'text-gradient-gold' : ''
                        }`}
                        style={{ animationDelay: `${150 + idx * 120}ms` }}
                      >
                        {word}
                      </span>
                    </span>
                  ))}
                </h1>

                <p
                  className="mt-6 max-w-xl text-lg text-[#ECF9F8]/80 animate-pop"
                  style={{ animationDelay: '550ms' }}
                >
                  {settings.heroSubcaption}
                </p>

                <div
                  className="mt-8 flex flex-wrap gap-4 animate-pop"
                  style={{ animationDelay: '750ms' }}
                >
                  <button
                    type="button"
                    onClick={() => navigateTo('shop', 'All')}
                    className="group relative inline-flex items-center gap-2 overflow-hidden rounded-full bg-gold px-7 py-4 font-semibold text-[#2E2009] shadow-gold transition hover:scale-105 cursor-pointer"
                  >
                    <span className="shimmer absolute inset-0" />
                    <span className="relative">{settings.heroPrimaryCta || 'Shop shelving'}</span>
                    <ArrowRight className="relative h-5 w-5 transition group-hover:translate-x-1" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo('contact')}
                    className="glass rounded-full px-7 py-4 font-semibold transition hover:bg-white/25 cursor-pointer"
                  >
                    {settings.heroSecondaryCta || 'Free store plan'}
                  </button>
                </div>
              </div>

              {/* Floating Glass Proof Cards */}
              <div className="relative hidden h-[420px] lg:block">
                <div className="glass absolute left-0 top-6 w-60 rounded-3xl p-5 animate-float">
                  <p className="text-4xl font-bold text-[#E5A93B] font-display">12k+</p>
                  <p className="text-sm text-[#ECF9F8]/80">Shops fitted across the UK</p>
                </div>

                <div
                  className="glass absolute right-0 top-40 w-56 rounded-3xl p-5 animate-float"
                  style={{ animationDelay: '-2s' }}
                >
                  <p className="text-4xl font-bold text-[#E5A93B] font-display">48h</p>
                  <p className="text-sm text-[#ECF9F8]/80">Express nationwide delivery</p>
                </div>

                <div
                  className="glass absolute bottom-0 left-12 w-64 rounded-3xl p-5 animate-float"
                  style={{ animationDelay: '-4s' }}
                >
                  <p className="flex gap-1">
                    {[0, 1, 2, 3, 4].map((starIdx) => (
                      <Star key={starIdx} className="h-5 w-5 fill-[#E5A93B] text-[#E5A93B]" />
                    ))}
                  </p>
                  <p className="mt-2 text-sm text-[#ECF9F8]/80">
                    “Thoughtful shelving for independent retailers.” — Demo Retailer
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Gold Marquee Strip */}
          <div className="overflow-hidden bg-gold py-4 text-[#2E2009]">
            <div className="flex w-max animate-marquee gap-12 whitespace-nowrap font-display text-lg font-semibold">
              {[0, 1].flatMap((pass) =>
                [
                  'Gondola shelving',
                  'Wall bays',
                  'Warehouse racking',
                  'Pharmacy displays',
                  'Free UK delivery',
                  'Expert installation',
                ].map((label) => (
                  <span key={`${pass}-${label}`} className="flex items-center gap-12">
                    <span>{label}</span>
                    <span aria-hidden="true">✦</span>
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Shop by Category */}
          <section className="mx-auto max-w-6xl px-5 py-24">
            <Reveal v="blur">
              <h2 className="text-center text-4xl font-bold sm:text-5xl">
                Shop by <span className="text-[#0E7B73]">category</span>
              </h2>
            </Reveal>

            <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {CATEGORIES.map((category, idx) => (
                <Reveal key={category} v="zoom" delay={idx * 110}>
                  <button
                    type="button"
                    onClick={() => navigateTo('shop', category)}
                    className="group relative block w-full aspect-[3/4] overflow-hidden rounded-3xl shadow-glow text-left cursor-pointer"
                  >
                    <img
                      src={CATEGORY_IMAGES[category]}
                      alt={category}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition duration-700 group-hover:rotate-2 group-hover:scale-110"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0F2429]/90 to-transparent" />
                    <div className="glass absolute inset-x-4 bottom-4 flex items-center justify-between rounded-2xl p-4 text-[#ECF9F8]">
                      <span className="font-display text-xl font-semibold">{category}</span>
                      <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1 group-hover:text-[#E5A93B]" />
                    </div>
                  </button>
                </Reveal>
              ))}
            </div>
          </section>

          {/* Bestselling Shelving */}
          <section className="relative overflow-hidden bg-hero py-24 text-[#ECF9F8]">
            <div className="absolute -right-32 top-0 h-[500px] w-[500px] animate-spin-slow rounded-full border-[40px] border-white/5 pointer-events-none" />
            <div className="relative mx-auto max-w-6xl px-5">
              <Reveal v="left">
                <h2 className="text-4xl font-bold sm:text-5xl">
                  Bestselling <span className="text-gradient-gold">shelving</span>
                </h2>
              </Reveal>

              <div className="mt-12 grid gap-6 text-[#112226] sm:grid-cols-2 lg:grid-cols-3">
                {featuredProducts.map((product, idx) => (
                  <Reveal key={product.id} v="up" delay={idx * 140}>
                    <ProductCard
                      product={product}
                      currencySymbol={cur}
                      onAdd={addToBasket}
                    />
                  </Reveal>
                ))}
              </div>
            </div>
          </section>

          {/* Three UK Service Pillars */}
          <section className="mx-auto grid max-w-6xl gap-6 px-5 py-24 md:grid-cols-3">
            {[
              {
                icon: Truck,
                title: 'Fast UK delivery',
                desc: 'Next-day dispatch from our London warehouse to anywhere in mainland UK.',
              },
              {
                icon: Wrench,
                title: 'Expert installation',
                desc: 'Our fitters plan, install and level every bay — usually overnight so you never close.',
              },
              {
                icon: ShieldCheck,
                title: '10-year guarantee',
                desc: 'Heavy gauge British steel with a decade of cover on every unit.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <Reveal key={item.title} v="flip" delay={idx * 140}>
                  <div className="group h-full rounded-3xl border border-[#D6E8E6] bg-white p-8 transition duration-500 hover:-translate-y-2 hover:shadow-glow">
                    <div className="grid h-14 w-14 place-items-center rounded-2xl bg-teal text-white transition duration-500 group-hover:rotate-12 group-hover:scale-110">
                      <Icon className="h-7 w-7" />
                    </div>
                    <h3 className="mt-6 text-xl font-semibold">{item.title}</h3>
                    <p className="mt-2 text-[#4B676B]">{item.desc}</p>
                  </div>
                </Reveal>
              );
            })}
          </section>

          {/* Bottom Refit CTA Banner */}
          <section className="px-5 pb-24">
            <Reveal v="zoom">
              <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-gold p-10 text-center text-[#2E2009] shadow-gold sm:p-16">
                <div className="absolute -left-10 -top-10 h-48 w-48 animate-blob bg-white/30 blur-2xl pointer-events-none" />
                <h2 className="relative text-3xl font-bold sm:text-5xl">
                  Planning a shop refit?
                </h2>
                <p className="relative mx-auto mt-4 max-w-xl">
                  Send us your floor size and we’ll design a free 3D layout within 24 hours.
                </p>
                <button
                  type="button"
                  onClick={() => navigateTo('contact')}
                  className="relative mt-8 inline-flex items-center gap-2 rounded-full bg-deep px-8 py-4 font-semibold text-[#ECF9F8] transition hover:scale-105 cursor-pointer"
                >
                  <span>Get my free plan</span>
                  <ArrowRight className="h-5 w-5" />
                </button>
              </div>
            </Reveal>
          </section>
        </main>
      )}

      {/* ==================== PAGE 2: SHOP ==================== */}
      {page === 'shop' && (
        <main className="flex-1">
          <PageBanner
            eyebrow="Shop"
            title="Shelving for every shop"
            subtitle="Strong British steel, sharp prices, fast UK delivery."
            image="/assets/images/gondola.jpg"
          />

          <section className="mx-auto max-w-6xl px-5 py-16">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveCategory('All')}
                className={`rounded-full px-5 py-2 text-sm font-semibold transition cursor-pointer ${
                  activeCategory === 'All'
                    ? 'bg-teal text-white shadow-glow'
                    : 'bg-[#E8F4F3] text-[#112226] hover:bg-[#DDF2EF]'
                }`}
              >
                All
              </button>
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-5 py-2 text-sm font-semibold transition hover:scale-105 cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-teal text-white shadow-glow'
                      : 'bg-[#E8F4F3] text-[#112226] hover:bg-[#DDF2EF]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((product, idx) => (
                <Reveal key={product.id} v="flip" delay={(idx % 3) * 110}>
                  <ProductCard
                    product={product}
                    currencySymbol={cur}
                    onAdd={addToBasket}
                  />
                </Reveal>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* ==================== PAGE 3: ABOUT ==================== */}
      {page === 'about' && (
        <main className="flex-1">
          <PageBanner
            eyebrow="About us"
            title={settings.storyHeadline || 'Built for British retailers'}
            subtitle={settings.heroEyebrow}
            image="/assets/images/warehouse.jpg"
          />

          <section className="mx-auto max-w-4xl px-5 py-20">
            <Reveal v="blur">
              <p className="text-xl leading-relaxed text-[#4B676B]">
                {settings.storyCaption}
              </p>
            </Reveal>

            <div className="mt-16 space-y-6">
              {[
                'Free store survey',
                '3D layout design',
                'Manufacture in the UK',
                'Overnight installation',
              ].map((step, idx) => (
                <Reveal key={step} v={idx % 2 ? 'right' : 'left'} delay={idx * 100}>
                  <div className="glass-light flex items-center gap-5 rounded-3xl p-6">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold font-display text-xl font-bold text-[#2E2009]">
                      {idx + 1}
                    </span>
                    <h3 className="text-xl font-semibold">{step}</h3>
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        </main>
      )}

      {/* ==================== PAGE 4: CONTACT ==================== */}
      {page === 'contact' && (
        <main className="flex-1">
          <PageBanner
            eyebrow="Contact"
            title="Let's plan your shop"
            subtitle="Free quotes and 3D layouts within 24 hours."
            image="/assets/images/specialist.jpg"
          />

          <section className="mx-auto max-w-2xl px-5 py-20">
            <Reveal v="zoom">
              <form
                onSubmit={handleContactSubmit}
                className="glass-light space-y-4 rounded-3xl p-8"
              >
                <input
                  name="name"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your name"
                  aria-label="Your name"
                  className="w-full rounded-2xl border border-[#D6E8E6] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[#0E7B73]"
                />
                <input
                  name="email"
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email"
                  aria-label="Email"
                  className="w-full rounded-2xl border border-[#D6E8E6] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[#0E7B73]"
                />
                <input
                  name="phone"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Phone"
                  aria-label="Phone"
                  className="w-full rounded-2xl border border-[#D6E8E6] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[#0E7B73]"
                />
                <input
                  name="siteAddress"
                  value={siteAddress}
                  onChange={(e) => setSiteAddress(e.target.value)}
                  placeholder="UK Shop Postcode / Address (optional)"
                  aria-label="Address"
                  className="w-full rounded-2xl border border-[#D6E8E6] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[#0E7B73]"
                />
                <textarea
                  name="message"
                  required
                  rows={5}
                  maxLength={3000}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder="Tell us about your shop"
                  aria-label="Message"
                  className="w-full rounded-2xl border border-[#D6E8E6] bg-white/80 px-4 py-3 outline-none focus:ring-2 focus:ring-[#0E7B73]"
                />

                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-2xl border border-[#D6E8E6] bg-white/75 px-4 text-xs font-semibold text-[#112226] hover:bg-white">
                    <Upload className="h-4 w-4 text-[#0E7B73]" />
                    <span>{floorplanImageUrl ? 'Floorplan Attached ✓' : 'Attach Floorplan (optional)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleFloorplanUpload}
                      className="sr-only"
                    />
                  </label>
                </div>

                {formError && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    {formError}
                  </div>
                )}

                {contactSuccess && (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
                    Thanks! We’ll be in touch within 24 hours.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-teal py-4 font-semibold text-white shadow-glow transition hover:scale-[1.02] cursor-pointer"
                >
                  {submitting ? 'Sending…' : 'Send enquiry'}
                </button>
              </form>
            </Reveal>
          </section>
        </main>
      )}

      {/* ==================== PAGE 5: BASKET & PAYPAL ==================== */}
      {page === 'cart' && (
        <main className="flex-1 mx-auto w-full max-w-4xl px-5 pb-20 pt-32">
          <h1 className="text-4xl font-bold font-display">Your basket</h1>

          {paypalReceipt && (
            <div className="mt-6 rounded-3xl border border-emerald-200 bg-emerald-50 p-6 space-y-2 text-sm text-emerald-950">
              <div className="font-display text-lg font-bold">
                PayPal Payment Confirmed — {paypalReceipt.invoiceNumber}
              </div>
              <p>
                PayPal Reference: <strong className="font-mono">{paypalReceipt.paypalTx}</strong> · Paid:{' '}
                <strong className="font-mono">{formatCurrency(paypalReceipt.total, cur)}</strong>
              </p>
              <p className="text-xs text-emerald-800">
                Your order and invoice are now saved in Admin Console and an email alert has been sent.
              </p>
            </div>
          )}

          {basket.length === 0 ? (
            <p className="mt-6 text-[#4B676B]">
              Basket is empty.{' '}
              <button
                type="button"
                onClick={() => navigateTo('shop', 'All')}
                className="text-[#0E7B73] font-semibold underline cursor-pointer"
              >
                Shop now
              </button>
            </p>
          ) : (
            <div className="mt-8 space-y-6">
              <div className="space-y-4">
                {basket.map((item, idx) => {
                  const catalogMatch = catalog.find(
                    (c) => c.id === item.catalogId || c.name === item.name
                  );
                  const thumb = catalogMatch
                    ? getProductImage(catalogMatch)
                    : '/assets/images/gondola.jpg';
                  return (
                    <div
                      key={`${item.name}-${idx}`}
                      className="glass-light grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-4 rounded-2xl p-4"
                    >
                      <img
                        src={thumb}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-16 w-16 rounded-xl object-cover"
                      />
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{item.name}</p>
                        <p className="text-sm text-[#4B676B] tabular-nums">
                          {formatCurrency(item.unitPrice, cur)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min={1}
                          value={item.qty}
                          onChange={(e) => updateQty(idx, Number(e.target.value))}
                          aria-label="Quantity"
                          className="w-16 rounded-lg border border-[#D6E8E6] bg-white px-2 py-1 font-mono tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          aria-label="Remove"
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="glass-light rounded-3xl p-6 space-y-4">
                <div className="space-y-1 text-right">
                  <p className="text-sm text-[#4B676B] tabular-nums">
                    Subtotal: {formatCurrency(basketSubtotal, cur)} · 20% UK VAT:{' '}
                    {formatCurrency(basketVat, cur)}
                  </p>
                  <p className="font-display text-2xl font-bold text-[#112226] tabular-nums">
                    Total: {formatCurrency(basketGrandTotal, cur)}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2 border-t border-[#D6E8E6] pt-4">
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name *"
                    className="min-h-[44px] rounded-2xl border border-[#D6E8E6] bg-white/85 px-4 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="UK Phone (+44...) *"
                    className="min-h-[44px] rounded-2xl border border-[#D6E8E6] bg-white/85 px-4 text-sm"
                  />
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="Email for receipt"
                    className="min-h-[44px] rounded-2xl border border-[#D6E8E6] bg-white/85 px-4 text-sm"
                  />
                  <input
                    type="text"
                    value={siteAddress}
                    onChange={(e) => setSiteAddress(e.target.value)}
                    placeholder="UK Delivery Address & Postcode"
                    className="min-h-[44px] rounded-2xl border border-[#D6E8E6] bg-white/85 px-4 text-sm"
                  />
                </div>

                {formError && (
                  <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
                    {formError}
                  </div>
                )}

                <PayPalCheckoutButton
                  settings={settings}
                  amountGbp={basketGrandTotal}
                  disabled={submitting}
                  onBeforeCheckout={validateCartCheckout}
                  onPaymentApproved={handlePayPalApproved}
                />
              </div>
            </div>
          )}
        </main>
      )}

      {/* ==================== FOOTER matching kaal-shelf-studio ==================== */}
      <footer className="relative overflow-hidden bg-deep text-deep-foreground">
        <div className="absolute -left-24 -top-24 h-80 w-80 animate-blob bg-[#0E7B73]/35 blur-3xl pointer-events-none" />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-3">
          <div>
            <div className="flex items-center gap-3">
              <BrandLogo name={settings.brandName} logoUrl={settings.logoDataUrl} size={44} />
              <span className="font-display text-2xl font-bold">{settings.brandName}</span>
            </div>
            <p className="mt-4 text-[#ECF9F8]/70">{settings.footerText}</p>
          </div>

          <div>
            <h4 className="font-semibold text-[#E5A93B]">Explore</h4>
            <ul className="mt-4 space-y-2 text-[#ECF9F8]/80">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('shop', 'All')}
                  className="hover:text-[#E5A93B] cursor-pointer"
                >
                  Shop shelving
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('about')}
                  className="hover:text-[#E5A93B] cursor-pointer"
                >
                  About us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('contact')}
                  className="hover:text-[#E5A93B] cursor-pointer"
                >
                  Get a quote
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo('cart')}
                  className="hover:text-[#E5A93B] cursor-pointer"
                >
                  Basket
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onSwitchToAdmin}
                  className="inline-flex items-center gap-1.5 text-[#E5A93B] hover:underline cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Admin Console</span>
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-[#ECF9F8]/80">
            <h4 className="font-semibold text-[#E5A93B]">Contact</h4>
            <p className="flex gap-2">
              <Phone className="h-5 w-5 shrink-0 text-[#E5A93B]" />
              <span>{settings.contactPhone}</span>
            </p>
            <p className="flex gap-2">
              <Mail className="h-5 w-5 shrink-0 text-[#E5A93B]" />
              <span>{settings.contactEmail}</span>
            </p>
            <p className="flex gap-2">
              <MapPin className="h-5 w-5 shrink-0 text-[#E5A93B]" />
              <span>{settings.companyAddress}</span>
            </p>
          </div>
        </div>

        <div className="relative border-t border-white/10 py-5 text-center text-sm text-[#ECF9F8]/60">
          © {new Date().getFullYear()} {settings.brandName}. All prices in GBP inc. VAT.
        </div>
      </footer>
    </div>
  );
}
