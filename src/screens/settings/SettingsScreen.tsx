import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { useAuth } from '@contexts/AuthContext';
import { useToast } from '@contexts/ToastContext';
import { useTheme } from '@contexts/ThemeContext';
import { colors } from '@theme/colors';
import { Icons } from '@components/Icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';

const SettingsScreen: React.FC = () => {
  const { user, logout, updateProfile } = useAuth();
  const { addToast } = useToast();
  const { isDark, palette, setMode } = useTheme();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saving, setSaving] = useState(false);
  const { t, i18n } = useTranslation();
  const [language, setLanguage] = useState<'en' | 'hi'>('en');

  useEffect(() => {
    const loadLanguage = async () => {
      try {
        const stored = await AsyncStorage.getItem('appLanguage');
        if (stored === 'en' || stored === 'hi') {
          setLanguage(stored);
        } else {
          setLanguage((i18n.language as 'en' | 'hi') || 'en');
        }
      } catch {
        // ignore storage errors and keep default
      }
    };
    loadLanguage();
  }, [i18n.language]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setEmail(user.email || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const handleLanguageChange = async (lng: 'en' | 'hi') => {
    setLanguage(lng);
    try {
      await i18n.changeLanguage(lng);
      await AsyncStorage.setItem('appLanguage', lng);
      addToast(t('language') + ' ' + (lng === 'en' ? t('english') : t('hindi')), 'success');
    } catch {
      addToast('Failed to change language', 'error');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      addToast(t('nameCannotBeEmpty') || 'Name cannot be empty', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
      });
      addToast(t('profileUpdated') || 'Profile updated successfully!', 'success');
    } catch (err: any) {
      addToast(err.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <ScrollView style={[styles.root, { backgroundColor: palette.background }]} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: palette.text }]}>Profile</Text>
        <Text style={[styles.subtitle, { color: palette.textSecondary }]}>
          Manage your profile details and preferences
        </Text>
      </View>

      <View style={styles.section}>
        {/* Appearance (Light / Dark Mode) */}
        <View style={[styles.sectionCard, { backgroundColor: palette.card, borderColor: palette.border, paddingBottom: 14 }]}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>Appearance</Text>
          <View style={styles.languageRow}>
            <TouchableOpacity
              style={[
                styles.languageButton,
                { borderColor: palette.border },
                !isDark && styles.languageButtonActive,
              ]}
              onPress={() => setMode('light')}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icons.Sun size={18} color={!isDark ? colors.white : palette.textSecondary} />
                <Text
                  style={[
                    styles.languageButtonText,
                    { color: palette.textSecondary },
                    !isDark && styles.languageButtonTextActive,
                  ]}
                >
                  Light Mode
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.languageButton,
                { borderColor: palette.border },
                isDark && styles.languageButtonActive,
              ]}
              onPress={() => setMode('dark')}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icons.Moon size={18} color={isDark ? colors.white : palette.textSecondary} />
                <Text
                  style={[
                    styles.languageButtonText,
                    { color: palette.textSecondary },
                    isDark && styles.languageButtonTextActive,
                  ]}
                >
                  Dark Mode
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Profile Settings */}
        <View style={[styles.sectionCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>
            {t('profileInformation') || 'Profile Information'}
          </Text>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>{t('fullName') || 'Full Name'}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text }]}
              value={name}
              onChangeText={setName}
              placeholder={t('enterYourName') || 'Enter your name'}
              placeholderTextColor={palette.textSecondary}
            />
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>{t('emailAddress') || 'Email Address'}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text }]}
              value={email}
              onChangeText={setEmail}
              placeholder={t('emailPlaceholder') || 'your.email@example.com'}
              placeholderTextColor={palette.textSecondary}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: palette.textSecondary }]}>{t('phoneNumber') || 'Mobile Number'}</Text>
            <TextInput
              style={[styles.input, { backgroundColor: palette.inputBg, borderColor: palette.border, color: palette.text }]}
              value={phone}
              onChangeText={setPhone}
              placeholder={t('phonePlaceholder') || 'Enter your mobile number'}
              placeholderTextColor={palette.textSecondary}
              keyboardType="phone-pad"
            />
          </View>
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.saveButtonText}>
                Update Profile
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Language Switcher */}
        <View style={[styles.sectionCard, { backgroundColor: palette.card, borderColor: palette.border }]}>
          <Text style={[styles.sectionTitle, { color: palette.text }]}>{t('language')}</Text>
          <View style={styles.languageRow}>
            <TouchableOpacity
              style={[
                styles.languageButton,
                { borderColor: palette.border },
                language === 'en' && styles.languageButtonActive,
              ]}
              onPress={() => handleLanguageChange('en')}
            >
              <Text
                style={[
                  styles.languageButtonText,
                  { color: palette.textSecondary },
                  language === 'en' && styles.languageButtonTextActive,
                ]}
              >
                {t('english')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.languageButton,
                { borderColor: palette.border },
                language === 'hi' && styles.languageButtonActive,
              ]}
              onPress={() => handleLanguageChange('hi')}
            >
              <Text
                style={[
                  styles.languageButtonText,
                  { color: palette.textSecondary },
                  language === 'hi' && styles.languageButtonTextActive,
                ]}
              >
                {t('hindi')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout */}
        <TouchableOpacity style={[styles.logoutButton, { backgroundColor: palette.card, borderColor: palette.danger }]} onPress={handleLogout}>
          <Icons.Logout size={20} color={palette.danger} />
          <Text style={[styles.logoutButtonText, { color: palette.danger }]}>{t('logout')}</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  content: {
    padding: 16,
  },
  header: {
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.gray600,
  },
  section: {
    gap: 14,
  },
  sectionCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.gray200,
    padding: 16,
    paddingBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.gray900,
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  formGroup: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.gray700,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.gray900,
    backgroundColor: colors.white,
    minHeight: 48,
  },
  saveButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
    minHeight: 48,
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 2,
  },
  saveButtonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    minHeight: 50,
    marginTop: 4,
  },
  logoutButtonText: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  languageRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  languageButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.gray300,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    minHeight: 46,
    justifyContent: 'center',
  },
  languageButtonActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  languageButtonText: {
    fontSize: 14,
    color: colors.gray700,
    fontWeight: '600',
  },
  languageButtonTextActive: {
    color: colors.white,
  },
});

export default SettingsScreen;
