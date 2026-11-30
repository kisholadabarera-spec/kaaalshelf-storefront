import type {
  QuotationWarehouseItem,
  QuotationExternalItem,
} from '../types.ts';

export interface FinancialBreakdown {
  warehouseSellTotal: number;
  warehouseCostTotal: number;
  externalSellTotal: number;
  externalCostTotal: number;
  labourCharge: number;
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  vatAmount: number;
  grandTotal: number;
  estimatedProfit: number;
}

export function calculateProjectFinancials(params: {
  warehouseItems: QuotationWarehouseItem[];
  externalItems: QuotationExternalItem[];
  labourCharge: number;
  discountType: 'fixed' | 'percent';
  discountValue: number;
  vatRate: number;
}): FinancialBreakdown {
  const warehouseSellTotal = params.warehouseItems.reduce(
    (sum, item) => sum + Number(item.qty || 0) * Number(item.quotedUnitPrice || 0),
    0
  );
  const warehouseCostTotal = params.warehouseItems.reduce(
    (sum, item) => sum + Number(item.qty || 0) * Number(item.baseCostPrice || 0),
    0
  );
  const externalSellTotal = params.externalItems.reduce(
    (sum, item) => sum + Number(item.qty || 0) * Number(item.customerPrice || 0),
    0
  );
  const externalCostTotal = params.externalItems.reduce(
    (sum, item) => sum + Number(item.qty || 0) * Number(item.buyCost || 0),
    0
  );
  const labourCharge = Number(params.labourCharge || 0);
  const subtotal = warehouseSellTotal + externalSellTotal + labourCharge;

  const rawDiscount =
    params.discountType === 'percent'
      ? (subtotal * Number(params.discountValue || 0)) / 100
      : Number(params.discountValue || 0);
  const discountAmount = Math.min(subtotal, Math.max(0, rawDiscount));
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const vatAmount = (taxableAmount * Number(params.vatRate || 0)) / 100;
  const grandTotal = taxableAmount + vatAmount;
  const estimatedProfit = taxableAmount - (warehouseCostTotal + externalCostTotal);

  return {
    warehouseSellTotal,
    warehouseCostTotal,
    externalSellTotal,
    externalCostTotal,
    labourCharge,
    subtotal,
    discountAmount,
    taxableAmount,
    vatAmount,
    grandTotal,
    estimatedProfit,
  };
}

export function formatCurrency(amount: number, symbol = '£'): string {
  const num = Number(amount || 0);
  return `${symbol}${num.toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
