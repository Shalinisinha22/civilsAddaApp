import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '@api/api';
import { resolveImageUrl } from '@config/env';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useTheme } from '@contexts/ThemeContext';
import { Icons } from '@components/Icons';
import HTMLDescription from '../../components/HTMLDescription';
import { colors } from '@theme/colors';
import type { AppNavigationParamList } from '@navigation/types';

type NavigationProp = NativeStackNavigationProp<AppNavigationParamList>;

type PurchasedPackage = {
  id: string;
  name: string;
  description?: string;
  image?: string | null;
  totalTests: number;
  purchasedTests: number;
  isPurchased: boolean;
  price: number;
};

type PurchasedTest = {
  id: string;
  title: string;
  description?: string;
  category?: string;
  categoryName?: string;
  durationMinutes?: number;
  totalQuestions?: number;
  price?: number;
  purchasedAt?: string;
};

type ActiveTab = 'packages' | 'tests';

const PAGE_SIZE = 10;

const MyPurchasesScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const { user, isAuthenticated } = useAuth();
  const { addToast } = useToast();
  const { palette, isDark } = useTheme();

  const [activeTab, setActiveTab] = useState<ActiveTab>('packages');
  const [packages, setPackages] = useState<PurchasedPackage[]>([]);
  const [tests, setTests] = useState<PurchasedTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [packagesPage, setPackagesPage] = useState(1);
  const [testsPage, setTestsPage] = useState(1);

  const loadPurchases = async (isRefresh = false) => {
    if (!isAuthenticated || !user?.id) {
      setPackages([]);
      setTests([]);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [pkgRes, testRes] = await Promise.allSettled([
        api.packages.getAll(),
        api.purchases.getPurchasedTests(),
      ]);

      if (pkgRes.status === 'fulfilled' && pkgRes.value.success && Array.isArray(pkgRes.value.data)) {
        const ownedPackages = (pkgRes.value.data as any[])
          .filter((pkg) => Boolean(pkg.isPurchased) || Number(pkg.purchasedTests || 0) > 0)
          .map((pkg) => ({
            id: pkg.id || pkg._id,
            name: pkg.name,
            description: pkg.description || '',
            image: pkg.image || null,
            totalTests: Number(pkg.totalTests || 0),
            purchasedTests: Number(pkg.purchasedTests || 0),
            isPurchased: Boolean(pkg.isPurchased),
            price: Number(pkg.price || 0),
          }));
        setPackages(ownedPackages);
      } else {
        setPackages([]);
      }

      if (testRes.status === 'fulfilled' && testRes.value.success && Array.isArray(testRes.value.data)) {
        const ownedTests = (testRes.value.data as any[]).map((test) => ({
          id: test.id || test._id,
          title: test.title,
          description: test.description || '',
          category: test.category,
          categoryName: test.categoryName || test.category,
          durationMinutes: Number(test.durationMinutes || 0),
          totalQuestions: Number(test.totalQuestions || 0),
          price: Number(test.price || 0),
          purchasedAt: test.purchasedAt,
        }));
        setTests(ownedTests);
      } else {
        setTests([]);
      }
    } catch (error: any) {
      addToast(error?.message || 'Failed to load purchases', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadPurchases();
    }, [isAuthenticated, user?.id])
  );

  const currentPage = activeTab === 'packages' ? packagesPage : testsPage;
  const setCurrentPage = activeTab === 'packages' ? setPackagesPage : setTestsPage;

  const totalItems = activeTab === 'packages' ? packages.length : tests.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const paginatedPackages = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return packages.slice(start, start + PAGE_SIZE);
  }, [packages, safePage]);

  const paginatedTests = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return tests.slice(start, start + PAGE_SIZE);
  }, [tests, safePage]);

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
  };

  const renderPackageItem = ({ item: pkg }: { item: PurchasedPackage }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
      activeOpacity={0.85}
      onPress={() => navigation.navigate('PackageDetail', { packageId: pkg.id, packageName: pkg.name })}
    >
      <View style={styles.packageRow}>
        {pkg.image ? (
          <Image source={{ uri: resolveImageUrl(pkg.image) }} style={styles.pkgImage} />
        ) : (
          <View style={[styles.pkgPlaceholder, { backgroundColor: palette.primaryContainer }]}>
            <Icons.Inventory size={28} color={palette.primary} />
          </View>
        )}
        <View style={styles.pkgBody}>
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.cardTitle, { color: palette.text }]} numberOfLines={2}>
              {pkg.name}
            </Text>
            <View style={[styles.ownedBadge, isDark && { backgroundColor: '#052E16' }]}>
              <Icons.Check size={12} color={palette.success} />
              <Text style={[styles.ownedBadgeText, { color: palette.success }]}>
                {pkg.isPurchased ? 'Owned' : `${pkg.purchasedTests}/${pkg.totalTests}`}
              </Text>
            </View>
          </View>
          {pkg.description ? (
            <HTMLDescription html={pkg.description} style={{ ...styles.cardDesc, color: palette.textSecondary }} />
          ) : null}
          <View style={styles.metaRow}>
            <Text style={[styles.metaText, { color: palette.textSecondary }]}>
              {pkg.totalTests} test{pkg.totalTests !== 1 ? 's' : ''}
            </Text>
            <TouchableOpacity
              style={[styles.openBtn, { backgroundColor: palette.primary }]}
              onPress={() => navigation.navigate('PackageDetail', { packageId: pkg.id, packageName: pkg.name })}
            >
              <Text style={styles.openBtnText}>Open Package</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderTestItem = ({ item: test }: { item: PurchasedTest }) => (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
      activeOpacity={0.85}
      onPress={() => navigation.navigate('TestDetail', { testId: test.id })}
    >
      <View style={styles.cardHeaderRow}>
        <Text style={[styles.cardTitle, { color: palette.text }]} numberOfLines={2}>
          {test.title}
        </Text>
        <TouchableOpacity
          style={[styles.openBtn, { backgroundColor: palette.primary }]}
          onPress={() => navigation.navigate('TestDetail', { testId: test.id })}
        >
          <Text style={styles.openBtnText}>Open</Text>
        </TouchableOpacity>
      </View>
      {test.categoryName ? (
        <View style={[styles.categoryBadge, { backgroundColor: palette.primaryContainer }]}>
          <Text style={[styles.categoryBadgeText, { color: isDark ? '#93C5FD' : palette.primary }]}>{test.categoryName}</Text>
        </View>
      ) : null}
      {test.description ? (
        <HTMLDescription html={test.description} style={{ ...styles.cardDesc, color: palette.textSecondary }} />
      ) : null}
      <View style={styles.metaRow}>
        <View style={styles.metaGroup}>
          <View style={styles.metaItem}>
            <Icons.Questions size={14} color={palette.textSecondary} />
            <Text style={[styles.metaText, { color: palette.textSecondary }]}>{test.totalQuestions || 0} Qs</Text>
          </View>
          <View style={styles.metaItem}>
            <Icons.Clock size={14} color={palette.textSecondary} />
            <Text style={[styles.metaText, { color: palette.textSecondary }]}>{test.durationMinutes || 0} min</Text>
          </View>
        </View>
        {test.purchasedAt ? (
          <Text style={[styles.dateText, { color: palette.textSecondary }]}>
            {new Date(test.purchasedAt).toLocaleDateString()}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );

  const renderPagination = () => {
    if (totalPages <= 1) return null;
    return (
      <View style={styles.paginationBar}>
        <TouchableOpacity
          style={[styles.pageBtn, safePage <= 1 && styles.pageBtnDisabled]}
          disabled={safePage <= 1}
          onPress={() => setCurrentPage((p) => Math.max(1, p - 1))}
        >
          <Text style={[styles.pageBtnText, safePage <= 1 && styles.pageBtnTextDisabled]}>
            Previous
          </Text>
        </TouchableOpacity>

        <Text style={styles.pageInfo}>
          Page {safePage} of {totalPages}
        </Text>

        <TouchableOpacity
          style={[styles.pageBtn, safePage >= totalPages && styles.pageBtnDisabled]}
          disabled={safePage >= totalPages}
          onPress={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
        >
          <Text style={[styles.pageBtnText, safePage >= totalPages && styles.pageBtnTextDisabled]}>
            Next
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  if (!isAuthenticated || !user?.id) {
    return (
      <View style={styles.centerContainer}>
        <Icons.Lock size={48} color={colors.gray400} />
        <Text style={styles.emptyTitle}>Login Required</Text>
        <Text style={styles.emptyText}>
          Please login to view your purchased packages and tests.
        </Text>
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.primaryBtnText}>Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={[styles.header, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <Text style={[styles.title, { color: palette.text }]}>My Purchases</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Access your purchased packages and tests
        </Text>

        <View style={[styles.segmentRow, { backgroundColor: isDark ? palette.background : colors.gray100 }]}>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'packages' && [styles.segmentBtnActive, { backgroundColor: palette.primary }]]}
            onPress={() => handleTabChange('packages')}
          >
            <Text style={[styles.segmentText, { color: palette.textSecondary }, activeTab === 'packages' && styles.segmentTextActive]}>
              Packages ({packages.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.segmentBtn, activeTab === 'tests' && [styles.segmentBtnActive, { backgroundColor: palette.primary }]]}
            onPress={() => handleTabChange('tests')}
          >
            <Text style={[styles.segmentText, { color: palette.textSecondary }, activeTab === 'tests' && styles.segmentTextActive]}>
              Tests ({tests.length})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {loading ? (
        <View style={[styles.centerContainer, { backgroundColor: palette.background }]}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text style={[styles.loadingText, { color: palette.textSecondary }]}>Loading your purchases...</Text>
        </View>
      ) : activeTab === 'packages' ? (
        <FlatList
          data={paginatedPackages}
          keyExtractor={(item) => item.id}
          renderItem={renderPackageItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadPurchases(true)} tintColor={palette.primary} />
          }
          ListFooterComponent={renderPagination}
          ListEmptyComponent={
            <View style={[styles.emptyCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Icons.Inventory size={48} color={palette.textSecondary} />
              <Text style={[styles.emptyTitle, { color: palette.text }]}>No purchased packages yet</Text>
              <Text style={[styles.emptyText, { color: palette.textSecondary }]}>
                Explore our curated test packages to start your preparation.
              </Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
                onPress={() => navigation.navigate('Tests')}
              >
                <Text style={styles.primaryBtnText}>Browse Packages</Text>
              </TouchableOpacity>
            </View>
          }
        />
      ) : (
        <FlatList
          data={paginatedTests}
          keyExtractor={(item) => item.id}
          renderItem={renderTestItem}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => loadPurchases(true)} tintColor={palette.primary} />
          }
          ListFooterComponent={renderPagination}
          ListEmptyComponent={
            <View style={[styles.emptyCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
              <Icons.Book size={48} color={palette.textSecondary} />
              <Text style={[styles.emptyTitle, { color: palette.text }]}>No purchased tests yet</Text>
              <Text style={[styles.emptyText, { color: palette.textSecondary }]}>
                Purchase a test or package to see your tests here.
              </Text>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
                onPress={() => navigation.navigate('Tests')}
              >
                <Text style={styles.primaryBtnText}>Browse Tests</Text>
              </TouchableOpacity>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  header: {
    backgroundColor: colors.white,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.gray900,
  },
  subtitle: {
    fontSize: 13,
    color: colors.gray600,
    marginTop: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    backgroundColor: colors.gray100,
    borderRadius: 10,
    padding: 4,
    marginTop: 12,
    gap: 6,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray600,
  },
  segmentTextActive: {
    color: colors.white,
  },
  listContent: {
    padding: 16,
    gap: 12,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  packageRow: {
    flexDirection: 'row',
    gap: 12,
  },
  pkgImage: {
    width: 68,
    height: 68,
    borderRadius: 10,
    backgroundColor: colors.gray100,
  },
  pkgPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: 10,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pkgPlaceholderText: {
    fontSize: 26,
  },
  pkgBody: {
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  cardTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: colors.gray900,
  },
  ownedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  ownedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.success,
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 6,
  },
  categoryBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
  },
  cardDesc: {
    marginTop: 6,
    fontSize: 12,
    color: colors.gray600,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  metaGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: colors.gray600,
    fontWeight: '500',
  },
  dateText: {
    fontSize: 11,
    color: colors.gray500,
  },
  openBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  openBtnText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  paginationBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.gray200,
    marginTop: 4,
  },
  pageBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  pageBtnDisabled: {
    backgroundColor: colors.gray200,
  },
  pageBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.white,
  },
  pageBtnTextDisabled: {
    color: colors.gray500,
  },
  pageInfo: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray700,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: colors.gray600,
  },
  emptyCard: {
    backgroundColor: colors.white,
    borderRadius: 12,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.gray200,
    marginTop: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.gray900,
    marginTop: 12,
  },
  emptyText: {
    fontSize: 13,
    color: colors.gray600,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primaryBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
});

export default MyPurchasesScreen;
