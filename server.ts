import express, { type NextFunction, type Request, type Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { createSeedDatabase } from './src/lib/seedData.ts';
import { calculateProjectFinancials } from './src/lib/calculations.ts';
import type {
  AlertLog,
  AppDatabase,
  CatalogItem,
  CustomerInquiry,
  InquiryItem,
  Invoice,
  Quotation,
  StockItem,
  Vendor,
  Warehouse,
} from './src/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// Session signing key from env or ephemeral CSPRNG fallback
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

// Real-Time SSE subscribers
const sseClients = new Set<Response>();

function broadcastRealtimeEvent(event: string, payload: Record<string, unknown> = {}): void {
  const data = JSON.stringify({ event, ...payload, ts: Date.now() });
  for (const client of sseClients) {
    try {
      client.write(`data: ${data}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function isSafeImageOrUrl(val: unknown): boolean {
  if (typeof val !== 'string' || val === '') return true;
  if (val.startsWith('https://') || val.startsWith('http://')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif|svg\+xml);base64,/i.test(val)) return true;
  return false;
}

function sanitizeImageOrUrl(val: unknown): string {
  if (typeof val !== 'string') return '';
  return isSafeImageOrUrl(val.trim()) ? val.trim() : '';
}

function ensureDb(): AppDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as AppDatabase;
    const seed = createSeedDatabase();
    let mutated = false;
    if (
      parsed.settings.brandName === 'BritRack Shopfit' ||
      parsed.settings.heroHeadline === 'Precision retail shelving built for heavy daily trade'
    ) {
      parsed.settings = {
        ...seed.settings,
        logoDataUrl: parsed.settings.logoDataUrl || '',
        alertEmail:
          parsed.settings.alertEmail &&
          parsed.settings.alertEmail !== 'owner-alerts@britrack-shopfit.co.uk'
            ? parsed.settings.alertEmail
            : process.env.ADMIN_EMAIL || '',
        paypalClientId: parsed.settings.paypalClientId || '',
        paypalMerchantEmail:
          parsed.settings.paypalMerchantEmail || parsed.settings.alertEmail || '',
        paypalMode: parsed.settings.paypalMode || 'sandbox',
      };
      parsed.catalog = seed.catalog;
      mutated = true;
    }
    if (!parsed.settings.footerText) {
      parsed.settings.footerText = seed.settings.footerText;
      mutated = true;
    }
    if (mutated) {
      fs.writeFileSync(DB_FILE, JSON.stringify(parsed, null, 2), 'utf-8');
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function saveDb(db: AppDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signAdminToken(email: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const payload = Buffer.from(JSON.stringify({ email, exp, role: 'admin' })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): { email: string; role: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  if (!safeEqual(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      email: string;
      exp: number;
      role: string;
    };
    if (!decoded.exp || Date.now() > decoded.exp || decoded.role !== 'admin') {
      return null;
    }
    return { email: decoded.email, role: decoded.role };
  } catch {
    return null;
  }
}

async function dispatchEmailNotification(alert: AlertLog): Promise<void> {
  const webhook = process.env.SMTP_WEBHOOK_URL;
  if (webhook && (webhook.startsWith('https://') || webhook.startsWith('http://'))) {
    try {
      await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: alert.recipientEmail,
          subject: `[Kaaalshelf Alert] ${alert.title}`,
          text: alert.message,
          category: alert.category,
          createdAt: alert.createdAt,
        }),
      });
    } catch {
      // Non-blocking fallback: alert remains logged in Admin Console
    }
  }
}

function pushLowStockAlertIfNeeded(db: AppDatabase, item: StockItem): void {
  if (item.quantity <= item.minThreshold) {
    const wh = db.warehouses.find((w) => w.id === item.warehouseId);
    const vendor = db.vendors.find((v) => v.id === item.vendorId);
    const alert: AlertLog = {
      id: uid('alt'),
      category: 'low_stock',
      title: `Low Stock: ${item.name}`,
      message: `${wh?.name ?? 'Warehouse'} has ${item.quantity} ${item.unit} left (threshold: ${item.minThreshold}). Reorder from ${vendor?.name ?? 'assigned vendor'}.`,
      recipientEmail: db.settings.alertEmail || db.settings.contactEmail,
      emailSentStatus: 'dispatched',
      read: false,
      relatedId: item.id,
      createdAt: new Date().toISOString(),
    };
    db.alerts.unshift(alert);
    void dispatchEmailNotification(alert);
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const verified = token ? verifyAdminToken(token) : null;
  if (!verified) {
    res.status(401).json({ error: 'Admin authentication required' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Real-Time Server-Sent Events Stream
  app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();
    res.write(`data: ${JSON.stringify({ event: 'connected', ts: Date.now() })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
  });

  // Public Storefront Bootstrap (safe non-sensitive subset only)
  app.get('/api/public/bootstrap', (_req, res) => {
    const db = ensureDb();
    res.json({
      settings: db.settings,
      catalog: db.catalog,
    });
  });

  // Public Inquiry / Quote Request
  app.post('/api/public/inquiries', (req, res) => {
    const db = ensureDb();
    const inquiry: CustomerInquiry = {
      id: uid('inq'),
      type: req.body.type === 'order' ? 'order' : 'quote_request',
      customerName: String(req.body.customerName || '').trim(),
      companyName: String(req.body.companyName || '').trim(),
      customerPhone: String(req.body.customerPhone || '').trim(),
      customerEmail: String(req.body.customerEmail || '').trim(),
      siteAddress: String(req.body.siteAddress || '').trim(),
      items: Array.isArray(req.body.items) ? req.body.items : [],
      estimatedTotal: Math.max(0, Number(req.body.estimatedTotal || 0)),
      floorplanNotes: String(req.body.floorplanNotes || '').trim(),
      floorplanImageUrl: sanitizeImageOrUrl(req.body.floorplanImageUrl),
      paymentMethod: 'quote_only',
      paymentStatus: 'unpaid',
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    if (!inquiry.customerName || (!inquiry.customerPhone && !inquiry.customerEmail)) {
      res.status(400).json({ error: 'Your name and email or phone number are required.' });
      return;
    }
    db.inquiries.unshift(inquiry);

    const isOrder = inquiry.type === 'order';
    const alert: AlertLog = {
      id: uid('alt'),
      category: isOrder ? 'new_order' : 'new_quote',
      title: `${isOrder ? 'New Website Order' : 'New Layout Quote Request'}: ${inquiry.companyName || inquiry.customerName}`,
      message: `${inquiry.customerName} (${inquiry.customerPhone}) submitted a ${isOrder ? 'direct order' : 'custom fit-out request'} · Est. £${inquiry.estimatedTotal.toFixed(2)}.`,
      recipientEmail: db.settings.alertEmail || db.settings.contactEmail,
      emailSentStatus: 'dispatched',
      read: false,
      relatedId: inquiry.id,
      createdAt: new Date().toISOString(),
    };
    db.alerts.unshift(alert);
    saveDb(db);
    void dispatchEmailNotification(alert);
    broadcastRealtimeEvent('inquiry_received', { id: inquiry.id });
    res.status(201).json({ inquiry });
  });

  // Public PayPal Payment Capture -> Records Paid Order + Paid Invoice + Real-time Gmail Alert
  app.post('/api/public/paypal/capture', (req, res) => {
    const db = ensureDb();
    const customerName = String(req.body.customerName || '').trim();
    const customerPhone = String(req.body.customerPhone || '').trim();
    const customerEmail = String(req.body.customerEmail || '').trim();
    const companyName = String(req.body.companyName || '').trim();
    const siteAddress = String(req.body.siteAddress || '').trim();
    const floorplanNotes = String(req.body.floorplanNotes || '').trim();
    const items = Array.isArray(req.body.items) ? req.body.items : [];
    const paypalOrderId = String(req.body.paypalOrderId || `PP-${Date.now().toString(36).toUpperCase()}`);

    if (!customerName || !customerPhone || items.length === 0) {
      res.status(400).json({ error: 'Customer details and at least one basket item are required for PayPal checkout.' });
      return;
    }

    const rawItems = items as Array<{ catalogId?: string; sku?: string; name?: string; qty?: number; unitPrice?: number }>;
    const resolvedItems: InquiryItem[] = rawItems.map(
      (it) => {
        const qty = Math.max(1, Math.round(Number(it.qty || 1)));
        const catalogMatch = it.catalogId
          ? db.catalog.find((c) => c.id === it.catalogId)
          : it.sku
            ? db.catalog.find((c) => c.sku === it.sku)
            : undefined;
        const unitPrice = catalogMatch
          ? catalogMatch.price
          : Math.max(0.01, Number(it.unitPrice || 0));
        return {
          catalogId: catalogMatch?.id ?? it.catalogId,
          sku: String(catalogMatch?.sku ?? it.sku ?? 'CUSTOM'),
          name: String(catalogMatch?.name ?? it.name ?? 'Shelving Item'),
          qty,
          unitPrice,
        };
      }
    );

    const subtotal = resolvedItems.reduce(
      (sum: number, it: { qty: number; unitPrice: number }) => sum + it.qty * it.unitPrice,
      0
    );
    const vatAmount = Number((subtotal * 0.2).toFixed(2));
    const grandTotal = Number((subtotal + vatAmount).toFixed(2));
    const now = new Date().toISOString();

    const inquiry: CustomerInquiry = {
      id: uid('inq'),
      type: 'order',
      customerName,
      companyName,
      customerPhone,
      customerEmail,
      siteAddress,
      items: resolvedItems,
      estimatedTotal: grandTotal,
      floorplanNotes,
      floorplanImageUrl: sanitizeImageOrUrl(req.body.floorplanImageUrl),
      paymentMethod: 'paypal',
      paypalTransactionId: paypalOrderId,
      paymentStatus: 'paid',
      status: 'converted',
      createdAt: now,
    };

    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(101 + db.invoices.length + Math.floor(Math.random() * 90))}`;
    const invoice: Invoice = {
      id: uid('inv'),
      invoiceNumber,
      customerName,
      customerCompany: companyName,
      customerPhone,
      customerEmail,
      siteAddress,
      projectTitle: `${companyName || customerName} — PayPal Online Order`,
      designAttachmentUrl: inquiry.floorplanImageUrl,
      warehouseItems: [],
      externalItems: resolvedItems.map((it) => ({
        id: uid('pei'),
        itemName: it.name,
        supplierName: 'Kaaalshelf Online Store',
        unit: 'bay',
        qty: it.qty,
        buyCost: Number((it.unitPrice * 0.55).toFixed(2)),
        customerPrice: it.unitPrice,
      })),
      labourCharge: 0,
      discountType: 'fixed',
      discountValue: 0,
      vatRate: 20,
      subtotal,
      discountAmount: 0,
      vatAmount,
      grandTotal,
      warehouseCostTotal: 0,
      externalCostTotal: Number((subtotal * 0.55).toFixed(2)),
      paidAmount: grandTotal,
      paymentStatus: 'paid',
      paymentMethod: 'PayPal',
      paypalTransactionId: paypalOrderId,
      stockDeducted: false,
      issuedAt: now,
      paidAt: now,
    };

    db.inquiries.unshift(inquiry);
    db.invoices.unshift(invoice);

    const alert: AlertLog = {
      id: uid('alt'),
      category: 'paypal_payment',
      title: `PayPal Payment Received: ${formatGbp(grandTotal)} (${companyName || customerName})`,
      message: `PayPal Tx ${paypalOrderId} · Invoice ${invoiceNumber} marked PAID for ${customerName} (${customerPhone}).`,
      recipientEmail: db.settings.alertEmail || db.settings.contactEmail,
      emailSentStatus: 'dispatched',
      read: false,
      relatedId: invoice.id,
      createdAt: now,
    };
    db.alerts.unshift(alert);
    saveDb(db);
    void dispatchEmailNotification(alert);
    broadcastRealtimeEvent('paypal_paid', { invoiceId: invoice.id, total: grandTotal });
    res.status(201).json({ inquiry, invoice, paypalOrderId });
  });

  // ==================== ADMIN AUTHENTICATION ====================
  app.get('/api/admin/auth-status', (_req, res) => {
    const db = ensureDb();
    const envPassSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    const claimed = Boolean(db.adminAuth?.passwordHash);
    res.json({
      requiresSetup: !envPassSet && !claimed,
      envLocked: envPassSet && !claimed,
      adminEmailHint:
        db.adminAuth?.adminEmail || process.env.ADMIN_EMAIL || db.settings.alertEmail || '',
    });
  });

  // First-Run One-Time Admin Claim (locked immediately once claimed or when ADMIN_PASSCODE env is set)
  app.post('/api/admin/setup', (req, res) => {
    const db = ensureDb();
    const envPassSet = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length > 0);
    if (envPassSet || db.adminAuth?.passwordHash) {
      const alert: AlertLog = {
        id: uid('alt'),
        category: 'security_intrusion',
        title: 'Blocked Admin Setup Re-Claim Attempt',
        message: `An unauthorized attempt tried to re-run admin setup from IP ${req.ip || 'unknown'}.`,
        recipientEmail: db.settings.alertEmail || process.env.ADMIN_EMAIL || '',
        emailSentStatus: 'dispatched',
        read: false,
        createdAt: new Date().toISOString(),
      };
      db.alerts.unshift(alert);
      saveDb(db);
      void dispatchEmailNotification(alert);
      broadcastRealtimeEvent('security_alert', { title: alert.title });
      res.status(403).json({ error: 'Admin account is already claimed.' });
      return;
    }

    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!email || !email.includes('@') || password.length < 6) {
      res.status(400).json({ error: 'Valid Admin Gmail and a password of at least 6 characters are required.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);
    db.adminAuth = {
      adminEmail: email,
      passwordHash,
      passwordSalt: salt,
      claimedAt: new Date().toISOString(),
    };
    db.settings.alertEmail = email;
    saveDb(db);

    const token = signAdminToken(email);
    res.status(201).json({ token, adminEmail: email });
  });

  // Admin Login — alerts Admin's Gmail immediately if unauthorized user attempts login!
  app.post('/api/admin/login', (req, res) => {
    const db = ensureDb();
    const attemptedEmail = String(req.body.email || '').trim().toLowerCase();
    const attemptedPassword = String(req.body.password || '');
    const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const envPass = (process.env.ADMIN_PASSCODE || '').trim();

    let authenticated = false;
    let verifiedEmail = '';

    if (envPass && !(db.adminAuth?.passwordHash && db.adminAuth?.passwordSalt)) {
      const targetEmail = envEmail || (db.adminAuth?.adminEmail || db.settings.alertEmail).toLowerCase();
      if (attemptedEmail === targetEmail && safeEqual(attemptedPassword, envPass)) {
        authenticated = true;
        verifiedEmail = targetEmail;
      }
    } else if (db.adminAuth?.passwordHash && db.adminAuth?.passwordSalt) {
      const targetEmail = db.adminAuth.adminEmail.toLowerCase();
      const attemptedHash = hashPassword(attemptedPassword, db.adminAuth.passwordSalt);
      if (attemptedEmail === targetEmail && safeEqual(attemptedHash, db.adminAuth.passwordHash)) {
        authenticated = true;
        verifiedEmail = targetEmail;
      }
    }

    if (!authenticated) {
      const gmailTarget = process.env.ADMIN_EMAIL || db.adminAuth?.adminEmail || db.settings.alertEmail || '';
      const userAgent = String(req.headers['user-agent'] || 'Unknown browser').slice(0, 120);
      const alert: AlertLog = {
        id: uid('alt'),
        category: 'security_intrusion',
        title: `Unauthorized Admin Login Attempt (${attemptedEmail || 'no email'})`,
        message: `Blocked failed login attempt using email "${attemptedEmail || 'blank'}" from IP ${req.ip || 'unknown'} (${userAgent}). ${
          gmailTarget ? `Security alert sent to ${gmailTarget}.` : 'No admin alert email is configured.'
        }`,
        recipientEmail: gmailTarget,
        emailSentStatus: 'dispatched',
        read: false,
        createdAt: new Date().toISOString(),
      };
      db.alerts.unshift(alert);
      saveDb(db);
      void dispatchEmailNotification(alert);
      broadcastRealtimeEvent('security_alert', { title: alert.title });
      res.status(401).json({
        error: gmailTarget
          ? 'Invalid Admin credentials. A security alert was sent to the configured admin email.'
          : 'Invalid Admin credentials. No admin alert email is configured.',
      });
      return;
    }

    const token = signAdminToken(verifiedEmail);
    res.json({ token, adminEmail: verifiedEmail });
  });

  // ==================== PROTECTED ADMIN ROUTES ====================
  app.get('/api/admin/bootstrap', requireAdmin, (_req, res) => {
    const db = ensureDb();
    const { adminAuth: _hidden, ...safeDb } = db;
    res.json(safeDb);
  });

  app.post('/api/admin/change-password', requireAdmin, (req, res) => {
    const db = ensureDb();
    const email = String(req.body.email || db.adminAuth?.adminEmail || db.settings.alertEmail).trim().toLowerCase();
    const newPassword = String(req.body.newPassword || '');
    if (!email.includes('@') || newPassword.length < 6) {
      res.status(400).json({ error: 'Valid email and password (min 6 chars) required.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    db.adminAuth = {
      adminEmail: email,
      passwordHash: hashPassword(newPassword, salt),
      passwordSalt: salt,
      claimedAt: new Date().toISOString(),
    };
    db.settings.alertEmail = email;
    saveDb(db);
    res.json({ ok: true, adminEmail: email });
  });

  app.put('/api/admin/settings', requireAdmin, (req, res) => {
    const db = ensureDb();
    const body = req.body || {};
    db.settings = {
      ...db.settings,
      ...body,
      logoDataUrl:
        body.logoDataUrl !== undefined
          ? sanitizeImageOrUrl(body.logoDataUrl)
          : db.settings.logoDataUrl,
    };
    saveDb(db);
    broadcastRealtimeEvent('settings_updated');
    res.json(db.settings);
  });

  app.post('/api/admin/catalog', requireAdmin, (req, res) => {
    const db = ensureDb();
    const cat = req.body.category || 'Gondola';
    const fallbackImages: Record<string, string> = {
      Gondola: '/assets/images/gondola.jpg',
      Wall: '/assets/images/wall-shelving.jpg',
      Warehouse: '/assets/images/warehouse.jpg',
      Specialist: '/assets/images/specialist.jpg',
    };
    const item: CatalogItem = {
      id: uid('cat'),
      sku: String(req.body.sku || `KS-${Date.now().toString().slice(-4)}`),
      name: String(req.body.name || 'New Shelving System'),
      category: cat,
      shortSpec: String(req.body.shortSpec || ''),
      dimensions: String(req.body.dimensions || ''),
      loadCapacity: String(req.body.loadCapacity || ''),
      finish: String(req.body.finish || 'RAL 7016 Anthracite'),
      price: Math.max(0, Number(req.body.price || 0)),
      unitLabel: String(req.body.unitLabel || 'per bay'),
      availabilityLabel: String(req.body.availabilityLabel || 'In Stock'),
      featured: Boolean(req.body.featured ?? false),
      visualType: req.body.visualType || 'gondola',
      imageUrl: sanitizeImageOrUrl(req.body.imageUrl) || fallbackImages[cat] || '/assets/images/gondola.jpg',
    };
    db.catalog.unshift(item);
    saveDb(db);
    broadcastRealtimeEvent('catalog_updated');
    res.status(201).json(item);
  });

  app.delete('/api/admin/catalog/:id', requireAdmin, (req, res) => {
    const db = ensureDb();
    db.catalog = db.catalog.filter((c) => c.id !== req.params.id);
    saveDb(db);
    broadcastRealtimeEvent('catalog_updated');
    res.json({ ok: true });
  });

  app.post('/api/admin/warehouses', requireAdmin, (req, res) => {
    const db = ensureDb();
    const wh: Warehouse = {
      id: uid('wh'),
      name: String(req.body.name || 'New Warehouse'),
      location: String(req.body.location || ''),
      managerName: String(req.body.managerName || ''),
      phone: String(req.body.phone || ''),
      notes: String(req.body.notes || ''),
      createdAt: new Date().toISOString(),
    };
    db.warehouses.unshift(wh);
    saveDb(db);
    broadcastRealtimeEvent('stock_updated');
    res.status(201).json(wh);
  });

  app.post('/api/admin/vendors', requireAdmin, (req, res) => {
    const db = ensureDb();
    const ven: Vendor = {
      id: uid('ven'),
      name: String(req.body.name || 'New Vendor'),
      contactPerson: String(req.body.contactPerson || ''),
      phone: String(req.body.phone || ''),
      email: String(req.body.email || ''),
      supplyCategory: String(req.body.supplyCategory || ''),
    };
    db.vendors.unshift(ven);
    saveDb(db);
    broadcastRealtimeEvent('stock_updated');
    res.status(201).json(ven);
  });

  app.post('/api/admin/stock', requireAdmin, (req, res) => {
    const db = ensureDb();
    const qty = Math.max(0, Number(req.body.quantity || 0));
    const item: StockItem = {
      id: uid('stk'),
      sku: String(req.body.sku || `SKU-${Date.now().toString().slice(-4)}`),
      name: String(req.body.name || 'Unnamed Material'),
      category: String(req.body.category || 'Hardware'),
      warehouseId: String(req.body.warehouseId || db.warehouses[0]?.id || ''),
      vendorId: String(req.body.vendorId || db.vendors[0]?.id || ''),
      unit: String(req.body.unit || 'pcs'),
      costPrice: Math.max(0, Number(req.body.costPrice || 0)),
      sellPrice: Math.max(0, Number(req.body.sellPrice || 0)),
      quantity: qty,
      initialQty: qty,
      totalDeducted: 0,
      minThreshold: Math.max(0, Number(req.body.minThreshold || 10)),
      lastRestockedAt: new Date().toISOString(),
    };
    db.stockItems.unshift(item);
    pushLowStockAlertIfNeeded(db, item);
    saveDb(db);
    broadcastRealtimeEvent('stock_updated');
    res.status(201).json(item);
  });

  app.delete('/api/admin/stock/:id', requireAdmin, (req, res) => {
    const db = ensureDb();
    db.stockItems = db.stockItems.filter((s) => s.id !== req.params.id);
    saveDb(db);
    broadcastRealtimeEvent('stock_updated');
    res.json({ ok: true });
  });

  app.post('/api/admin/stock/:id/movement', requireAdmin, (req, res) => {
    const db = ensureDb();
    const item = db.stockItems.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Stock item not found' });
      return;
    }

    const type = req.body.type === 'restock' ? 'restock' : 'manual_out';
    const qty = Math.max(1, Number(req.body.qty || 1));
    const note = String(req.body.note || (type === 'restock' ? 'Warehouse restock' : 'Manual warehouse takeout'));
    const wh = db.warehouses.find((w) => w.id === item.warehouseId);

    if (type === 'restock') {
      item.quantity += qty;
      item.initialQty += qty;
      item.lastRestockedAt = new Date().toISOString();
    } else {
      const actualTaken = Math.min(item.quantity, qty);
      item.quantity = Math.max(0, item.quantity - qty);
      item.totalDeducted += actualTaken;
    }

    db.stockMovements.unshift({
      id: uid('mov'),
      stockItemId: item.id,
      stockItemName: item.name,
      warehouseId: item.warehouseId,
      warehouseName: wh?.name ?? 'Warehouse',
      type,
      quantityDelta: type === 'restock' ? qty : -qty,
      projectTitle: req.body.projectTitle ? String(req.body.projectTitle) : undefined,
      note,
      createdAt: new Date().toISOString(),
    });

    if (type === 'manual_out') {
      pushLowStockAlertIfNeeded(db, item);
    }

    saveDb(db);
    broadcastRealtimeEvent('stock_updated');
    res.json({ item, alerts: db.alerts });
  });

  app.post('/api/admin/quotations', requireAdmin, (req, res) => {
    const db = ensureDb();
    const now = new Date().toISOString();
    const quoteNumber = `QT-${new Date().getFullYear()}-${String(101 + db.quotations.length + Math.floor(Math.random() * 90))}`;
    const q: Quotation = {
      id: uid('qt'),
      quoteNumber,
      customerName: String(req.body.customerName || ''),
      customerCompany: String(req.body.customerCompany || ''),
      customerPhone: String(req.body.customerPhone || ''),
      customerEmail: String(req.body.customerEmail || ''),
      siteAddress: String(req.body.siteAddress || ''),
      projectTitle: String(req.body.projectTitle || 'Retail Shelving Fit-Out'),
      status: req.body.status || 'draft',
      designAttachmentUrl: sanitizeImageOrUrl(req.body.designAttachmentUrl),
      designNotes: String(req.body.designNotes || ''),
      warehouseItems: Array.isArray(req.body.warehouseItems) ? req.body.warehouseItems : [],
      externalItems: Array.isArray(req.body.externalItems) ? req.body.externalItems : [],
      labourCharge: Number(req.body.labourCharge || 0),
      discountType: req.body.discountType === 'percent' ? 'percent' : 'fixed',
      discountValue: Number(req.body.discountValue || 0),
      vatRate: Number(req.body.vatRate ?? 20),
      notes: String(req.body.notes || ''),
      createdAt: now,
      updatedAt: now,
    };
    db.quotations.unshift(q);
    saveDb(db);
    broadcastRealtimeEvent('quotations_updated');
    res.status(201).json(q);
  });

  app.put('/api/admin/quotations/:id', requireAdmin, (req, res) => {
    const db = ensureDb();
    const idx = db.quotations.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Quotation not found' });
      return;
    }
    const existing = db.quotations[idx];
    db.quotations[idx] = {
      ...existing,
      ...req.body,
      id: existing.id,
      quoteNumber: existing.quoteNumber,
      designAttachmentUrl:
        req.body.designAttachmentUrl !== undefined
          ? sanitizeImageOrUrl(req.body.designAttachmentUrl)
          : existing.designAttachmentUrl,
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    broadcastRealtimeEvent('quotations_updated');
    res.json(db.quotations[idx]);
  });

  app.delete('/api/admin/quotations/:id', requireAdmin, (req, res) => {
    const db = ensureDb();
    db.quotations = db.quotations.filter((q) => q.id !== req.params.id);
    saveDb(db);
    broadcastRealtimeEvent('quotations_updated');
    res.json({ ok: true });
  });

  app.post('/api/admin/quotations/:id/convert-to-invoice', requireAdmin, (req, res) => {
    const db = ensureDb();
    const q = db.quotations.find((item) => item.id === req.params.id);
    if (!q) {
      res.status(404).json({ error: 'Quotation not found' });
      return;
    }

    const calc = calculateProjectFinancials({
      warehouseItems: q.warehouseItems,
      externalItems: q.externalItems,
      labourCharge: q.labourCharge,
      discountType: q.discountType,
      discountValue: q.discountValue,
      vatRate: q.vatRate,
    });

    const invoiceNumber = `INV-${new Date().getFullYear()}-${String(101 + db.invoices.length + Math.floor(Math.random() * 90))}`;
    const invoice: Invoice = {
      id: uid('inv'),
      invoiceNumber,
      quotationId: q.id,
      quoteNumber: q.quoteNumber,
      customerName: q.customerName,
      customerCompany: q.customerCompany,
      customerPhone: q.customerPhone,
      customerEmail: q.customerEmail,
      siteAddress: q.siteAddress,
      projectTitle: q.projectTitle,
      designAttachmentUrl: q.designAttachmentUrl,
      warehouseItems: q.warehouseItems,
      externalItems: q.externalItems,
      labourCharge: q.labourCharge,
      discountType: q.discountType,
      discountValue: q.discountValue,
      vatRate: q.vatRate,
      subtotal: calc.subtotal,
      discountAmount: calc.discountAmount,
      vatAmount: calc.vatAmount,
      grandTotal: calc.grandTotal,
      warehouseCostTotal: calc.warehouseCostTotal,
      externalCostTotal: calc.externalCostTotal,
      paidAmount: Number(req.body.paidAmount || 0),
      paymentStatus:
        Number(req.body.paidAmount || 0) >= calc.grandTotal
          ? 'paid'
          : Number(req.body.paidAmount || 0) > 0
            ? 'partial'
            : 'unpaid',
      paymentMethod: String(req.body.paymentMethod || 'Bank Transfer'),
      stockDeducted: true,
      issuedAt: new Date().toISOString(),
      paidAt: Number(req.body.paidAmount || 0) >= calc.grandTotal ? new Date().toISOString() : undefined,
    };

    for (const wi of q.warehouseItems) {
      const stockItem = db.stockItems.find((s) => s.id === wi.stockItemId);
      if (stockItem) {
        const deduct = Math.min(stockItem.quantity, Number(wi.qty || 0));
        stockItem.quantity = Math.max(0, stockItem.quantity - Number(wi.qty || 0));
        stockItem.totalDeducted += deduct;
        const wh = db.warehouses.find((w) => w.id === stockItem.warehouseId);
        db.stockMovements.unshift({
          id: uid('mov'),
          stockItemId: stockItem.id,
          stockItemName: stockItem.name,
          warehouseId: stockItem.warehouseId,
          warehouseName: wh?.name ?? wi.warehouseName,
          type: 'invoice_deduct',
          quantityDelta: -Number(wi.qty || 0),
          projectId: invoice.id,
          projectTitle: invoice.projectTitle,
          note: `Deducted on Invoice ${invoice.invoiceNumber} (${q.quoteNumber})`,
          createdAt: new Date().toISOString(),
        });
        pushLowStockAlertIfNeeded(db, stockItem);
      }
    }

    q.status = 'invoiced';
    q.updatedAt = new Date().toISOString();
    db.invoices.unshift(invoice);
    saveDb(db);
    broadcastRealtimeEvent('stock_updated');
    res.status(201).json(invoice);
  });

  app.patch('/api/admin/invoices/:id/payment', requireAdmin, (req, res) => {
    const db = ensureDb();
    const inv = db.invoices.find((i) => i.id === req.params.id);
    if (!inv) {
      res.status(404).json({ error: 'Invoice not found' });
      return;
    }

    const paidAmount = Math.max(0, Number(req.body.paidAmount ?? inv.paidAmount));
    inv.paidAmount = paidAmount;
    if (req.body.paymentMethod) inv.paymentMethod = String(req.body.paymentMethod);

    if (req.body.paymentStatus === 'paid' || paidAmount >= inv.grandTotal) {
      inv.paymentStatus = 'paid';
      if (req.body.paymentStatus === 'paid' && paidAmount < inv.grandTotal) {
        inv.paidAmount = inv.grandTotal;
      }
      inv.paidAt = new Date().toISOString();
    } else if (paidAmount > 0) {
      inv.paymentStatus = 'partial';
    } else {
      inv.paymentStatus = 'unpaid';
      inv.paidAt = undefined;
    }

    saveDb(db);
    broadcastRealtimeEvent('invoices_updated');
    res.json(inv);
  });

  app.patch('/api/admin/inquiries/:id/convert', requireAdmin, (req, res) => {
    const db = ensureDb();
    const inq = db.inquiries.find((i) => i.id === req.params.id);
    if (!inq) {
      res.status(404).json({ error: 'Inquiry not found' });
      return;
    }

    const now = new Date().toISOString();
    const quoteNumber = `QT-${new Date().getFullYear()}-${String(101 + db.quotations.length + Math.floor(Math.random() * 90))}`;
    const q: Quotation = {
      id: uid('qt'),
      quoteNumber,
      customerName: inq.customerName,
      customerCompany: inq.companyName,
      customerPhone: inq.customerPhone,
      customerEmail: inq.customerEmail,
      siteAddress: inq.siteAddress,
      projectTitle: `${inq.companyName || inq.customerName} — Shelving Fit-Out`,
      status: 'draft',
      designAttachmentUrl: inq.floorplanImageUrl,
      designNotes:
        inq.floorplanNotes +
        (inq.items.length
          ? `\nRequested Catalog Items: ${inq.items.map((x) => `${x.qty}× ${x.name}`).join(', ')}`
          : ''),
      warehouseItems: [],
      externalItems: inq.items.map((it) => ({
        id: uid('qei'),
        itemName: it.name,
        supplierName: 'Kaaalshelf Catalog',
        unit: 'bay',
        qty: it.qty,
        buyCost: Number((it.unitPrice * 0.58).toFixed(2)),
        customerPrice: it.unitPrice,
      })),
      labourCharge: 0,
      discountType: 'fixed',
      discountValue: 0,
      vatRate: 20,
      notes: `Converted from website inquiry (${inq.id}). Adjust warehouse parts & pricing before sending.`,
      createdAt: now,
      updatedAt: now,
    };

    inq.status = 'converted';
    inq.convertedQuotationId = q.id;
    db.quotations.unshift(q);
    saveDb(db);
    broadcastRealtimeEvent('quotations_updated');
    res.status(201).json(q);
  });

  app.patch('/api/admin/alerts/mark-read', requireAdmin, (_req, res) => {
    const db = ensureDb();
    db.alerts = db.alerts.map((a) => ({ ...a, read: true }));
    saveDb(db);
    broadcastRealtimeEvent('alerts_updated');
    res.json(db.alerts);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Kaaalshelf server listening on http://0.0.0.0:${port}`);
  });
}

function formatGbp(n: number): string {
  return `£${Number(n || 0).toFixed(2)}`;
}

startServer();
