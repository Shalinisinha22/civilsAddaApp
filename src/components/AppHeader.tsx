import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Platform, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DrawerActions } from '@react-navigation/native';
import { colors, elevation, typography, spacing } from '@theme/colors';
import { useTheme } from '@contexts/ThemeContext';
import { useTranslation } from 'react-i18next';

type AppHeaderProps = {
  routeName: string | null;
};

const AppHeader: React.FC<AppHeaderProps> = ({ routeName }) => {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const { isDark, palette, toggleTheme } = useTheme();

  // Safely check if can go back
  let canGoBack = false;
  try {
    canGoBack = navigation.canGoBack();
  } catch {
    canGoBack = false;
  }

  const isAuth = routeName === 'Login';

  // Open drawer using DrawerActions
  const handleOpenDrawer = () => {
    try {
      // Use DrawerActions to open drawer - this works from anywhere in the navigation tree
      navigation.dispatch(DrawerActions.openDrawer());
    } catch (error) {
      console.error('Error opening drawer:', error);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
      <View style={styles.left}>
        {canGoBack && !isAuth ? (
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Text style={[styles.backText, { color: palette.text }]}>{'‹'}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            onPress={handleOpenDrawer}
            style={styles.menuButton}
          >
            <Text style={[styles.menuIcon, { color: palette.text }]}>☰</Text>
          </TouchableOpacity>
        )}
        <Image source={require('../assets/logo.jpg')} style={styles.logoImage} />
        <Text style={[styles.title, { color: palette.text }]}>{t('appName')}</Text>
      </View>

      {!isAuth && (
        <View style={styles.right}>
          <TouchableOpacity
            onPress={toggleTheme}
            style={styles.iconButton}
            accessibilityLabel="Toggle dark mode"
          >
            <Text style={styles.iconText}>{isDark ? '☀️' : '🌙'}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('Notifications')}
            style={styles.iconButton}
            accessibilityLabel="Notifications"
          >
            <Text style={styles.iconText}>🔔</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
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
  backText: {
    fontSize: 26,
    color: colors.onSurface,
    fontWeight: '300',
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
  menuIcon: {
    fontSize: 22,
    color: colors.onSurface,
    fontWeight: '300',
  },
  logoImage: {
    width: 36,
    height: 36,
    borderRadius: 10,
  },
  title: {
    marginLeft: spacing.sm,
    ...typography.titleMedium,
    color: colors.onSurface,
    flex: 1,
    fontWeight: '700',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconText: {
    fontSize: 18,
  },
});

export default AppHeader;



