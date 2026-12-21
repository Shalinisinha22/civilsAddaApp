import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Image,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useNavigation } from '@react-navigation/native';
import { api } from '@api/api';
import { useTheme } from '@contexts/ThemeContext';
import { resolveImageUrl } from '@config/env';
import { Icons } from '@components/Icons';

type NotificationItem = {
  id: string;
  title: string;
  message: string;
  imageUrl?: string;
  packageId?: string | null;
  testId?: string | null;
  sentAt: string;
};

const LAST_SEEN_KEY = 'notificationsLastSeenAt';

const formatTimeAgo = (iso: string) => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

const NotificationsScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { palette } = useTheme();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const res = await api.notifications.getAll(50);
      if (res.success && Array.isArray(res.data)) {
        // Double-guard client-side 30-day auto-clear
        const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
        const recent = res.data.filter((n) => new Date(n.sentAt).getTime() >= cutoff);
        setItems(recent);
      }
      await AsyncStorage.setItem(LAST_SEEN_KEY, new Date().toISOString());
    } catch {
      // leave existing list on transient errors
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handlePress = (item: NotificationItem) => {
    if (item.testId) {
      navigation.navigate('TestDetail', { testId: item.testId });
    } else if (item.packageId) {
      navigation.navigate('PackageDetail', { packageId: item.packageId });
    }
  };

  if (loading) {
    return (
      <View style={[styles.center, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={[styles.banner, { backgroundColor: palette.primaryContainer, borderBottomColor: palette.border }]}>
        <Text style={[styles.bannerText, { color: palette.text }]}>
          Notifications are kept for 30 days and auto-clear after 1 month.
        </Text>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={items.length === 0 ? styles.emptyContainer : styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadNotifications(true)}
            tintColor={palette.primary}
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={{ marginBottom: 12 }}>
              <Icons.Notifications size={48} color={palette.textSecondary} />
            </View>
            <Text style={[styles.emptyTitle, { color: palette.text }]}>No notifications yet</Text>
            <Text style={[styles.emptySubtitle, { color: palette.textSecondary }]}>
              Updates, coupon offers, and new tests will appear here.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            activeOpacity={item.testId || item.packageId ? 0.75 : 1}
            onPress={() => handlePress(item)}
            style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}
          >
            <View style={styles.cardHeader}>
              <Text style={[styles.title, { color: palette.text }]} numberOfLines={2}>
                {item.title}
              </Text>
              <Text style={[styles.time, { color: palette.textSecondary }]}>
                {formatTimeAgo(item.sentAt)}
              </Text>
            </View>
            <Text style={[styles.message, { color: palette.textSecondary }]} selectable>
              {item.message}
            </Text>
            {item.imageUrl ? (
              <Image
                source={{ uri: resolveImageUrl(item.imageUrl) }}
                style={styles.image}
                resizeMode="cover"
              />
            ) : null}
            {(item.testId || item.packageId) && (
              <Text style={[styles.cta, { color: palette.primary }]}>
                Tap to view →
              </Text>
            )}
          </TouchableOpacity>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  banner: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bannerText: { fontSize: 12, textAlign: 'center', fontWeight: '500' },
  listContent: { padding: 14, gap: 12 },
  emptyContainer: { flex: 1, justifyContent: 'center', padding: 24 },
  emptyBox: { alignItems: 'center' },
  emptyEmoji: { fontSize: 40, marginBottom: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '700', marginBottom: 4 },
  emptySubtitle: { fontSize: 13, textAlign: 'center' },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  title: { fontSize: 15, fontWeight: '700', flex: 1 },
  time: { fontSize: 11, marginTop: 2 },
  message: { fontSize: 13, lineHeight: 19 },
  image: { width: '100%', height: 160, borderRadius: 8, marginTop: 6 },
  cta: { fontSize: 12, fontWeight: '600', marginTop: 4 },
});

export default NotificationsScreen;
