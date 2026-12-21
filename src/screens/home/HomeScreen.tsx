import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Linking,
  Image,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { colors, typography, spacing, borderRadius } from '@theme/colors';
import { api } from '@api/api';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useTheme } from '@contexts/ThemeContext';
import { buyPackageNow } from '@utils/purchase';
import CouponCheckoutModal, { CheckoutItem } from '@components/CouponCheckoutModal';
import type { AppNavigationParamList } from '@navigation/types';
import { Icons, Icon } from '@components/Icons';
import BannerCarousel from '@components/BannerCarousel';
import { resolveImageUrl } from '@config/env';

type NavigationProp = NativeStackNavigationProp<AppNavigationParamList>;

type PackageSummary = {
  id: string;
  name: string;
  description: string;
  totalTests: number;
  price: number;
  image?: string | null;
  isPurchased?: boolean;
};

type Series = {
  id: string;
  name: string;
  description: string;
  packages: { id: string; name: string; price: number; totalTests: number }[];
};

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { isAuthenticated, user } = useAuth();
  const { addToast } = useToast();
  const { palette, isDark } = useTheme();

  const [packages, setPackages] = useState<PackageSummary[]>([]);
  const [seriesList, setSeriesList] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);
  const [buyingPackageId, setBuyingPackageId] = useState<string | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const [pkgRes, seriesRes] = await Promise.allSettled([
        api.packages.getAll(),
        api.series.getAll(),
      ]);
      if (pkgRes.status === 'fulfilled' && pkgRes.value.success && pkgRes.value.data) {
        const mapped: PackageSummary[] = (pkgRes.value.data as any[]).map((pkg) => ({
          id: pkg.id || pkg._id,
          name: pkg.name,
          description: pkg.description || '',
          totalTests: pkg.totalTests || 0,
          price: pkg.price || 0,
          image: pkg.image || null,
          isPurchased: !!pkg.isPurchased,
        }));
        setPackages(mapped);
      }
      if (seriesRes.status === 'fulfilled' && seriesRes.value.success && seriesRes.value.data) {
        setSeriesList(seriesRes.value.data as Series[]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [isAuthenticated]);

  const handleBuyPackage = (pkg: PackageSummary) => {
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
        onSuccess: () => load(),
        onFinally: () => setBuyingPackageId(null),
      });
      return;
    }
    setCheckoutItem({ id: pkg.id, name: pkg.name, price: pkg.price, kind: 'package' });
  };

  const trending = packages.slice(0, 4);

  const openWhatsApp = () => {
    const url = 'https://wa.me/917009595611';
    Linking.openURL(url).catch(() => {});
  };

  return (
    <View style={[styles.wrapper, { backgroundColor: palette.background }]}>
    <ScrollView style={[styles.root, { backgroundColor: palette.background }]} contentContainerStyle={styles.content}>
      {/* Banner carousel */}
      <BannerCarousel />

      {/* Series */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Series</Text>
        <Text style={[styles.sectionSubtitle, { color: palette.textSecondary }]}>
          Choose your exam and access curated test packages designed for your preparation.
        </Text>
        <View style={styles.categoryGrid}>
          {seriesList.length === 0 ? (
            <Text style={[styles.emptySeriesText, { color: palette.textSecondary }]}>Loading exams...</Text>
          ) : (
            seriesList.map((series) => (
              <TouchableOpacity
                key={series.id}
                style={[styles.seriesCard, isDark && { backgroundColor: palette.card, borderColor: palette.border }]}
                onPress={() => navigation.navigate('Tests', { seriesId: series.id, seriesName: series.name })}
                activeOpacity={0.7}
              >
                <View style={styles.seriesIconWrap}>
                  <Icons.Bookmark size={22} color={palette.primary} />
                </View>
                <Text style={[styles.categoryName, { color: palette.text }]}>{series.name}</Text>
                <Text style={[styles.seriesPkgCount, { color: palette.textSecondary }]}>
                  {series.packages.length} package{series.packages.length !== 1 ? 's' : ''}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </View>
      </View>

      {/* Featured / Trending Packages */}
      <View style={styles.trendingHeaderRow}>
        <Text style={[styles.trendingTitle, { color: palette.text }]}>Trending Packages</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Tests')}>
          <Text style={[styles.trendingLink, { color: palette.primary }]}>View all →</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={[styles.loadingBox, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <ActivityIndicator color={palette.primary} />
          <Text style={[styles.loadingText, { color: palette.textSecondary }]}>Loading packages...</Text>
        </View>
      ) : (
        <View style={styles.trendingGrid}>
          {trending.map((pkg) => (
            <View key={pkg.id} style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <TouchableOpacity
                onPress={() => navigation.navigate('PackageDetail', { packageId: pkg.id, packageName: pkg.name })}
                activeOpacity={0.9}
              >
                {pkg.image ? (
                  <Image source={{ uri: resolveImageUrl(pkg.image) }} style={styles.cardImage} />
                ) : (
                  <View style={[styles.cardImagePlaceholder, { backgroundColor: isDark ? palette.surface : colors.surfaceVariant }]}>
                    <Icons.Inventory size={32} color={palette.textSecondary} />
                    <Text style={[styles.cardImagePlaceholderText, { color: palette.textSecondary }]}>{pkg.name.slice(0, 2).toUpperCase()}</Text>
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
                      style={[styles.cardCartBtn, buyingPackageId === pkg.id && { opacity: 0.6 }]}
                      onPress={() => handleBuyPackage(pkg)}
                      disabled={buyingPackageId === pkg.id}
                    >
                      <Text style={styles.cardCartBtnText}>
                        {buyingPackageId === pkg.id ? 'Processing...' : 'Buy Now'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Bottom CTA */}
      <View style={[styles.bottomCta, isDark && { backgroundColor: palette.card, borderColor: palette.border }]}>
        <Text style={[styles.bottomCtaTitle, { color: palette.text }]}>Ready to start your preparation?</Text>
        <View style={styles.bottomCtaRow}>
          <TouchableOpacity
            style={[styles.bottomButton, styles.bottomPrimary]}
            onPress={() => navigation.navigate('Tests')}
          >
            <Text style={styles.bottomPrimaryText}>Browse Tests</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.bottomButton, styles.bottomSecondary, isDark && { backgroundColor: palette.surface, borderColor: palette.border }]}
            onPress={() => navigation.navigate('Dashboard')}
          >
            <Text style={[styles.bottomSecondaryText, isDark && { color: palette.text }]}>Go to Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>

      <TouchableOpacity style={styles.whatsappButton} onPress={openWhatsApp} activeOpacity={0.8}>
        <Icon name="whatsapp" size={28} color="#fff" library="materialCommunity" />
      </TouchableOpacity>

      <CouponCheckoutModal
        visible={Boolean(checkoutItem)}
        item={checkoutItem}
        navigation={navigation}
        onClose={() => setCheckoutItem(null)}
        onSuccess={() => load()}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingBottom: spacing.xl,
  },

  trendingHeaderRow: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trendingTitle: {
    ...typography.titleLarge,
    color: colors.onSurface,
    fontWeight: '600',
  },
  trendingLink: {
    ...typography.labelMedium,
    color: colors.primary,
    fontWeight: '600',
  },
  loadingBox: {
    marginHorizontal: spacing.md,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surface,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  loadingText: {
    marginTop: spacing.sm,
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
  },
  trendingGrid: {
    paddingHorizontal: spacing.md,
    marginTop: spacing.xs,
    gap: spacing.md,
  },
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.gray200,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 3,
  },
  cardImage: {
    width: '100%',
    height: 170,
    resizeMode: 'contain',
    backgroundColor: '#F1F5F9',
  },
  cardImagePlaceholder: {
    width: '100%',
    height: 170,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardImagePlaceholderIcon: {
    fontSize: 32,
    marginBottom: 4,
  },
  cardImagePlaceholderText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.onSurfaceVariant,
  },
  cardOverlay: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm + 4,
    paddingBottom: spacing.sm,
  },
  cardTitle: {
    ...typography.titleSmall,
    color: colors.gray900,
    fontWeight: '700',
  },
  cardSubtitle: {
    fontSize: 12,
    color: colors.gray500,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.gray100,
  },
  cardPrice: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.gray900,
  },
  cardActionsRight: {
    flexDirection: 'row',
    gap: 6,
  },
  cardViewBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.gray300,
  },
  cardViewBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray700,
  },
  cardOpenBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: '#059669',
  },
  cardOpenBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  cardCartBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  cardCartBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  section: {
    marginTop: spacing.lg,
    paddingHorizontal: spacing.md,
  },
  sectionTitle: {
    ...typography.titleLarge,
    color: colors.onSurface,
    fontWeight: '600',
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
    marginBottom: spacing.md - 4,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm + 2,
  },
  seriesCard: {
    flexBasis: '47%',
    backgroundColor: colors.primary + '12',
    borderRadius: borderRadius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.primary + '20',
  },
  seriesIconWrap: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary + '20',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  seriesPkgCount: {
    ...typography.bodySmall,
    color: colors.primary,
    marginTop: spacing.xs,
    fontWeight: '500',
  },
  emptySeriesText: {
    ...typography.bodyMedium,
    color: colors.onSurfaceVariant,
    paddingVertical: spacing.md,
  },
  categoryName: {
    ...typography.labelMedium,
    color: colors.onSurface,
    fontWeight: '600',
  },
  bottomCta: {
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderColor: colors.divider,
  },
  bottomCtaTitle: {
    ...typography.titleSmall,
    fontWeight: '600',
    color: colors.onSurface,
    marginBottom: spacing.sm + 2,
  },
  bottomCtaRow: {
    flexDirection: 'row',
    gap: spacing.sm + 2,
  },
  bottomButton: {
    flex: 1,
    borderRadius: borderRadius.full,
    paddingVertical: spacing.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
  },
  bottomPrimary: {
    backgroundColor: colors.primary,
    borderWidth: 1,
    borderColor: colors.primaryDark,
  },
  bottomPrimaryText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.onPrimary,
  },
  bottomSecondary: {
    borderWidth: 1.5,
    borderColor: colors.divider,
    backgroundColor: colors.surface,
  },
  bottomSecondaryText: {
    ...typography.labelLarge,
    fontWeight: '600',
    color: colors.onSurface,
  },
  whatsappButton: {
    position: 'absolute',
    bottom: 24,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#25D366',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    zIndex: 100,
  },
});

export default HomeScreen;


