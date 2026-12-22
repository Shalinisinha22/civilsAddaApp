import RazorpayCheckout from 'react-native-razorpay';
import { api } from '@api/api';
import { RAZORPAY_KEY_ID } from '@config/env';

type BuyPackageInput = {
  id: string;
  name: string;
  price: number;
  kind?: 'package' | 'test' | 'study_material';
};

type BuyPackageOptions = {
  isAuthenticated: boolean;
  user: { id?: string; name?: string; email?: string; phone?: string } | null;
  navigation: { navigate: (screen: any) => void };
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void;
  couponCode?: string;
  finalAmountOverride?: number;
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
    couponCode,
    finalAmountOverride,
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
    const isTest = pkg.kind === 'test';
    const isStudyMaterial = pkg.kind === 'study_material';
    const packageIds = isTest || isStudyMaterial ? [] : [pkg.id];
    const testIds = isTest ? [pkg.id] : [];
    const studyMaterialIds = isStudyMaterial ? [pkg.id] : [];
    const subtotal = pkg.price || 0;
    const total =
      typeof finalAmountOverride === 'number'
        ? finalAmountOverride
        : getTotalWithGst(subtotal);
    const totalInPaise = Math.round(total * 100);
    const kindCode = isTest ? 'tst' : isStudyMaterial ? 'sm' : 'pkg';
    const receipt = `rcpt_${Date.now()}_${kindCode}_${pkg.id.slice(-6)}`;
    const unlockedLabel = isTest
      ? 'Test unlocked successfully!'
      : isStudyMaterial
      ? 'Study material unlocked successfully!'
      : 'Package unlocked successfully!';

    if (subtotal === 0 || totalInPaise === 0) {
      const response = await api.purchases.createPaymentOrder(packageIds, testIds, {
        ...(studyMaterialIds.length > 0 ? { studyMaterialIds } : {}),
        ...(couponCode ? { couponCode } : {}),
      });
      if (!response.success) {
        throw new Error(response.message || 'Failed to complete checkout');
      }
      addToast(unlockedLabel, 'success');
      onSuccess?.();
      return;
    }

    const response = await api.purchases.createPaymentOrder(packageIds, testIds, {
      ...(studyMaterialIds.length > 0 ? { studyMaterialIds } : {}),
      amount: totalInPaise,
      currency: 'INR',
      receipt,
      ...(couponCode ? { couponCode } : {}),
    });

    if (!response.success || !response.data) {
      throw new Error(response.message || 'Failed to create payment order');
    }

    // Handle 100% discount coupon where backend completes purchase directly without Razorpay order_id
    if (!response.data.order_id) {
      addToast(unlockedLabel, 'success');
      onSuccess?.();
      return;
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

    addToast(
      isTest ? 'Payment successful! Test unlocked.' : 'Payment successful! Package unlocked.',
      'success'
    );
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
