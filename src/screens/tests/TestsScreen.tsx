import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation, useRoute, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RouteProp } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { api } from '@api/api';
import { colors } from '@theme/colors';
import type { AppNavigationParamList } from '@navigation/types';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useTheme } from '@contexts/ThemeContext';
import { resolveImageUrl } from '@config/env';
import { buyPackageNow } from '@utils/purchase';
import { Icons } from '@components/Icons';
import CouponCheckoutModal, { CheckoutItem } from '@components/CouponCheckoutModal';

type NavigationProp = NativeStackNavigationProp<AppNavigationParamList, 'Tests'>;
type TestsRouteProp = RouteProp<AppNavigationParamList, 'Tests'>;

type PackageTest = {
  id: string;
  title: string;
  description?: string;
  category?: string;
  durationMinutes?: number;
  totalQuestions?: number;
  isPurchased?: boolean;
  isDemo?: boolean;
};

type Package = {
  id: string;
  name: string;
  description?: string;
  image?: string;
  series?: string;
  isActive: boolean;
  isFeatured?: boolean;
  totalTests: number;
  price: number;
  purchasedTests: number;
  isPurchased: boolean;
  tests: PackageTest[];
};

const TestsScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const route = useRoute<TestsRouteProp>();
  const seriesId = route.params?.seriesId;
  const seriesName = route.params?.seriesName;
  const { t } = useTranslation();
  const { isAuthenticated, user } = useAuth();
  const { addToast } = useToast();
  const { palette, isDark } = useTheme();

  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [seriesList, setSeriesList] = useState<{ id: string; name: string }[]>([]);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string | undefined>(seriesId);
  const [buyingPackageId, setBuyingPackageId] = useState<string | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);

  const loadPackages = async () => {
    try {
      setLoading(true);
      setError(null);
      const [pkgRes, seriesRes] = await Promise.allSettled([
        api.packages.getAll(seriesId),
        api.series.getAll(),
      ]);
      if (pkgRes.status === 'fulfilled' && pkgRes.value.success && pkgRes.value.data) {
        setPackages(pkgRes.value.data as Package[]);
      }
      if (seriesRes.status === 'fulfilled' && seriesRes.value.success && seriesRes.value.data) {
        setSeriesList(seriesRes.value.data.map((s: any) => ({ id: s.id, name: s.name })));
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load packages');
      addToast(e?.message || 'Failed to load packages', 'error');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      setSelectedSeriesId(seriesId);
      loadPackages();
    }, [seriesId])
  );

  const filteredPackages = useMemo(() => {
    if (!selectedSeriesId) return packages;
    return packages.filter((p) => p.series === selectedSeriesId);
  }, [packages, selectedSeriesId]);

  const stats = useMemo(() => {
    const totalTests = filteredPackages.reduce((c, p) => c + p.totalTests, 0);
    const totalValue = filteredPackages.reduce((c, p) => c + (p.price || 0), 0);
    const owned = filteredPackages.filter((p) => p.isPurchased).length;
    return { count: filteredPackages.length, totalTests, totalValue, owned };
  }, [filteredPackages]);

  const handleBuyPackage = (pkg: Package) => {
    if (buyingPackageId) return;
    if (!isAuthenticated || !user?.id) {
      addToast('Please login to purchase this package', 'error');
      navigation.navigate('Login');
      return;
    }
    if ((pkg.price || 0) === 0) {
      buyPackageNow(pkg, {
        isAuthenticated,
        user,
        navigation,
        addToast,
        onStart: () => setBuyingPackageId(pkg.id),
        onSuccess: () => loadPackages(),
        onFinally: () => setBuyingPackageId(null),
      });
      return;
    }
    setCheckoutItem({ id: pkg.id, name: pkg.name, price: pkg.price, kind: 'package' });
  };

  const renderItem = ({ item: pkg }: { item: Package }) => {
    const isBuying = buyingPackageId === pkg.id;
    return (
      <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
        <TouchableOpacity
          onPress={() => navigation.navigate('PackageDetail', { packageId: pkg.id, packageName: pkg.name })}
          activeOpacity={0.9}
        >
          {pkg.image ? (
            <Image source={{ uri: resolveImageUrl(pkg.image) }} style={styles.cardImage} />
          ) : (
            <View style={[styles.cardImagePlaceholder, { backgroundColor: palette.primaryContainer }]}>
              <Icons.Inventory size={36} color={palette.primary} />
              <Text style={[styles.cardPlaceholderText, { color: palette.primary }]}>{pkg.name.slice(0, 2).toUpperCase()}</Text>
            </View>
          )}
          <View style={styles.cardOverlay}>
            <Text style={[styles.cardTitle, { color: palette.text }]} numberOfLines={2}>{pkg.name}</Text>
            <Text style={[styles.cardSubtitle, { color: palette.textSecondary }]}>{pkg.totalTests} test{pkg.totalTests !== 1 ? 's' : ''}</Text>
          </View>
        </TouchableOpacity>
        <View style={[styles.cardActions, { borderTopColor: palette.border }]}>
          <Text style={[styles.cardPrice, { color: palette.text }]}>
            {pkg.price === 0 ? 'Free' : `₹${pkg.price} + 18% GST`}
          </Text>
          <View style={styles.cardActionsRight}>
            <TouchableOpacity
              style={[styles.cardViewBtn, { borderColor: palette.border }]}
              onPress={() => navigation.navigate('PackageDetail', { packageId: pkg.id, packageName: pkg.name })}
            >
              <Text style={[styles.cardViewBtnText, { color: palette.text }]}>View Details</Text>
            </TouchableOpacity>
            {pkg.price === 0 ? null : pkg.isPurchased ? (
              <TouchableOpacity
                style={styles.cardOpenBtn}
                onPress={() => navigation.navigate('PackageDetail', { packageId: pkg.id, packageName: pkg.name })}
              >
                <Text style={styles.cardOpenBtnText}>Open</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.cardCartBtn, isBuying && { opacity: 0.6 }]}
                onPress={() => handleBuyPackage(pkg)}
                disabled={isBuying}
              >
                <Text style={styles.cardCartBtnText}>{isBuying ? 'Processing...' : 'Buy Now'}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
        <Text style={[styles.loadingLabel, { color: palette.textSecondary }]}>Loading packages...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: palette.background }]}>
        <Text style={[styles.errorLabel, { color: palette.danger }]}>{error}</Text>
        <TouchableOpacity style={[styles.retryButton, { backgroundColor: palette.card }]} onPress={loadPackages}>
          <Text style={[styles.retryButtonText, { color: palette.text }]}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.screenTitle, { color: palette.text }]}>
            {seriesName || 'Packages'}
            <Text style={[styles.screenTitleCount, { color: palette.textSecondary }]}> ({stats.count})</Text>
          </Text>
          {seriesName ? (
            <Text style={[styles.screenSubtitle, { color: palette.textSecondary }]}>Test packages for {seriesName}</Text>
          ) : null}
        </View>
        {seriesName && (
          <TouchableOpacity onPress={() => { setSelectedSeriesId(undefined); navigation.navigate('Tests', {}); }}>
            <Text style={[styles.clearFilter, { color: palette.primary }]}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>
      {seriesList.length > 0 && (
        <View style={styles.seriesFilterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.seriesFilterScroll}>
            <TouchableOpacity
              style={[
                styles.seriesFilterChip,
                { backgroundColor: palette.card, borderColor: palette.border },
                !selectedSeriesId && styles.seriesFilterChipActive,
              ]}
              onPress={() => { setSelectedSeriesId(undefined); navigation.navigate('Tests', {}); }}
            >
              <Text
                style={[
                  styles.seriesFilterChipText,
                  { color: palette.textSecondary },
                  !selectedSeriesId && styles.seriesFilterChipTextActive,
                ]}
              >
                All
              </Text>
            </TouchableOpacity>
            {seriesList.map((s) => (
              <TouchableOpacity
                key={s.id}
                style={[
                  styles.seriesFilterChip,
                  { backgroundColor: palette.card, borderColor: palette.border },
                  selectedSeriesId === s.id && styles.seriesFilterChipActive,
                ]}
                onPress={() => { setSelectedSeriesId(s.id); navigation.navigate('Tests', { seriesId: s.id, seriesName: s.name }); }}
              >
                <Text
                  style={[
                    styles.seriesFilterChipText,
                    { color: palette.textSecondary },
                    selectedSeriesId === s.id && styles.seriesFilterChipTextActive,
                  ]}
                >
                  {s.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}
      <FlatList
        data={filteredPackages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={renderItem}
      />

      <CouponCheckoutModal
        visible={Boolean(checkoutItem)}
        item={checkoutItem}
        navigation={navigation}
        onClose={() => setCheckoutItem(null)}
        onSuccess={() => loadPackages()}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.gray50, paddingHorizontal: 16, paddingTop: 12 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  screenSubtitle: { fontSize: 13, color: colors.gray500, marginTop: 2 },
  clearFilter: { fontSize: 14, fontWeight: '600', color: colors.primary, paddingTop: 6 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.gray50, padding: 24 },
  loadingLabel: { marginTop: 8, color: colors.gray600 },
  errorLabel: { color: colors.danger, textAlign: 'center', marginBottom: 12 },
  retryButton: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8, backgroundColor: colors.gray200 },
  retryButtonText: { color: colors.gray700, fontWeight: '600' },
  screenTitle: { fontSize: 22, fontWeight: '800', color: colors.gray900, marginBottom: 12 },
  screenTitleCount: { fontSize: 14, fontWeight: '400', color: colors.gray500 },
  seriesFilterRow: { marginBottom: 12 },
  seriesFilterScroll: { gap: 8, paddingVertical: 4 },
  seriesFilterChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.gray300, minHeight: 40 },
  seriesFilterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  seriesFilterChipText: { fontSize: 13, fontWeight: '600', color: colors.gray700 },
  seriesFilterChipTextActive: { color: colors.white },
  listContent: { paddingBottom: 16, gap: 12 },
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.gray200,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
  },
  cardImage: { width: '100%', height: 160, resizeMode: 'contain', backgroundColor: '#F1F5F9' },
  cardImagePlaceholder: { width: '100%', height: 160, backgroundColor: colors.primaryContainer, alignItems: 'center', justifyContent: 'center' },
  cardPlaceholderIcon: { fontSize: 36, marginBottom: 4 },
  cardPlaceholderText: { fontSize: 16, fontWeight: '700', color: colors.primaryDark },
  cardOverlay: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 10 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.gray900, letterSpacing: -0.2 },
  cardSubtitle: { fontSize: 12, color: colors.gray500, marginTop: 3, fontWeight: '500' },
  cardActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.gray100 },
  cardPrice: { fontSize: 16, fontWeight: '800', color: colors.gray900, letterSpacing: -0.2 },
  cardActionsRight: { flexDirection: 'row', gap: 8 },
  cardViewBtn: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.gray300, minHeight: 36, justifyContent: 'center' },
  cardViewBtnText: { fontSize: 12, fontWeight: '600', color: colors.gray700 },
  cardOpenBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: '#059669', minHeight: 36, justifyContent: 'center' },
  cardOpenBtnText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
  cardCartBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.primary, minHeight: 36, justifyContent: 'center', shadowColor: colors.primary, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.25, shadowRadius: 4, elevation: 2 },
  cardCartBtnText: { fontSize: 12, fontWeight: '700', color: '#ffffff' },
});

export default TestsScreen;
