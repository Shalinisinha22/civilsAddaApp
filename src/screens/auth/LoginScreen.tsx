import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useNavigation } from '@react-navigation/native';
import { colors } from '@theme/colors';
import { useTranslation } from 'react-i18next';

const LoginScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);

  const { googleSignIn, isAuthenticated, loading: authLoading } = useAuth();
  const { addToast } = useToast();
  const navigation = useNavigation<any>();
  const { t } = useTranslation();

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      navigation.replace('App');
    }
  }, [isAuthenticated, authLoading, navigation]);

  const handleGoogleSignIn = async () => {
    try {
      setLoading(true);
      await googleSignIn();
      addToast('Google Sign-In successful! Redirecting...', 'success');
      setTimeout(() => {
        navigation.replace('App');
      }, 500);
    } catch (error: any) {
      console.error('[LoginScreen] Google Sign-In error:', error);
      addToast(error.message || 'Google Sign-In failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || isAuthenticated) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>
          {isAuthenticated ? t('redirecting') || 'Redirecting...' : t('loading') || 'Loading...'}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>Welcome to Civils Adda</Text>
            <Text style={styles.subtitle}>
              Sign in with your Google account to access mock tests, packages, and your dashboard.
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.googleButton, loading && { opacity: 0.6 }]}
            onPress={handleGoogleSignIn}
            disabled={loading}
            activeOpacity={0.85}
          >
            <Text style={styles.googleIcon}>G</Text>
            <Text style={styles.googleButtonText}>
              {loading
                ? t('signingIn') || 'Signing in...'
                : t('continueWithGoogle') || 'Sign in with Google'}
            </Text>
          </TouchableOpacity>

          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Quick &amp; Easy Access</Text>
            <View style={styles.infoList}>
              <Text style={styles.infoItem}>• Instant sign-in — no registration form needed</Text>
              <Text style={styles.infoItem}>• Add your mobile number &amp; details anytime in Profile</Text>
              <Text style={styles.infoItem}>• Access purchased packages and track your scores</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.gray50,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.gray600,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
  },
  container: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  header: {
    marginBottom: 24,
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.gray900,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray500,
    textAlign: 'center',
    lineHeight: 20,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1.5,
    borderColor: colors.gray300,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
    minHeight: 50,
  },
  googleIcon: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#4285F4',
  },
  googleButtonText: {
    color: colors.gray800,
    fontSize: 15,
    fontWeight: '600',
  },
  infoCard: {
    marginTop: 24,
    padding: 16,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  infoTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 8,
  },
  infoList: {
    gap: 6,
  },
  infoItem: {
    fontSize: 12,
    color: '#1E3A8A',
    lineHeight: 18,
  },
});

export default LoginScreen;
