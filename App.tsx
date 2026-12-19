import React, { useEffect, useRef, useState } from 'react';
import { StatusBar, StyleSheet, View, ActivityIndicator } from 'react-native';
import { disableSystemFontScaling } from '@utils/fontScaling';

disableSystemFontScaling();
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { NavigationContainer, NavigationContainerRef, DefaultTheme, DarkTheme } from '@react-navigation/native';
import RootNavigator from '@navigation/RootNavigator';
import { AuthProvider, useAuth } from '@contexts/AuthContext';
import { ToastProvider } from '@contexts/ToastContext';
import { CartProvider } from '@contexts/CartContext';
import { ThemeProvider, useTheme } from '@contexts/ThemeContext';
import AppHeader from '@components/AppHeader';
import './src/i18n';
import { colors } from '@theme/colors';
import {
  initNotifications,
  setTestNavigator,
  getPendingTestId,
  clearPendingTestId,
} from '@services/notificationService';

const AppContent: React.FC = () => {
  const { loading, isAuthenticated } = useAuth();
  const { isDark, palette } = useTheme();
  const navigationRef = useRef<NavigationContainerRef<any>>(null);
  const [routeName, setRouteName] = useState<string | null>(null);

  useEffect(() => {
    initNotifications();
  }, []);

  useEffect(() => {
    setTestNavigator((testId) => {
      navigationRef.current?.navigate('TestDetail', { testId });
    });
    return () => setTestNavigator(null);
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      const pendingTestId = getPendingTestId();
      if (pendingTestId) {
        clearPendingTestId();
        navigationRef.current?.navigate('TestDetail', { testId: pendingTestId });
      }
    }
  }, [isAuthenticated]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer
      ref={navigationRef}
      theme={isDark ? DarkTheme : DefaultTheme}
      onReady={() => {
        const currentRoute = navigationRef.current?.getCurrentRoute();
        setRouteName(currentRoute?.name || null);
      }}
      onStateChange={() => {
        const currentRoute = navigationRef.current?.getCurrentRoute();
        setRouteName(currentRoute?.name || null);
      }}
    >
      <SafeAreaView style={[styles.root, { backgroundColor: palette.background }]} edges={['top', 'left', 'right']}>
        <StatusBar
          barStyle={isDark ? 'light-content' : 'dark-content'}
          backgroundColor={palette.surface}
        />
        {routeName && routeName !== 'Login' && <AppHeader routeName={routeName} />}

        <SafeAreaView style={[styles.content, { backgroundColor: palette.background }]} edges={['bottom', 'left', 'right']}>
          <RootNavigator />
        </SafeAreaView>
      </SafeAreaView>
    </NavigationContainer>
  );
};

function App(): JSX.Element {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ToastProvider>
            <CartProvider>
              <AuthProvider>
                <AppContent />
              </AuthProvider>
            </CartProvider>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.gray50,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.gray50,
  },
});

export default App;
