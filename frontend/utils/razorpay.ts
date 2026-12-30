import { API_BASE_URL } from '../api/config.js';

declare global {
  interface Window {
    Razorpay: any;
  }
}

const loadRazorpayScript = (): Promise<boolean> => {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export interface RazorpayCheckoutOptions {
  amount: number;
  purpose: 'DRIVER_PACKAGE' | 'DRIVER_PACKAGE_REMAINING' | 'DRIVER_PLATFORM_CHARGE' | 'CUSTOMER_BOOKING';
  referenceId?: string;
  description: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  onSuccess: (result: { orderId: string; paymentId: string }) => Promise<void> | void;
  onDismiss?: () => void;
  onError?: (message: string) => void;
}

export const openRazorpayCheckout = async (opts: RazorpayCheckoutOptions): Promise<void> => {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    const msg = 'Unable to load Razorpay checkout. Please check your internet connection.';
    opts.onError ? opts.onError(msg) : alert(msg);
    return;
  }

  const token = localStorage.getItem('auth-token');
  const orderRes = await fetch(`${API_BASE_URL}/api/payments/razorpay/order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    credentials: 'include',
    body: JSON.stringify({
      amount: opts.amount,
      purpose: opts.purpose,
      referenceId: opts.referenceId || '',
    }),
  });

  const orderData = await orderRes.json();
  if (!orderRes.ok || !orderData?.success) {
    const msg = orderData?.error || 'Failed to initiate Razorpay payment';
    opts.onError ? opts.onError(msg) : alert(msg);
    return;
  }

  let finished = false;
  let pollTimer: number | null = null;

  const stopPolling = () => {
    if (pollTimer !== null) {
      window.clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const completeOnce = async (orderId: string, paymentId: string) => {
    if (finished) return;
    finished = true;
    stopPolling();
    await opts.onSuccess({ orderId, paymentId });
  };

  // Poll Razorpay order status every 5 seconds while checkout is open
  pollTimer = window.setInterval(async () => {
    if (finished) {
      stopPolling();
      return;
    }
    try {
      const statusRes = await fetch(
        `${API_BASE_URL}/api/payments/razorpay/order/${encodeURIComponent(orderData.orderId)}/status`,
        {
          headers: {
            ...(token && { Authorization: `Bearer ${token}` }),
          },
          credentials: 'include',
        }
      );
      if (!statusRes.ok) return;
      const statusData = await statusRes.json();
      if (statusData?.paid && statusData?.paymentId) {
        await completeOnce(orderData.orderId, statusData.paymentId);
      }
    } catch {
      // Ignore transient poll errors
    }
  }, 5000);

  const markOrderStatus = async (
    status: 'FAILED' | 'TIMED_OUT',
    errorDescription = '',
    paymentId: string | null = null
  ) => {
    try {
      await fetch(`${API_BASE_URL}/api/payments/razorpay/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
        credentials: 'include',
        body: JSON.stringify({
          orderId: orderData.orderId,
          status,
          errorDescription,
          paymentId,
        }),
      });
    } catch {
      // Ignore logging error
    }
  };

  const rzp = new window.Razorpay({
    key: orderData.keyId,
    amount: orderData.amountPaise,
    currency: orderData.currency || 'INR',
    name: 'SNP Drivers',
    description: opts.description,
    order_id: orderData.orderId,
    prefill: {
      name: opts.prefill?.name || '',
      email: opts.prefill?.email || '',
      contact: opts.prefill?.contact || '',
    },
    theme: {
      color: '#0B192C',
    },
    modal: {
      ondismiss: () => {
        stopPolling();
        if (!finished) {
          markOrderStatus('FAILED', 'Payment cancelled by user');
          opts.onDismiss?.();
        }
      },
    },
    handler: async (response: {
      razorpay_order_id: string;
      razorpay_payment_id: string;
      razorpay_signature: string;
    }) => {
      try {
        const verifyRes = await fetch(`${API_BASE_URL}/api/payments/razorpay/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
          },
          credentials: 'include',
          body: JSON.stringify({
            ...response,
            amount: opts.amount,
            purpose: opts.purpose,
          }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData?.success) {
          throw new Error(verifyData?.error || 'Payment verification failed');
        }
        await completeOnce(verifyData.orderId, verifyData.paymentId);
      } catch (err: any) {
        stopPolling();
        const msg = err?.message || 'Payment verification failed';
        await markOrderStatus('FAILED', msg);
        opts.onError ? opts.onError(msg) : alert(msg);
      }
    },
  });

  rzp.on('payment.failed', (resp: any) => {
    stopPolling();
    const msg = resp?.error?.description || 'Razorpay payment failed';
    markOrderStatus('FAILED', msg, resp?.error?.metadata?.payment_id || null);
    opts.onError ? opts.onError(msg) : alert(msg);
  });

  rzp.open();
};
