import RazorpayCheckout from 'react-native-razorpay';
import { api } from '@api/api';
import { RAZORPAY_KEY_ID } from '@config/env';

type BuyPackageInput = {
  id: string;
  name: string;
  price: number;
};

type BuyPackageOptions = {
  isAuthenticated: boolean;
  user: { id?: string; name?: string; email?: string; phone?: string } | null;
  navigation: { navigate: (screen: any) => void };
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  onStart?: () => void;
  onSuccess?: () => void;
  onFinally?: () => void;
};

export function getTotalWithGst(price: number): number {
  const subtotal = Number(price) || 0;
  const tax = Number((subtotal * 0.18).toFixed(2));
  return Number((subtotal + tax).toFixed(2));
}

export async function buyPackageNow(
  pkg: BuyPackageInput,
  {
    isAuthenticated,
    user,
    navigation,
    addToast,
    onStart,
    onSuccess,
    onFinally,
  }: BuyPackageOptions
): Promise<void> {
  if (!isAuthenticated || !user?.id) {
    addToast('Please login to purchase this package', 'error');
    navigation.navigate('Login');
    return;
  }

  onStart?.();
  try {
    const subtotal = pkg.price || 0;
    const tax = Number((subtotal * 0.18).toFixed(2));
    const total = Number((subtotal + tax).toFixed(2));
    const totalInPaise = Math.round(total * 100);
    const receipt = `rcpt_${Date.now()}_pkg_${pkg.id.slice(-6)}`;

    if (subtotal === 0) {
      const response = await api.purchases.createPaymentOrder([pkg.id], []);
      if (!response.success) {
        throw new Error(response.message || 'Failed to complete checkout');
      }
      addToast('Package unlocked successfully!', 'success');
      onSuccess?.();
      return;
    }

    const response = await api.purchases.createPaymentOrder([pkg.id], [], {
      amount: totalInPaise,
      currency: 'INR',
      receipt,
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Failed to create payment order');
    }

    const options = {
      description: `Purchase: ${pkg.name}`,
      currency: response.data.currency || 'INR',
      key: RAZORPAY_KEY_ID,
      amount: response.data.amount,
      name: 'Civils Adda',
      order_id: response.data.order_id,
      prefill: {
        email: user.email || '',
        contact: user.phone || '',
        name: user.name || '',
      },
      theme: { color: '#2563EB' },
    };

    const paymentData = await RazorpayCheckout.open(options);

    const verificationResponse = await api.purchases.verifyPayment({
      razorpay_order_id: paymentData.razorpay_order_id,
      razorpay_payment_id: paymentData.razorpay_payment_id,
      razorpay_signature: paymentData.razorpay_signature,
    });

    if (!verificationResponse.success) {
      throw new Error(verificationResponse.message || 'Payment verification failed');
    }

    addToast('Payment successful! Package unlocked.', 'success');
    onSuccess?.();
  } catch (error: any) {
    if (
      error?.code === 'PAYMENT_CANCELLED' ||
      error?.description === 'Payment Cancelled' ||
      error?.message?.includes('cancelled')
    ) {
      addToast('Payment was cancelled', 'error');
    } else {
      addToast(error?.message || 'Failed to complete payment', 'error');
    }
  } finally {
    onFinally?.();
  }
}
