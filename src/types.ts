export type CatalogCategory =
  | 'Gondola'
  | 'Wall'
  | 'Warehouse'
  | 'Specialist';

export type VisualType =
  | 'gondola'
  | 'wall-bay'
  | 'slatwall'
  | 'pallet-rack'
  | 'shutter'
  | 'counter';

export interface SiteSettings {
  brandName: string;
  logoDataUrl: string;
  promoBanner: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroSubcaption: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  storyHeadline: string;
  storyCaption: string;
  footerText: string;
  contactEmail: string;
  alertEmail: string;
  contactPhone: string;
  companyAddress: string;
  currencySymbol: string;
  paypalClientId: string;
  paypalMerchantEmail: string;
  paypalMode: 'sandbox' | 'live';
}

export interface CatalogItem {
  id: string;
  sku: string;
  name: string;
  category: CatalogCategory;
  shortSpec: string;
  dimensions: string;
  loadCapacity: string;
  finish: string;
  price: number;
  unitLabel: string;
  availabilityLabel: string;
  featured: boolean;
  visualType: VisualType;
  imageUrl?: string;
}

export interface Warehouse {
  id: string;
  name: string;
  location: string;
  managerName: string;
  phone: string;
  notes: string;
  createdAt: string;
}

export interface Vendor {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  supplyCategory: string;
}

export interface StockItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  warehouseId: string;
  vendorId: string;
  unit: string;
  costPrice: number;
  sellPrice: number;
  quantity: number;
  initialQty: number;
  totalDeducted: number;
  minThreshold: number;
  lastRestockedAt: string;
}

export interface StockMovement {
  id: string;
  stockItemId: string;
  stockItemName: string;
  warehouseId: string;
  warehouseName: string;
  type: 'restock' | 'manual_out' | 'invoice_deduct';
  quantityDelta: number;
  projectId?: string;
  projectTitle?: string;
  note: string;
  createdAt: string;
}

export interface QuotationWarehouseItem {
  id: string;
  stockItemId: string;
  warehouseId: string;
  itemName: string;
  warehouseName: string;
  unit: string;
  qty: number;
  baseCostPrice: number;
  standardSellPrice: number;
  quotedUnitPrice: number;
}

export interface QuotationExternalItem {
  id: string;
  itemName: string;
  supplierName: string;
  unit: string;
  qty: number;
  buyCost: number;
  customerPrice: number;
}

export type QuotationStatus = 'draft' | 'sent' | 'approved' | 'invoiced' | 'rejected';

export interface Quotation {
  id: string;
  quoteNumber: string;
  customerName: string;
  customerCompany: string;
  customerPhone: string;
  customerEmail: string;
  siteAddress: string;
  projectTitle: string;
  status: QuotationStatus;
  designAttachmentUrl: string;
  designNotes: string;
  warehouseItems: QuotationWarehouseItem[];
  externalItems: QuotationExternalItem[];
  labourCharge: number;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  vatRate: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export type InvoicePaymentStatus = 'unpaid' | 'partial' | 'paid';

export interface Invoice {
  id: string;
  invoiceNumber: string;
  quotationId?: string;
  quoteNumber?: string;
  customerName: string;
  customerCompany: string;
  customerPhone: string;
  customerEmail: string;
  siteAddress: string;
  projectTitle: string;
  designAttachmentUrl: string;
  warehouseItems: QuotationWarehouseItem[];
  externalItems: QuotationExternalItem[];
  labourCharge: number;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  vatRate: number;
  subtotal: number;
  discountAmount: number;
  vatAmount: number;
  grandTotal: number;
  warehouseCostTotal: number;
  externalCostTotal: number;
  paidAmount: number;
  paymentStatus: InvoicePaymentStatus;
  paymentMethod: string;
  paypalTransactionId?: string;
  stockDeducted: boolean;
  issuedAt: string;
  paidAt?: string;
}

export interface InquiryItem {
  catalogId?: string;
  sku?: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export interface CustomerInquiry {
  id: string;
  type: 'order' | 'quote_request';
  customerName: string;
  companyName: string;
  customerPhone: string;
  customerEmail: string;
  siteAddress: string;
  items: InquiryItem[];
  estimatedTotal: number;
  floorplanNotes: string;
  floorplanImageUrl: string;
  paymentMethod?: 'quote_only' | 'paypal';
  paypalTransactionId?: string;
  paymentStatus?: 'unpaid' | 'paid';
  status: 'new' | 'reviewed' | 'converted';
  convertedQuotationId?: string;
  createdAt: string;
}

export interface AlertLog {
  id: string;
  category: 'low_stock' | 'new_order' | 'new_quote' | 'security_intrusion' | 'paypal_payment';
  title: string;
  message: string;
  recipientEmail: string;
  emailSentStatus: 'dispatched' | 'logged';
  read: boolean;
  relatedId?: string;
  createdAt: string;
}

export interface AdminAuthConfig {
  adminEmail: string;
  passwordHash: string;
  passwordSalt: string;
  claimedAt?: string;
}

export interface AppDatabase {
  settings: SiteSettings;
  catalog: CatalogItem[];
  warehouses: Warehouse[];
  vendors: Vendor[];
  stockItems: StockItem[];
  stockMovements: StockMovement[];
  quotations: Quotation[];
  invoices: Invoice[];
  inquiries: CustomerInquiry[];
  alerts: AlertLog[];
  adminAuth?: AdminAuthConfig;
}

export interface PublicBootstrap {
  settings: SiteSettings;
  catalog: CatalogItem[];
}
