import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '@contexts/AuthContext';
import { useTheme } from '@contexts/ThemeContext';
import { useToast } from '@contexts/ToastContext';
import { api } from '@api/api';
import { resolveImageUrl } from '@config/env';
import { buyPackageNow, getTotalWithGst } from '@utils/purchase';
import { downloadPdfToDevice } from '@screens/pdf/PdfViewerScreen';
import { Icons } from '@components/Icons';
import type { AppNavigationParamList } from '@navigation/types';

type NavigationProp = NativeStackNavigationProp<AppNavigationParamList>;

export type StudyMaterialItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  isFree: boolean;
  price: number;
  fileUrl: string | null;
  originalName: string;
  fileSize: number;
  isPurchased: boolean;
  hasAccess: boolean;
  purchasedAt?: string | null;
};

const formatBytes = (bytes: number) => {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const StudyMaterialsScreen: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const { palette, isDark } = useTheme();
  const { addToast } = useToast();
  const navigation = useNavigation<NavigationProp>();

  const [materials, setMaterials] = useState<StudyMaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'all' | 'free' | 'paid' | 'purchased'>('all');
  const [search, setSearch] = useState('');
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchMaterials = useCallback(async (isRefresh = false) => {
    try {
      if (!isRefresh) setLoading(true);
      const res = await api.studyMaterials.getAll();
      if (res.success) {
        setMaterials(res.data || []);
      }
    } catch (err: any) {
      addToast(err?.message || 'Failed to load study materials', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [addToast]);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials, isAuthenticated]);

  const handleOpenPdf = (item: StudyMaterialItem) => {
    if (!item.fileUrl) return;
    navigation.navigate('PdfViewer', {
      url: resolveImageUrl(item.fileUrl),
      title: item.title,
      fileName: item.originalName || `${item.title}.pdf`,
    });
  };

  const handleDownloadPdf = async (item: StudyMaterialItem) => {
    if (!item.fileUrl || downloadingId) return;
    setDownloadingId(item.id);
    try {
      await downloadPdfToDevice(
        resolveImageUrl(item.fileUrl),
        item.originalName || `${item.title}.pdf`,
        addToast
      );
    } catch (err: any) {
      addToast(err?.message || 'Failed to download PDF', 'error');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleBuy = async (item: StudyMaterialItem) => {
    await buyPackageNow(
      {
        id: item.id,
        name: item.title,
        price: item.price,
        kind: 'study_material',
      },
      {
        isAuthenticated,
        user,
        navigation,
        addToast,
        onStart: () => setBuyingId(item.id),
        onSuccess: () => fetchMaterials(),
        onFinally: () => setBuyingId(null),
      }
    );
  };

  const filtered = materials.filter((item) => {
    if (filter === 'free' && !item.isFree) return false;
    if (filter === 'paid' && item.isFree) return false;
    if (filter === 'purchased' && !item.isPurchased) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q) ||
        (item.category || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchMaterials(true);
          }}
          tintColor={palette.primary}
        />
      }
    >
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.text }]}>Study Material</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Access free PDFs directly or unlock premium study notes
        </Text>
      </View>

      {/* Search */}
      <View
        style={[
          styles.searchBox,
          { backgroundColor: palette.card, borderColor: palette.border },
        ]}
      >
        <Icons.Search size={18} color={palette.textSecondary} />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search PDFs, subjects..."
          placeholderTextColor={palette.textSecondary}
          style={[styles.searchInput, { color: palette.text }]}
        />
      </View>

      {/* Filter chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'free', label: 'Free' },
            { key: 'paid', label: 'Paid' },
            ...(isAuthenticated ? [{ key: 'purchased', label: 'Purchased' }] : []),
          ] as Array<{ key: 'all' | 'free' | 'paid' | 'purchased'; label: string }>
        ).map((tab) => {
          const active = filter === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setFilter(tab.key)}
              style={[
                styles.filterChip,
                {
                  backgroundColor: active ? palette.primary : palette.card,
                  borderColor: active ? palette.primary : palette.border,
                },
              ]}
              activeOpacity={0.75}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: active ? '#FFFFFF' : palette.textSecondary },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={palette.primary} />
          <Text style={[styles.emptyText, { color: palette.textSecondary }]}>
            Loading study materials...
          </Text>
        </View>
      ) : filtered.length === 0 ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: palette.card, borderColor: palette.border },
          ]}
        >
          <Icons.Document size={44} color={palette.textSecondary} />
          <Text style={[styles.emptyTitle, { color: palette.text }]}>
            No Study Material Found
          </Text>
          <Text style={[styles.emptyText, { color: palette.textSecondary }]}>
            Try another filter or check back later for new PDFs.
          </Text>
        </View>
      ) : (
        <View style={styles.list}>
          {filtered.map((item) => {
            const totalWithGst = getTotalWithGst(item.price);
            return (
              <View
                key={item.id}
                style={[
                  styles.card,
                  { backgroundColor: palette.card, borderColor: palette.border },
                ]}
              >
                <View style={styles.cardTop}>
                  <View
                    style={[
                      styles.iconWrap,
                      { backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : '#EFF6FF' },
                    ]}
                  >
                    <Icons.Document size={22} color={palette.primary} />
                  </View>
                  <View style={styles.cardInfo}>
                    <View style={styles.badgesRow}>
                      <View
                        style={[
                          styles.categoryBadge,
                          { backgroundColor: isDark ? 'rgba(148,163,184,0.16)' : '#F3F4F6' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryBadgeText,
                            { color: isDark ? '#CBD5E1' : '#374151' },
                          ]}
                        >
                          {item.category || 'General'}
                        </Text>
                      </View>
                      {item.isFree ? (
                        <View
                          style={[
                            styles.freeBadge,
                            { backgroundColor: isDark ? 'rgba(16,185,129,0.18)' : '#ECFDF5' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.freeBadgeText,
                              { color: isDark ? '#6EE7B7' : '#047857' },
                            ]}
                          >
                            FREE
                          </Text>
                        </View>
                      ) : item.isPurchased ? (
                        <View
                          style={[
                            styles.purchasedBadge,
                            { backgroundColor: isDark ? 'rgba(59,130,246,0.2)' : '#EFF6FF' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.purchasedBadgeText,
                              { color: isDark ? '#93C5FD' : '#1D4ED8' },
                            ]}
                          >
                            PURCHASED
                          </Text>
                        </View>
                      ) : (
                        <View
                          style={[
                            styles.paidBadge,
                            { backgroundColor: isDark ? 'rgba(245,158,11,0.18)' : '#FFFBEB' },
                          ]}
                        >
                          <Text
                            style={[
                              styles.paidBadgeText,
                              { color: isDark ? '#FCD34D' : '#B45309' },
                            ]}
                          >
                            ₹{item.price}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
                      {item.title}
                    </Text>
                    {item.description ? (
                      <Text
                        style={[styles.cardDesc, { color: palette.textSecondary }]}
                        numberOfLines={2}
                      >
                        {item.description}
                      </Text>
                    ) : null}
                    {item.fileSize > 0 ? (
                      <Text style={[styles.fileMeta, { color: palette.textSecondary }]}>
                        PDF • {formatBytes(item.fileSize)}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={[styles.cardActions, { borderTopColor: palette.border }]}>
                  {item.hasAccess && item.fileUrl ? (
                    <>
                      <TouchableOpacity
                        style={[
                          styles.openBtn,
                          { borderColor: palette.primary, backgroundColor: `${palette.primary}15` },
                        ]}
                        onPress={() => handleOpenPdf(item)}
                        activeOpacity={0.75}
                      >
                        <Icons.Document size={16} color={palette.primary} />
                        <Text style={[styles.openBtnText, { color: palette.primary }]}>
                          Open PDF
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.downloadBtn, { backgroundColor: palette.primary }]}
                        onPress={() => handleDownloadPdf(item)}
                        disabled={downloadingId === item.id}
                        activeOpacity={0.75}
                      >
                        {downloadingId === item.id ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <>
                            <Icons.Download size={16} color="#FFFFFF" />
                            <Text style={styles.downloadBtnText}>Download</Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </>
                  ) : (
                    <TouchableOpacity
                      style={[styles.buyBtn, { backgroundColor: palette.primary }]}
                      onPress={() => handleBuy(item)}
                      disabled={buyingId === item.id}
                      activeOpacity={0.75}
                    >
                      {buyingId === item.id ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Icons.Lock size={16} color="#FFFFFF" />
                          <Text style={styles.buyBtnText}>
                            Buy Now • ₹{totalWithGst} (incl. GST)
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { padding: 16, paddingBottom: 32 },
  header: { marginBottom: 14 },
  title: { fontSize: 22, fontWeight: '800' },
  subtitle: { fontSize: 13, marginTop: 4 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    marginBottom: 12,
  },
  searchInput: { flex: 1, fontSize: 14, paddingVertical: 0 },
  filterRow: { gap: 8, paddingBottom: 14 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
  },
  filterText: { fontSize: 13, fontWeight: '600' },
  centerBox: { paddingVertical: 48, alignItems: 'center', gap: 10 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptyText: { fontSize: 13, textAlign: 'center' },
  list: { gap: 12 },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
  },
  cardTop: { flexDirection: 'row', gap: 12 },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardInfo: { flex: 1 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 6 },
  categoryBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryBadgeText: { fontSize: 11, fontWeight: '600', color: '#374151' },
  freeBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  freeBadgeText: { fontSize: 11, fontWeight: '700', color: '#047857' },
  purchasedBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  purchasedBadgeText: { fontSize: 11, fontWeight: '700', color: '#1D4ED8' },
  paidBadge: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  paidBadgeText: { fontSize: 11, fontWeight: '700', color: '#B45309' },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  cardDesc: { fontSize: 12, marginTop: 4, lineHeight: 17 },
  fileMeta: { fontSize: 11, marginTop: 6 },
  cardActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  openBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  openBtnText: { fontSize: 13, fontWeight: '700' },
  downloadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  downloadBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  buyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 10,
  },
  buyBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
});

export default StudyMaterialsScreen;
