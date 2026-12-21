import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useNavigation, DrawerActions, NavigationContainerRef } from '@react-navigation/native';
import { colors, elevation, typography, spacing } from '@theme/colors';
import { useTheme } from '@contexts/ThemeContext';
import { useTranslation } from 'react-i18next';
import { Icons } from '@components/Icons';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { api } from '@api/api';

type AppHeaderProps = {
  routeName: string | null;
  navigationRef?: React.RefObject<NavigationContainerRef<any>>;
};

const detailScreens = [
  'TestDetail',
  'PackageDetail',
  'CategoryTests',
  'Checkout',
  'PaymentSuccess',
  'PaymentFailure',
  'TestAttempt',
  'Settings',
];

const AppHeader: React.FC<AppHeaderProps> = ({ routeName, navigationRef }) => {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { isDark, palette, toggleTheme } = useTheme();
  const { user, isAuthenticated, updateAuthUser } = useAuth();
  const { addToast } = useToast();

  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);

  const isAuth = routeName === 'Login';
  const isDetailScreen = detailScreens.includes(routeName || '');
  const isRootScreen = routeName === 'Home' || routeName === 'HomeTabs' || routeName === 'Login';

  const canGoBack = isDetailScreen || (!isRootScreen && Boolean(navigationRef?.current?.canGoBack() || navigation.canGoBack()));

  // Open drawer using DrawerActions
  const handleOpenDrawer = () => {
    try {
      navigation.dispatch(DrawerActions.openDrawer());
    } catch (error) {
      console.error('Error opening drawer:', error);
    }
  };

  const handleGoBack = () => {
    if (navigationRef?.current?.canGoBack()) {
      navigationRef.current.goBack();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    } else {
      // Fallback: navigate to Home
      try {
        navigation.navigate('HomeTabs', { screen: 'Home' });
      } catch {
        navigation.navigate('Home');
      }
    }
  };

  const openVerifyModal = () => {
    setVerifyModalOpen(true);
    setOtpSent(false);
    setOtp('');
    setEditingEmail(!user?.email);
    setNewEmail(user?.email || '');
  };

  const handleSendOtp = async () => {
    if (!user?.email) {
      setEditingEmail(true);
      addToast('Please add your email address first', 'error');
      return;
    }
    setVerifyLoading(true);
    try {
      const res = await api.auth.sendEmailVerificationOtp();
      addToast(res.message || '4-digit OTP sent to your email', 'success');
      setOtpSent(true);
      setOtp('');
    } catch (err: any) {
      addToast(err.message || 'Failed to send OTP', 'error');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otp.trim();
    if (!/^\d{4}$/.test(cleanOtp)) {
      addToast('Please enter the 4-digit OTP', 'error');
      return;
    }
    setVerifyLoading(true);
    try {
      const res = await api.auth.verifyEmailVerificationOtp(cleanOtp);
      if (res.success && res.data?.user) {
        updateAuthUser(res.data.user);
        setVerifyModalOpen(false);
        addToast('Email verified successfully!', 'success');
      }
    } catch (err: any) {
      addToast(err.message || 'Invalid or expired OTP', 'error');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleChangeEmail = async () => {
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      addToast('Please enter a valid email address', 'error');
      return;
    }
    setVerifyLoading(true);
    try {
      const res = await api.auth.changeUnverifiedEmail(trimmed);
      if (res.success && res.data?.user) {
        updateAuthUser(res.data.user);
        setEditingEmail(false);
        setOtpSent(false);
        addToast('Email updated! Now tap Send 4-Digit OTP.', 'success');
      }
    } catch (err: any) {
      addToast(err.message || 'Failed to update email', 'error');
    } finally {
      setVerifyLoading(false);
    }
  };

  return (
    <>
    <View style={[styles.container, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
      <View style={styles.left}>
        {canGoBack && !isAuth ? (
          <TouchableOpacity onPress={handleGoBack} style={styles.backButton} activeOpacity={0.7}>
            <Icons.ArrowBack size={24} color={palette.text} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleOpenDrawer}
            style={styles.menuButton}
            activeOpacity={0.7}
          >
            <Icons.Menu size={24} color={palette.text} />
          </TouchableOpacity>
        )}
        <Image source={require('../assets/logo.jpg')} style={styles.logoImage} />
        <Text style={[styles.title, { color: palette.text }]}>{t('appName')}</Text>
      </View>

      {!isAuth && (
        <View style={styles.right}>
          {isAuthenticated && user && (
            !user.isEmailVerified ? (
              <TouchableOpacity
                onPress={openVerifyModal}
                style={styles.verifyPill}
                activeOpacity={0.8}
              >
                <View style={styles.verifyDot} />
                <Text style={styles.verifyPillText}>Verify Email</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.verifiedPill}>
                <Text style={styles.verifiedTick}>✓</Text>
                <Text style={styles.verifiedPillText}>Verified</Text>
              </View>
            )
          )}
          <TouchableOpacity
            onPress={toggleTheme}
            style={styles.iconButton}
            accessibilityLabel="Toggle dark mode"
          >
            {isDark ? (
              <Icons.Sun size={22} color="#FBBF24" />
            ) : (
              <Icons.Moon size={22} color={palette.text} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.iconButton}
            accessibilityLabel="Notifications"
          >
            <Icons.Notifications size={22} color={palette.text} />
          </TouchableOpacity>
        </View>
      )}
    </View>

    <Modal
      visible={verifyModalOpen}
      transparent
      animationType="fade"
      onRequestClose={() => setVerifyModalOpen(false)}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <View>
              <Text style={styles.modalTitle}>Verify Email</Text>
              <Text style={styles.modalSubtitle}>Secure your account with a 4-digit OTP</Text>
            </View>
            <TouchableOpacity onPress={() => setVerifyModalOpen(false)} style={styles.modalClose}>
              <Text style={styles.modalCloseText}>✕</Text>
            </TouchableOpacity>
          </View>

          {editingEmail ? (
            <View style={styles.modalBody}>
              <TextInput
                style={styles.modalInput}
                value={newEmail}
                onChangeText={setNewEmail}
                placeholder="your.email@example.com"
                placeholderTextColor={colors.gray400}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalPrimaryBtn, { flex: 1 }]}
                  onPress={handleChangeEmail}
                  disabled={verifyLoading}
                >
                  {verifyLoading ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={styles.modalPrimaryBtnText}>Save Email</Text>
                  )}
                </TouchableOpacity>
                {!!user?.email && (
                  <TouchableOpacity
                    style={styles.modalSecondaryBtn}
                    onPress={() => setEditingEmail(false)}
                  >
                    <Text style={styles.modalSecondaryBtnText}>Cancel</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          ) : otpSent ? (
            <View style={styles.modalBody}>
              <TextInput
                style={[styles.modalInput, styles.modalOtpInput]}
                value={otp}
                onChangeText={(text) => setOtp(text.replace(/\D/g, '').slice(0, 4))}
                placeholder="0000"
                placeholderTextColor={colors.gray400}
                keyboardType="number-pad"
                maxLength={4}
              />
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleVerifyOtp}
                disabled={verifyLoading}
              >
                {verifyLoading ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.modalPrimaryBtnText}>Verify 4-Digit OTP</Text>
                )}
              </TouchableOpacity>
              <View style={styles.modalFooterLinks}>
                <TouchableOpacity
                  onPress={() => {
                    setOtpSent(false);
                    setNewEmail(user?.email || '');
                    setEditingEmail(true);
                  }}
                >
                  <Text style={styles.modalLinkMuted}>Change Email</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={handleSendOtp} disabled={verifyLoading}>
                  <Text style={styles.modalLinkPrimary}>Resend OTP</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <View style={styles.modalBody}>
              <Text style={styles.modalDesc}>
                We will send a 4-digit verification code to your registered email address.
              </Text>
              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={[styles.modalPrimaryBtn, { flex: 1 }]}
                  onPress={handleSendOtp}
                  disabled={verifyLoading}
                >
                  {verifyLoading ? (
                    <ActivityIndicator size="small" color={colors.white} />
                  ) : (
                    <Text style={styles.modalPrimaryBtnText}>Send 4-Digit OTP</Text>
                  )}
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalSecondaryBtn}
                  onPress={() => {
                    setNewEmail(user?.email || '');
                    setEditingEmail(true);
                  }}
                >
                  <Text style={styles.modalSecondaryBtnText}>Change Email</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    ...(Platform.OS === 'android' ? elevation[2] : {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.divider,
    }),
    ...(Platform.OS === 'ios' && {
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.1,
      shadowRadius: 2,
    }),
    minHeight: 52,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backButton: {
    marginRight: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: 20,
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuButton: {
    marginRight: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: 20,
    minWidth: 40,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(148, 163, 184, 0.25)',
  },
  title: {
    marginLeft: 10,
    fontSize: 18,
    letterSpacing: -0.4,
    color: colors.onSurface,
    flex: 1,
    fontWeight: '800',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 17,
  },
  verifyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  verifyDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#F59E0B',
  },
  verifyPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  verifiedTick: {
    fontSize: 11,
    fontWeight: '700',
    color: '#059669',
  },
  verifiedPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: colors.white,
    borderRadius: 16,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gray900,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.gray500,
    marginTop: 2,
  },
  modalClose: {
    padding: 4,
  },
  modalCloseText: {
    fontSize: 16,
    color: colors.gray500,
  },
  modalBody: {
    gap: 12,
  },
  modalDesc: {
    fontSize: 13,
    color: colors.gray600,
    lineHeight: 19,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.gray900,
  },
  modalOtpInput: {
    textAlign: 'center',
    letterSpacing: 10,
    fontSize: 18,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  modalPrimaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  modalSecondaryBtn: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: 10,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSecondaryBtnText: {
    color: colors.gray700,
    fontSize: 13,
    fontWeight: '600',
  },
  modalFooterLinks: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2,
  },
  modalLinkMuted: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.gray600,
  },
  modalLinkPrimary: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
});

export default AppHeader;
