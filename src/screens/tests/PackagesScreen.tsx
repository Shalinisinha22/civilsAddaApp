import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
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

type NavProp = NativeStackNavigationProp<AppNavigationParamList>;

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
  isActive: boolean;
  isFeatured?: boolean;
  totalTests: number;
  price: number;
  purchasedTests: number;
  isPurchased: boolean;
  tests: PackageTest[];
};

const PackagesScreen: React.FC = () => {
  const navigation = useNavigation<NavProp>();
  const { isAuthenticated, user } = useAuth();
  const { addToast } = useToast();
  const { palette, isDark } = useTheme();

  const [packages, setPackages] = useState<Package[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [buyingPackageId, setBuyingPackageId] = useState<string | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);

  const loadPackages = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.packages.getAll();
      if (response.success && response.data) {
        setPackages((response.data as any[]).map((pkg) => ({
          ...pkg,
          image: pkg.image || null,
        })) as Package[]);
      }
    } catch (e: any) {
      setError(e?.message || 'Failed to load packages');
      addToast(e?.message || 'Failed to load packages', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPackages();
  }, []);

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

  const renderPackageCard = ({ item: pkg }: { item: Package }) => {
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
            <View style={[styles.cardImagePlaceholder, { backgroundColor: isDark ? palette.surface : colors.gray200 }]}>
              <Icons.Inventory size={36} color={palette.textSecondary} />
              <Text style={[styles.cardPlaceholderText, { color: palette.textSecondary }]}>{pkg.name.slice(0, 2).toUpperCase()}</Text>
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
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: palette.text }]}>Packages</Text>
        <Text style={[styles.headerSubtitle, { color: palette.textSecondary }]}>Curated test packages designed by experts</Text>
      </View>

      <FlatList
        data={packages}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        renderItem={renderPackageCard}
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
  root: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.gray50,
    padding: 24,
  },
  loadingLabel: {
    marginTop: 12,
    color: colors.gray600,
    fontSize: 14,
  },
  errorLabel: {
    color: colors.danger,
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: colors.gray200,
  },
  retryButtonText: {
    color: colors.gray700,
    fontWeight: '600',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.gray900,
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 13,
    color: colors.gray500,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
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
  cardImage: {
    width: '100%',
    height: 170,
    resizeMode: 'contain',
    backgroundColor: '#F1F5F9',
  },
  cardImagePlaceholder: {
    width: '100%',
    height: 170,
    backgroundColor: colors.gray200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPlaceholderIcon: {
    fontSize: 36,
    marginBottom: 4,
  },
  cardPlaceholderText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gray500,
  },
  cardOverlay: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gray900,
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
});

export default PackagesScreen;
