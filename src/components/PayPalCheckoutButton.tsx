import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CreditCard, ShieldCheck, X } from 'lucide-react';
import type { SiteSettings } from '../types.ts';
import { formatCurrency } from '../lib/calculations.ts';

interface PayPalCheckoutButtonProps {
  settings: SiteSettings;
  amountGbp: number;
  disabled: boolean;
  onBeforeCheckout: () => boolean;
  onPaymentApproved: (paypalOrderId: string) => Promise<void>;
}

declare global {
  interface Window {
    paypal?: {
      Buttons: (opts: {
        createOrder: (_data: unknown, actions: { order: { create: (cfg: unknown) => Promise<string> } }) => Promise<string>;
        onApprove: (_data: unknown, actions: { order: { capture: () => Promise<{ id: string }> } }) => Promise<void>;
        onError?: (err: unknown) => void;
      }) => { render: (el: HTMLElement) => Promise<void> };
    };
  }
}

export function PayPalCheckoutButton({
  settings,
  amountGbp,
  disabled,
  onBeforeCheckout,
  onPaymentApproved,
}: PayPalCheckoutButtonProps) {
  const sdkContainerRef = useRef<HTMLDivElement | null>(null);
  const [sdkLoaded, setSdkLoaded] = useState(false);
  const [sandboxModalOpen, setSandboxModalOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const cur = settings.currencySymbol || '£';

  useEffect(() => {
    const clientId = (settings.paypalClientId || '').trim();
    if (!clientId || disabled || amountGbp <= 0) {
      setSdkLoaded(false);
      return;
    }

    const scriptId = 'kaaalshelf-paypal-sdk';
    const existing = document.getElementById(scriptId) as HTMLScriptElement | null;
    if (existing) {
      existing.remove();
    }

    const script = document.createElement('script');
    script.id = scriptId;
    script.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=GBP`;
    script.async = true;
    script.onload = () => {
      setSdkLoaded(true);
      if (window.paypal && sdkContainerRef.current) {
        sdkContainerRef.current.innerHTML = '';
        void window.paypal
          .Buttons({
            createOrder: (_data, actions) => {
              return actions.order.create({
                purchase_units: [
                  {
                    description: `${settings.brandName} UK Shelving Order`,
                    amount: {
                      currency_code: 'GBP',
                      value: amountGbp.toFixed(2),
                    },
                  },
                ],
              });
            },
            onApprove: async (_data, actions) => {
              const details = await actions.order.capture();
              await onPaymentApproved(details.id);
            },
          })
          .render(sdkContainerRef.current);
      }
    };
    document.body.appendChild(script);
  }, [settings.paypalClientId, settings.brandName, amountGbp, disabled, onPaymentApproved]);

  async function handleSandboxConfirm() {
    setProcessing(true);
    try {
      const mockTx = `PP-UK-${Date.now().toString(36).toUpperCase()}`;
      await onPaymentApproved(mockTx);
      setSandboxModalOpen(false);
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-2.5">
      {settings.paypalClientId ? (
        <div>
          <div ref={sdkContainerRef} className={disabled ? 'pointer-events-none opacity-50' : ''} />
          {!sdkLoaded && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-center text-xs text-blue-900">
              Loading PayPal UK Checkout...
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            if (onBeforeCheckout()) {
              setSandboxModalOpen(true);
            }
          }}
          className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#0070BA] px-5 text-sm font-bold text-white shadow-md transition-all hover:bg-[#005EA6] active:scale-[0.98] disabled:opacity-45"
        >
          <CreditCard className="h-4 w-4 text-[#FFC439]" />
          <span>
            Pay {formatCurrency(amountGbp, cur)} with PayPal ({settings.paypalMode === 'live' ? 'UK' : 'Sandbox'})
          </span>
        </button>
      )}

      {/* PayPal Express Checkout Sheet when Client ID is not yet set */}
      <AnimatePresence>
        {sandboxModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              className="w-full max-w-md rounded-3xl border border-white/40 bg-white p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-extrabold text-[#003087]">
                    Pay<span className="text-[#0079C1]">Pal</span>
                  </span>
                  <span className="text-xs font-semibold text-slate-500">· UK Express Checkout</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSandboxModalOpen(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Merchant</span>
                  <span className="font-bold text-slate-900">{settings.brandName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">PayPal Account</span>
                  <span className="font-medium text-slate-700">
                    {settings.paypalMerchantEmail || settings.alertEmail}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-[#003087]">
                  <span>Total (inc. 20% UK VAT)</span>
                  <span className="font-mono tabular-nums">{formatCurrency(amountGbp, cur)}</span>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-[11px] text-blue-900">
                <ShieldCheck className="h-4 w-4 shrink-0 text-blue-700 mt-0.5" />
                <span>
                  Instant Sandbox Checkout active. Admin can connect a Live PayPal Client ID anytime inside Admin CMS → PayPal Settings.
                </span>
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={handleSandboxConfirm}
                className="min-h-[48px] w-full rounded-xl bg-[#FFC439] text-sm font-extrabold text-[#003087] hover:bg-[#f5b82e] transition-colors"
              >
                {processing ? 'Authorising PayPal...' : `Complete PayPal Payment · ${formatCurrency(amountGbp, cur)}`}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
