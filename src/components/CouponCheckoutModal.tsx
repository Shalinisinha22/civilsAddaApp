import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { api } from '@api/api';
import { useTheme } from '@contexts/ThemeContext';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { Icons } from '@components/Icons';
import { buyPackageNow, getTotalWithGst } from '@utils/purchase';
import { colors } from '@theme/colors';

export type CheckoutItem = {
  id: string;
  name: string;
  price: number;
  kind?: 'package' | 'test';
};

type ActiveCoupon = {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountAmount: number | null;
  minOrderAmount: number;
  validUntil: string;
  applicableTo: 'all' | 'packages' | 'tests';
  applicablePackageIds: Array<{ _id?: string; id?: string } | string>;
  applicableTestIds: Array<{ _id?: string; id?: string } | string>;
};

type AppliedCoupon = {
  code: string;
  discountAmount: number;
  originalSubtotal: number;
  discountedSubtotal: number;
  gstAmount: number;
  finalAmount: number;
};

type Props = {
  visible: boolean;
  item: CheckoutItem | null;
  navigation: { navigate: (screen: any) => void };
  onClose: () => void;
  onSuccess: () => void;
};

const extractId = (ref: { _id?: string; id?: string } | string): string => {
  if (typeof ref === 'string') return ref;
  return String(ref?._id || ref?.id || '');
};

const CouponCheckoutModal: React.FC<Props> = ({
  visible,
  item,
  navigation,
  onClose,
  onSuccess,
}) => {
  const { palette, isDark } = useTheme();
  const { isAuthenticated, user } = useAuth();
  const { addToast } = useToast();

  const [coupons, setCoupons] = useState<ActiveCoupon[]>([]);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [codeInput, setCodeInput] = useState('');
  const [validating, setValidating] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    if (!visible || !item) return;
    setCodeInput('');
    setCouponError(null);
    setApplied(null);
    setLoadingCoupons(true);
    api.coupons
      .getActive()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setCoupons(res.data);
        } else {
          setCoupons([]);
        }
      })
      .catch(() => setCoupons([]))
      .finally(() => setLoadingCoupons(false));
  }, [visible, item?.id]);

  const applicableCoupons = useMemo(() => {
    if (!item) return [];
    const kind = item.kind || 'package';
    return coupons.filter((c) => {
      if (c.applicableTo === 'all') return true;
      if (kind === 'package' && c.applicableTo === 'packages') {
        if (!c.applicablePackageIds || c.applicablePackageIds.length === 0) return true;
        return c.applicablePackageIds.some((ref) => extractId(ref) === item.id);
      }
      if (kind === 'test' && c.applicableTo === 'tests') {
        if (!c.applicableTestIds || c.applicableTestIds.length === 0) return true;
        return c.applicableTestIds.some((ref) => extractId(ref) === item.id);
      }
      return false;
    });
  }, [coupons, item]);

  const applyCode = async (rawCode: string) => {
    if (!item) return;
    const clean = rawCode.trim().toUpperCase();
    if (!clean) {
      setCouponError('Please enter a coupon code');
      return;
    }
    if (!isAuthenticated || !user?.id) {
      onClose();
      addToast('Please login to apply coupons', 'error');
      navigation.navigate('Login');
      return;
    }
    setValidating(true);
    setCouponError(null);
    try {
      const kind = item.kind || 'package';
      const res = await api.coupons.validate({
        code: clean,
        packageIds: kind === 'package' ? [item.id] : [],
        testIds: kind === 'test' ? [item.id] : [],
      });
      if (!res.success || !res.data) {
        throw new Error(res.message || 'Invalid coupon code');
      }
      setCodeInput(res.data.coupon.code);
      setApplied({
        code: res.data.coupon.code,
        discountAmount: res.data.discountAmount,
        originalSubtotal: res.data.originalSubtotal,
        discountedSubtotal: res.data.discountedSubtotal,
        gstAmount: res.data.gstAmount,
        finalAmount: res.data.finalAmount,
      });
      addToast(res.message || `Coupon ${res.data.coupon.code} applied!`, 'success');
    } catch (err: any) {
      setApplied(null);
      setCouponError(err?.message || 'Invalid or inapplicable coupon');
    } finally {
      setValidating(false);
    }
  };

  const handleProceedToPay = () => {
    if (!item || paying) return;
    const finalTotal = applied ? applied.finalAmount : getTotalWithGst(item.price);
    buyPackageNow(item, {
      isAuthenticated,
      user,
      navigation,
      addToast,
      couponCode: applied?.code,
      finalAmountOverride: finalTotal,
      onStart: () => setPaying(true),
      onSuccess: () => {
        onClose();
        onSuccess();
      },
      onFinally: () => setPaying(false),
    });
  };

  if (!item) return null;

  const subtotal = item.price || 0;
  const discount = applied ? applied.discountAmount : 0;
  const discountedSubtotal = applied ? applied.discountedSubtotal : subtotal;
  const gst = applied ? applied.gstAmount : Number((subtotal * 0.18).toFixed(2));
  const total = applied ? applied.finalAmount : getTotalWithGst(subtotal);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={[styles.sheetHeader, { borderBottomColor: palette.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.sheetTitle, { color: palette.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={[styles.sheetSubtitle, { color: palette.textSecondary }]}>
                Apply a coupon or proceed to payment
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} disabled={paying}>
              <Icons.Close size={22} color={palette.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent} keyboardShouldPersistTaps="handled">
            {/* Coupon Input */}
            <Text style={[styles.sectionLabel, { color: palette.text }]}>Have a coupon code?</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: palette.inputBg,
                    borderColor: couponError ? palette.danger : palette.border,
                    color: palette.text,
                  },
                ]}
                value={codeInput}
                onChangeText={(txt) => {
                  setCodeInput(txt.toUpperCase());
                  setCouponError(null);
                }}
                placeholder="Enter coupon code"
                placeholderTextColor={palette.textSecondary}
                autoCapitalize="characters"
                editable={!paying}
              />
              <TouchableOpacity
                style={[styles.applyBtn, { backgroundColor: palette.primary }, validating && { opacity: 0.6 }]}
                onPress={() => applyCode(codeInput)}
                disabled={validating || paying}
              >
                {validating ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.applyBtnText}>Apply</Text>
                )}
              </TouchableOpacity>
            </View>

            {couponError ? (
              <Text style={[styles.errorText, { color: palette.danger }]}>{couponError}</Text>
            ) : null}

            {applied ? (
              <View style={[styles.appliedBanner, { backgroundColor: isDark ? '#064E3B' : '#ECFDF5', borderColor: palette.success }]}>
                <View style={styles.appliedLeft}>
                  <Icons.Check size={18} color={palette.success} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.appliedCode, { color: palette.text }]}>
                      {applied.code} applied
                    </Text>
                    <Text style={[styles.appliedSavings, { color: palette.success }]}>
                      You save ₹{applied.discountAmount}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    setApplied(null);
                    setCodeInput('');
                  }}
                >
                  <Text style={[styles.removeText, { color: palette.danger }]}>Remove</Text>
                </TouchableOpacity>
              </View>
            ) : null}

            {/* Available Coupons */}
            <Text style={[styles.sectionLabel, { color: palette.text, marginTop: 14 }]}>
              Available Coupons
            </Text>
            {loadingCoupons ? (
              <View style={styles.couponLoading}>
                <ActivityIndicator size="small" color={palette.primary} />
                <Text style={[styles.couponLoadingText, { color: palette.textSecondary }]}>
                  Checking available coupons...
                </Text>
              </View>
            ) : applicableCoupons.length === 0 ? (
              <Text style={[styles.noCouponsText, { color: palette.textSecondary }]}>
                No coupons available for this item right now.
              </Text>
            ) : (
              <View style={styles.couponList}>
                {applicableCoupons.map((c) => {
                  const isSelected = applied?.code === c.code;
                  const discountLabel =
                    c.discountType === 'percentage'
                      ? `${c.discountValue}% OFF`
                      : `₹${c.discountValue} OFF`;
                  return (
                    <TouchableOpacity
                      key={c.id}
                      style={[
                        styles.couponCard,
                        {
                          backgroundColor: isSelected ? palette.primaryContainer : palette.background,
                          borderColor: isSelected ? palette.primary : palette.border,
                        },
                      ]}
                      onPress={() => applyCode(c.code)}
                      disabled={validating || paying}
                      activeOpacity={0.8}
                    >
                      <View style={styles.couponTop}>
                        <View style={styles.couponCodeRow}>
                          <Icons.Tag size={16} color={isSelected && isDark ? '#93C5FD' : palette.primary} />
                          <Text style={[styles.couponCodeText, { color: isSelected && isDark ? '#93C5FD' : palette.primary }]}>
                            {c.code}
                          </Text>
                        </View>
                        <View style={[styles.discountBadge, { backgroundColor: palette.primary }]}>
                          <Text style={styles.discountBadgeText}>{discountLabel}</Text>
                        </View>
                      </View>
                      {c.title ? (
                        <Text style={[styles.couponTitle, { color: palette.text }]}>{c.title}</Text>
                      ) : null}
                      {c.description ? (
                        <Text style={[styles.couponDesc, { color: palette.textSecondary }]}>
                          {c.description}
                        </Text>
                      ) : null}
                      {c.minOrderAmount > 0 ? (
                        <Text style={[styles.couponMeta, { color: palette.textSecondary }]}>
                          Min. order: ₹{c.minOrderAmount}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Price Summary */}
            <View style={[styles.summaryBox, { backgroundColor: palette.background, borderColor: palette.border }]}>
              <View style={styles.summaryRow}>
                <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>Price</Text>
                <Text style={[styles.summaryValue, { color: palette.text }]}>₹{subtotal}</Text>
              </View>
              {discount > 0 ? (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: palette.success }]}>Coupon Discount</Text>
                  <Text style={[styles.summaryValue, { color: palette.success }]}>-₹{discount}</Text>
                </View>
              ) : null}
              {discountedSubtotal > 0 ? (
                <View style={styles.summaryRow}>
                  <Text style={[styles.summaryLabel, { color: palette.textSecondary }]}>GST (18%)</Text>
                  <Text style={[styles.summaryValue, { color: palette.text }]}>₹{gst}</Text>
                </View>
              ) : null}
              <View style={[styles.summaryRow, styles.totalRow, { borderTopColor: palette.border }]}>
                <Text style={[styles.totalLabel, { color: palette.text }]}>Total Payable</Text>
                <Text style={[styles.totalValue, { color: palette.primary }]}>₹{total}</Text>
              </View>
            </View>
          </ScrollView>

          <View style={[styles.footer, { borderTopColor: palette.border }]}>
            <TouchableOpacity
              style={[styles.payBtn, { backgroundColor: palette.primary }, paying && { opacity: 0.6 }]}
              onPress={handleProceedToPay}
              disabled={paying}
            >
              {paying ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.payBtnText}>
                  {total === 0 ? 'Unlock Free Now' : `Proceed to Pay ₹${total}`}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderTopWidth: 1,
    maxHeight: '88%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  sheetTitle: { fontSize: 17, fontWeight: '700' },
  sheetSubtitle: { fontSize: 12, marginTop: 2 },
  closeBtn: { padding: 4 },
  body: { maxHeight: 460 },
  bodyContent: { padding: 18 },
  sectionLabel: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  inputRow: { flexDirection: 'row', gap: 8 },
  input: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontWeight: '600',
  },
  applyBtn: {
    borderRadius: 10,
    paddingHorizontal: 18,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 80,
  },
  applyBtnText: { color: colors.white, fontSize: 14, fontWeight: '700' },
  errorText: { fontSize: 12, marginTop: 6, fontWeight: '500' },
  appliedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
  },
  appliedLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  appliedCode: { fontSize: 13, fontWeight: '700' },
  appliedSavings: { fontSize: 12, fontWeight: '600' },
  removeText: { fontSize: 12, fontWeight: '700' },
  couponLoading: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10 },
  couponLoadingText: { fontSize: 13 },
  noCouponsText: { fontSize: 13, paddingVertical: 8 },
  couponList: { gap: 8 },
  couponCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  couponTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  couponCodeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  couponCodeText: { fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },
  discountBadge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  discountBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  couponTitle: { fontSize: 13, fontWeight: '600', marginTop: 2 },
  couponDesc: { fontSize: 12 },
  couponMeta: { fontSize: 11, marginTop: 2 },
  summaryBox: {
    marginTop: 16,
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryLabel: { fontSize: 13 },
  summaryValue: { fontSize: 13, fontWeight: '600' },
  totalRow: { borderTopWidth: 1, paddingTop: 8, marginTop: 2 },
  totalLabel: { fontSize: 15, fontWeight: '700' },
  totalValue: { fontSize: 18, fontWeight: '800' },
  footer: {
    padding: 16,
    borderTopWidth: 1,
  },
  payBtn: {
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  payBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});

export default CouponCheckoutModal;
