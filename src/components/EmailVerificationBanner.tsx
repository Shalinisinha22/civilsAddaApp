import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { api } from '@api/api';
import { colors } from '@theme/colors';

const EmailVerificationBanner: React.FC = () => {
  const { user, isAuthenticated, updateAuthUser } = useAuth();
  const { addToast } = useToast();

  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isAuthenticated || !user) {
    return null;
  }

  // Verified state: show green tick badge
  if (user.isEmailVerified && user.email) {
    return (
      <View style={styles.verifiedCard}>
        <View style={styles.verifiedRow}>
          <View style={styles.greenTickCircle}>
            <Text style={styles.greenTickText}>✓</Text>
          </View>
          <Text style={styles.verifiedEmail} numberOfLines={1}>
            {user.email}
          </Text>
          <View style={styles.verifiedBadge}>
            <Text style={styles.verifiedBadgeText}>Verified</Text>
          </View>
        </View>
      </View>
    );
  }

  const handleSendOtp = async () => {
    if (!user.email) {
      setEditingEmail(true);
      addToast('Please add your email address first', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.auth.sendEmailVerificationOtp();
      addToast(res.message || '4-digit verification code sent to your email', 'success');
      setOtpSent(true);
      setOtp('');
    } catch (err: any) {
      addToast(err.message || 'Failed to send verification code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    const cleanOtp = otp.trim();
    if (!/^\d{4}$/.test(cleanOtp)) {
      addToast('Please enter the 4-digit verification code', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.auth.verifyEmailVerificationOtp(cleanOtp);
      if (res.success && res.data?.user) {
        updateAuthUser(res.data.user);
        setOtpSent(false);
        setEditingEmail(false);
        addToast(res.message || 'Email verified successfully!', 'success');
      }
    } catch (err: any) {
      addToast(err.message || 'Invalid or expired verification code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleChangeEmail = async () => {
    const trimmed = newEmail.trim().toLowerCase();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      addToast('Please enter a valid email address', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.auth.changeUnverifiedEmail(trimmed);
      if (res.success && res.data?.user) {
        updateAuthUser(res.data.user);
        setEditingEmail(false);
        setOtpSent(false);
        setNewEmail('');
        addToast(res.message || 'Email updated! Now tap Verify Email.', 'success');
      }
    } catch (err: any) {
      addToast(err.message || 'Failed to update email', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.unverifiedCard}>
      <Text style={styles.title}>Verify Your Email Address</Text>
      <Text style={styles.subtitle}>
        {user.email
          ? `Current email: ${user.email} — verify with a 4-digit OTP.`
          : 'No email added yet. Add and verify your email with a 4-digit OTP.'}
      </Text>

      {!editingEmail && !otpSent && (
        <View style={styles.actionsRow}>
          {!!user.email && (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleSendOtp}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Verify Email</Text>
              )}
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.secondaryButton}
            onPress={() => {
              setNewEmail(user.email || '');
              setEditingEmail(true);
            }}
            disabled={loading}
          >
            <Text style={styles.secondaryButtonText}>
              {user.email ? 'Change Email' : 'Add Email'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {editingEmail && (
        <View style={styles.formBlock}>
          <TextInput
            style={styles.input}
            value={newEmail}
            onChangeText={setNewEmail}
            placeholder="Enter your correct email address"
            placeholderTextColor={colors.gray400}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleChangeEmail}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? 'Saving...' : 'Save Email'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => setEditingEmail(false)}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {otpSent && !editingEmail && (
        <View style={styles.formBlock}>
          <TextInput
            style={[styles.input, styles.otpInput]}
            value={otp}
            onChangeText={(text) => setOtp(text.replace(/\D/g, '').slice(0, 4))}
            placeholder="0000"
            placeholderTextColor={colors.gray400}
            keyboardType="number-pad"
            maxLength={4}
          />
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handleVerifyOtp}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? 'Verifying...' : 'Verify 4-Digit OTP'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleSendOtp} disabled={loading}>
              <Text style={styles.linkText}>Resend OTP</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setOtpSent(false);
                setNewEmail(user.email || '');
                setEditingEmail(true);
              }}
            >
              <Text style={styles.linkText}>Change Email</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  verifiedCard: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  verifiedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  greenTickCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greenTickText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  verifiedEmail: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#065F46',
  },
  verifiedBadge: {
    backgroundColor: '#059669',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  verifiedBadgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  unverifiedCard: {
    marginHorizontal: 16,
    marginTop: 12,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    padding: 14,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: '#78350F',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: '#92400E',
    marginBottom: 10,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  secondaryButton: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#78350F',
    fontSize: 12,
    fontWeight: '600',
  },
  formBlock: {
    gap: 10,
  },
  input: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    color: colors.gray900,
  },
  otpInput: {
    textAlign: 'center',
    letterSpacing: 8,
    fontSize: 16,
    fontWeight: '700',
  },
  linkText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
    paddingHorizontal: 4,
  },
});

export default EmailVerificationBanner;
