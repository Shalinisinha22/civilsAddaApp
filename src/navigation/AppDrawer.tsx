import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { createDrawerNavigator, DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import MainTabs from '@navigation/MainTabs';
import TestsScreen from '@screens/tests/TestsScreen';
import StudyMaterialsScreen from '@screens/studyMaterial/StudyMaterialsScreen';
import MyPurchasesScreen from '@screens/dashboard/MyPurchasesScreen';
import PerformanceScreen from '@screens/dashboard/PerformanceScreen';
import SettingsScreen from '@screens/settings/SettingsScreen';
import { useNavigation, DrawerActions } from '@react-navigation/native';
import { useAuth } from '@contexts/AuthContext';
import { useTheme } from '@contexts/ThemeContext';
import { colors } from '@theme/colors';
import { Icons } from '@components/Icons';
import { useTranslation } from 'react-i18next';
import type { DrawerParamList } from '@navigation/types';

const Drawer = createDrawerNavigator<DrawerParamList>();

const menuItems = [
  { route: 'HomeTabs', label: 'Overview', icon: Icons.Dashboard },
  { route: 'MyTests', label: 'Packages', icon: Icons.Book },
  { route: 'StudyMaterials', label: 'Study Material', icon: Icons.Document },
  { route: 'MyPurchases', label: 'My Purchases', icon: Icons.Bookmark },
  { route: 'Performance', label: 'Performance', icon: Icons.Statistics },
  { route: 'Settings', label: 'Profile', icon: Icons.Person },
];

const CustomDrawerContent = (props: any) => {
  const { user, logout } = useAuth();
  const { palette, isDark } = useTheme();
  const navigation = useNavigation<any>();
  const { t } = useTranslation();

  const handleLogout = () => {
    logout();
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  const initials = user?.name
    ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <View style={[styles.container, { backgroundColor: palette.surface }]}>
      <View style={[styles.header, { backgroundColor: palette.surface, borderBottomColor: palette.border }]}>
        <View style={styles.headerBg} />
        <View style={styles.headerContent}>
          <View style={styles.headerTop}>
            <Image source={require('../assets/logo.jpg')} style={styles.logoImage} />
            <Text style={[styles.appName, { color: palette.text }]}>{t('appName')}</Text>
            <TouchableOpacity onPress={() => navigation.dispatch(DrawerActions.closeDrawer())} style={[styles.closeBtn, { backgroundColor: isDark ? palette.card : colors.gray100 }]}>
              <Icons.Close size={18} color={palette.textSecondary} />
            </TouchableOpacity>
          </View>
          <View style={styles.userSection}>
            <View style={[styles.avatar, { backgroundColor: palette.primary }]}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { color: palette.text }]} numberOfLines={1}>{user?.name || 'User'}</Text>
              <Text style={[styles.userEmail, { color: palette.textSecondary }]} numberOfLines={1}>{user?.email || ''}</Text>
            </View>
          </View>
        </View>
      </View>

      <DrawerContentScrollView {...props} style={styles.scrollView} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.menuSection}>
          {menuItems.map((item, index) => {
            const isFocused = props.state.index === index;
            const IconComp = item.icon;
            return (
              <TouchableOpacity
                key={item.route}
                activeOpacity={0.7}
                onPress={() => {
                  if (props.state.index !== index || props.state.routeNames[index] !== item.route) {
                    props.navigation.navigate(item.route);
                  } else {
                    navigation.dispatch(DrawerActions.closeDrawer());
                  }
                }}
                style={[
                  styles.menuItem,
                  isFocused && [styles.menuItemActive, { backgroundColor: palette.primaryContainer }],
                ]}
              >
                <View style={[styles.menuIconWrap, { backgroundColor: isDark ? palette.background : colors.gray100 }, isFocused && { backgroundColor: palette.primary }]}>
                  <IconComp size={22} color={isFocused ? colors.white : palette.textSecondary} />
                </View>
                <Text style={[styles.menuLabel, { color: palette.text }, isFocused && { color: isDark ? '#93C5FD' : palette.primary, fontWeight: '700' }]}>
                  {item.label}
                </Text>
                {isFocused && <View style={[styles.activeDot, { backgroundColor: palette.primary }]} />}
              </TouchableOpacity>
            );
          })}
        </View>
      </DrawerContentScrollView>

      <View style={[styles.footer, { borderTopColor: palette.border }]}>
        <TouchableOpacity style={[styles.logoutButton, { backgroundColor: isDark ? palette.card : '#FEF2F2', borderColor: palette.danger }]} onPress={handleLogout} activeOpacity={0.7}>
          <View style={styles.logoutIconWrap}>
            <Icons.Logout size={20} color={palette.danger} />
          </View>
          <Text style={[styles.logoutText, { color: palette.danger }]}>{t('logout')}</Text>
        </TouchableOpacity>
        <Text style={[styles.versionText, { color: palette.textSecondary }]}>v1.0.0</Text>
      </View>
    </View>
  );
};

const AppDrawer: React.FC = () => {
  const { palette } = useTheme();
  return (
    <Drawer.Navigator backBehavior="history"
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        drawerStyle: {
          backgroundColor: palette.surface,
          width: 300,
        },
        drawerType: 'front',
        overlayColor: 'rgba(0, 0, 0, 0.5)',
        swipeEnabled: true,
        swipeEdgeWidth: 50,
      }}
    >
      {menuItems.map((item) => (
        <Drawer.Screen
          key={item.route}
          name={item.route as keyof DrawerParamList}
          component={
            item.route === 'HomeTabs' ? MainTabs :
            item.route === 'MyTests' ? TestsScreen :
            item.route === 'StudyMaterials' ? StudyMaterialsScreen :
            item.route === 'MyPurchases' ? MyPurchasesScreen :
            item.route === 'Performance' ? PerformanceScreen :
            SettingsScreen
          }
        />
      ))}
    </Drawer.Navigator>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
  },
  header: {
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray200,
  },
  headerBg: {
    display: 'none',
  },
  headerContent: {
    paddingTop: 14,
    paddingBottom: 16,
    paddingHorizontal: 20,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  logoImage: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  appName: {
    fontSize: 17,
    fontWeight: 'bold',
    color: colors.gray900,
    marginLeft: 10,
    flex: 1,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.gray100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryLight || '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  userInfo: {
    marginLeft: 12,
    flex: 1,
  },
  userName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.gray900,
  },
  userEmail: {
    fontSize: 12,
    color: colors.gray500,
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 8,
  },
  menuSection: {
    gap: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginHorizontal: 10,
    borderRadius: 12,
    position: 'relative',
  },
  menuItemActive: {
    backgroundColor: '#E3F2FD',
  },
  menuIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.gray100,
  },
  menuIconWrapActive: {
    backgroundColor: colors.primary,
  },
  menuLabel: {
    fontSize: 15,
    fontWeight: '500',
    color: colors.gray700,
    marginLeft: 12,
    flex: 1,
  },
  menuLabelActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  footer: {
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
    paddingHorizontal: 14,
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 32 : 20,
    alignItems: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 16,
    gap: 12,
    width: '100%',
  },
  logoutIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FECACA',
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.danger,
  },
  versionText: {
    fontSize: 11,
    color: colors.gray400,
    marginTop: 10,
  },
});

export default AppDrawer;
