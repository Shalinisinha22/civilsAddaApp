import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useTheme } from '@contexts/ThemeContext';
import { useNavigation } from '@react-navigation/native';
import { colors } from '@theme/colors';
import { Icons } from '@components/Icons';
import { useTranslation } from 'react-i18next';

const LoginScreen: React.FC = () => {
  const [loading, setLoading] = useState(false);

  const { googleSignIn, isAuthenticated, loading: authLoading } = useAuth();
  const { addToast } = useToast();
  const { palette, isDark } = useTheme();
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
      <View style={[styles.loadingContainer, { backgroundColor: palette.background }]}>
        <ActivityIndicator size="large" color={palette.primary} />
        <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
          {isAuthenticated ? t('redirecting') || 'Redirecting...' : t('loading') || 'Loading...'}
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={[styles.root, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.container}>
        <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <View style={styles.header}>
            <View style={[styles.logoFrame, { borderColor: palette.border, backgroundColor: isDark ? palette.surface : '#FFFFFF' }]}>
              <Image source={require('../../assets/logo.jpg')} style={styles.logo} resizeMode="contain" />
            </View>
            <Text style={[styles.brandName, { color: palette.text }]}>Civils Adda</Text>
            <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
              Your UPSC & Civil Services Exam Companion
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.googleButton,
              isDark && { backgroundColor: palette.surface, borderColor: palette.border },
              loading && { opacity: 0.65 },
            ]}
            onPress={handleGoogleSignIn}
            disabled={loading}
            activeOpacity={0.85}
          >
            <View style={[styles.googleLogoWrap, isDark && { backgroundColor: palette.card }]}>
              <Icons.Google size={20} color="#4285F4" />
            </View>
            <Text style={[styles.googleButtonText, { color: palette.text }]}>
              {loading
                ? t('signingIn') || 'Signing in...'
                : t('continueWithGoogle') || 'Sign in with Google'}
            </Text>
          </TouchableOpacity>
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
    borderRadius: 28,
    paddingVertical: 40,
    paddingHorizontal: 24,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.gray200,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 24,
    elevation: 6,
  },
  header: {
    marginBottom: 32,
    alignItems: 'center',
  },
  logoFrame: {
    width: 104,
    height: 104,
    borderRadius: 26,
    padding: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 2,
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
  },
  brandName: {
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: colors.gray500,
    textAlign: 'center',
    lineHeight: 20,
    fontWeight: '500',
    paddingHorizontal: 8,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 12,
    minHeight: 56,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  googleLogoWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonText: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
});

export default LoginScreen;
