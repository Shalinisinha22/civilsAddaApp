import React, { useEffect, useState } from 'react';
import HTMLDescription from '../../components/HTMLDescription';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator, Image,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '@api/api';
import { colors } from '@theme/colors';
import type { AppNavigationParamList } from '@navigation/types';
import type { PackageCategorySummary, TestSummary } from '@types/models';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useTheme } from '@contexts/ThemeContext';
import { buyPackageNow, getTotalWithGst } from '@utils/purchase';
import { Icons, CategoryIcon } from '@components/Icons';
import CouponCheckoutModal, { CheckoutItem } from '@components/CouponCheckoutModal';
import { resolveImageUrl } from '@config/env';

type NavProp = NativeStackNavigationProp<AppNavigationParamList, 'PackageDetail'>;
type RoutePropType = RouteProp<AppNavigationParamList, 'PackageDetail'>;

const categoryColors: Record<string, string> = {
  history: '#e91e63',
  geography: '#4caf50',
  polity: '#3f51b5',
  economy: '#ff9800',
  science: '#9c27b0',
  'current-affairs': '#00bcd4',
  'previous-year-papers': '#795548',
  uncategorized: '#9e9e9e',
};

const PackageDetailScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const route = useRoute<RoutePropType>();
  const { isAuthenticated, user } = useAuth();
  const { addToast } = useToast();
  const { palette } = useTheme();

  const { packageId } = route.params;
  const [pkg, setPkg] = useState<PackageCategorySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());
  const [buying, setBuying] = useState(false);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);

  useEffect(() => {
    loadPackage();
  }, [packageId]);

  const loadPackage = async () => {
    try {
      setLoading(true);
      const res = await api.packages.getById(packageId);
      if (res.success && res.data) {
        const data = res.data as PackageCategorySummary;
        setPkg(data);
        // Auto-expand first category
        if (data.categories && data.categories.length > 0) {
          setExpandedCats(new Set([data.categories[0].id]));
        }
      }
    } catch (e: any) {
      addToast(e?.message || 'Failed to load package', 'error');
    } finally {
      setLoading(false);
    }
  };

  const toggleCategory = (catId: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const handleBuyPackage = () => {
    if (!pkg || buying) return;
    if (!isAuthenticated || !user?.id) {
      addToast('Please login to purchase this package', 'error');
      navigation.navigate('Login');
      return;
    }
    if ((pkg.price || 0) === 0) {
      buyPackageNow(
        { id: packageId, name: pkg.name, price: pkg.price || 0 },
        {
          isAuthenticated,
          user,
          navigation,
          addToast,
          onStart: () => setBuying(true),
          onSuccess: () => loadPackage(),
          onFinally: () => setBuying(false),
        }
      );
      return;
    }
    setCheckoutItem({ id: packageId, name: pkg.name, price: pkg.price || 0, kind: 'package' });
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
        <Text style={[styles.loadingLabel, { color: palette.textSecondary }]}>Loading package...</Text>
      </View>
    );
  }

  if (!pkg) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: palette.background }]}>
        <Text style={[styles.errorLabel, { color: palette.danger }]}>Package not found</Text>
        <TouchableOpacity style={[styles.retryButton, { backgroundColor: palette.card }]} onPress={loadPackage}>
          <Text style={[styles.retryButtonText, { color: palette.text }]}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={[styles.header, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => { if (navigation.canGoBack()) { navigation.goBack(); } else { navigation.navigate('Tests'); } }}>
          <Icons.ArrowBack size={22} color={palette.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: palette.text }]}>{pkg.name}</Text>
      </View>

      {pkg.image ? (
        <Image source={{ uri: resolveImageUrl(pkg.image) }} style={[styles.packageImage, { backgroundColor: palette.surface }]} />
      ) : null}

      <View style={[styles.packageInfo, { backgroundColor: palette.card }]}>
        <Text style={[styles.packageName, { color: palette.text }]}>{pkg.name}</Text>
        {pkg.description ? <HTMLDescription html={pkg.description} style={{ ...styles.packageDesc, color: palette.textSecondary }} /> : null}
        <View style={styles.packageMeta}>
          <Text style={[styles.packageMetaText, { color: palette.textSecondary }]}>
            {pkg.totalTests} test{pkg.totalTests !== 1 ? 's' : ''}
          </Text>
          <Text style={[styles.packageMetaDot, { color: palette.border }]}>•</Text>
          <Text style={[styles.packageMetaText, { color: palette.textSecondary }]}>
            {(pkg.categories || []).length} categor{(pkg.categories || []).length !== 1 ? 'ies' : 'y'}
          </Text>
        </View>
        <View style={styles.priceRow}>
          <Text style={[styles.priceValue, { color: palette.primary }]}>₹{pkg.price}</Text>
          {pkg.price > 0 ? (
            <Text style={[styles.priceLabel, { color: palette.textSecondary }]}>
              {' '}+ 18% GST (Total ₹{getTotalWithGst(pkg.price)})
            </Text>
          ) : null}
        </View>

        {pkg.price > 0 && !pkg.isPurchased ? (
          <TouchableOpacity
            style={[styles.addToCartBtn, { backgroundColor: palette.primary }, buying && { opacity: 0.6 }]}
            onPress={handleBuyPackage}
            disabled={buying}
          >
            <Text style={styles.addToCartBtnText}>
              {buying ? 'Processing...' : `Buy Now • ₹${getTotalWithGst(pkg.price)} (incl. GST)`}
            </Text>
          </TouchableOpacity>
        ) : pkg.isPurchased ? (
          <View style={styles.purchasedBadge}>
            <Icons.Check size={18} color={colors.white} />
            <Text style={styles.purchasedBadgeText}> Purchased</Text>
          </View>
        ) : null}
      </View>

      <View style={styles.categoriesSection}>
        {(pkg.categories || []).map((cat) => {
          const isExpanded = expandedCats.has(cat.id);
          const catColor = categoryColors[cat.id] || colors.gray500;
          return (
            <View key={cat.id} style={[styles.categoryCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <TouchableOpacity
                style={styles.categoryHeader}
                onPress={() => toggleCategory(cat.id)}
                activeOpacity={0.7}
              >
                <View style={[styles.catIconWrap, { backgroundColor: catColor + '18' }]}>
                  <CategoryIcon category={cat.id} size={20} color={catColor} />
                </View>
                <View style={styles.catInfo}>
                  <Text style={[styles.catName, { color: palette.text }]}>{cat.name}</Text>
                  <Text style={[styles.catCount, { color: palette.textSecondary }]}>{cat.tests.length} test{cat.tests.length !== 1 ? 's' : ''}</Text>
                </View>
                <Text style={[styles.expandIcon, { color: palette.textSecondary }]}>{isExpanded ? '▼' : '▶'}</Text>
              </TouchableOpacity>

              {isExpanded && (
                <View style={[styles.testList, { borderTopColor: palette.border }]}>
                  {cat.tests.map((test) => {
                    const nowMs = Date.now();
                    const isBeforeStart = Boolean(test.startDate && new Date(test.startDate).getTime() > nowMs);
                    const isAfterEnd = Boolean(test.endDate && new Date(test.endDate).getTime() < nowMs);
                    const isNotLive = isBeforeStart || isAfterEnd;
                    return (
                    <View key={test.id} style={[styles.testItem, { borderBottomColor: palette.border }]}>
                      <View style={styles.testInfo}>
                        <View style={styles.testTitleRow}>
                          <Text style={[styles.testTitle, { color: palette.text }]}>{test.title}</Text>
                        </View>
                        <Text style={[styles.testMeta, { color: palette.textSecondary }]}>
                          {test.durationMinutes ? `${test.durationMinutes} min` : ''}
                          {test.totalQuestions ? ` • ${test.totalQuestions} Q` : ''}
                          {isBeforeStart ? ' • Not live yet' : isAfterEnd ? ' • Test date passed' : ''}
                        </Text>
                      </View>
        {pkg.isPurchased || pkg.price === 0 || test.isPurchased || test.isDemo || test.price === 0 ? (
          <TouchableOpacity
            style={[
              styles.startBtn,
              isNotLive && { backgroundColor: palette.border, opacity: 0.7 },
            ]}
            disabled={isNotLive}
            onPress={() => navigation.navigate('TestDetail', { testId: test.id })}
          >
            <Text style={[styles.startBtnText, isNotLive && { color: palette.textSecondary }]}>Open</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.viewDetailsBtn, { borderColor: palette.border }]}
            onPress={() => navigation.navigate('TestDetail', { testId: test.id })}
          >
            <Text style={[styles.viewDetailsBtnText, { color: palette.textSecondary }]}>View</Text>
          </TouchableOpacity>
        )}
                    </View>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
      </View>

      <CouponCheckoutModal
        visible={Boolean(checkoutItem)}
        item={checkoutItem}
        navigation={navigation}
        onClose={() => setCheckoutItem(null)}
        onSuccess={() => loadPackage()}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.gray50 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.gray50, padding: 24, gap: 12 },
  loadingLabel: { marginTop: 8, color: colors.gray600, fontSize: 14 },
  errorLabel: { color: colors.danger, textAlign: 'center', marginBottom: 8, fontSize: 15 },
  retryButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.gray200, minHeight: 44, justifyContent: 'center' },
  retryButtonText: { color: colors.gray700, fontWeight: '600' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.gray200 },
  backBtn: { marginRight: 12, padding: 4, minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  backBtnText: { fontSize: 24, color: colors.gray700, fontWeight: '600' },
  headerTitle: { fontSize: 17, fontWeight: '700', color: colors.gray900, flex: 1 },
  packageInfo: { padding: 16, backgroundColor: colors.white, marginBottom: 10 },
  packageName: { fontSize: 20, fontWeight: '800', color: colors.gray900, marginBottom: 6 },
  packageDesc: { fontSize: 13, color: colors.gray600, lineHeight: 19, marginBottom: 10 },
  packageMeta: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  packageMetaText: { fontSize: 13, color: colors.gray500 },
  packageMetaDot: { fontSize: 13, color: colors.gray300, marginHorizontal: 6 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 14 },
  priceValue: { fontSize: 26, fontWeight: '800', color: colors.primary },
  priceLabel: { fontSize: 13, color: colors.gray500 },
  addToCartBtn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 14, alignItems: 'center', minHeight: 48, justifyContent: 'center' },
  addToCartBtnText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  packageImage: { width: '100%', height: 160, resizeMode: 'contain', backgroundColor: colors.white },
  purchasedBadge: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: colors.success, borderRadius: 12, paddingVertical: 14, minHeight: 48 },
  purchasedBadgeText: { color: colors.white, fontSize: 16, fontWeight: '700' },
  categoriesSection: { paddingHorizontal: 14, paddingBottom: 24, gap: 8 },
  categoryCard: { backgroundColor: colors.white, borderRadius: 12, overflow: 'hidden', borderWidth: 1, borderColor: colors.gray200 },
  categoryHeader: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  catIconWrap: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  catInfo: { flex: 1 },
  catName: { fontSize: 15, fontWeight: '700', color: colors.gray900 },
  catCount: { fontSize: 12, color: colors.gray500, marginTop: 2 },
  expandIcon: { fontSize: 14, color: colors.gray400 },
  testList: { borderTopWidth: 1, borderTopColor: colors.gray100, paddingHorizontal: 12, paddingVertical: 4 },
  testItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.gray50 },
  testInfo: { flex: 1, marginRight: 8 },
  testTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  testTitle: { fontSize: 13, fontWeight: '600', color: colors.gray800 },
  testMeta: { fontSize: 11, color: colors.gray500, marginTop: 2 },
  startBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8, backgroundColor: colors.success, minHeight: 34, justifyContent: 'center' },
  startBtnText: { fontSize: 12, fontWeight: '700', color: colors.white },
  lockedBadge: { paddingHorizontal: 8, paddingVertical: 4 },
  viewDetailsBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 6, borderWidth: 1, borderColor: colors.gray300, minHeight: 34, justifyContent: 'center' },
  viewDetailsBtnText: { fontSize: 12, fontWeight: '600', color: colors.gray600 },
});

export default PackageDetailScreen;
