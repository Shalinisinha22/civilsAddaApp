import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text, View, StyleSheet } from 'react-native';
import HomeScreen from '@screens/home/HomeScreen';
import DashboardScreen from '@screens/dashboard/DashboardScreen';
import TestsScreen from '@screens/tests/TestsScreen';
import StudyMaterialsScreen from '@screens/studyMaterial/StudyMaterialsScreen';
import MyPurchasesScreen from '@screens/dashboard/MyPurchasesScreen';
import AttemptsScreen from '@screens/dashboard/AttemptsScreen';
import { colors } from '@theme/colors';
import { useTheme } from '@contexts/ThemeContext';
import { Icons } from '@components/Icons';
import { useTranslation } from 'react-i18next';
import { TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();

// Icon component for tab bar
const TabIcon: React.FC<{ name: string; focused: boolean; color: string }> = ({
  name,
  focused,
  color,
}) => {
  const getIcon = () => {
    switch (name) {
      case 'Home':
        return <Icons.Home size={24} color={color} />;
      case 'Tests':
        return <Icons.Inventory size={24} color={color} />;
      case 'StudyMaterials':
        return <Icons.Document size={24} color={color} />;
      case 'MyPurchases':
        return <Icons.Bookmark size={24} color={color} />;
      case 'Attempts':
        return <Icons.Attempts size={24} color={color} />;
      case 'Dashboard':
        return <Icons.Dashboard size={24} color={color} />;
      default:
        return <Icons.Book size={24} color={color} />;
    }
  };

  return <View style={styles.iconContainer}>{getIcon()}</View>;
};

const MainTabs: React.FC = () => {
  const { t } = useTranslation();
  const { palette } = useTheme();

  return (
    <Tab.Navigator backBehavior="history"
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textSecondary,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 64,
          paddingBottom: 10,
          paddingTop: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.04,
          shadowRadius: 8,
          elevation: 6,
        },
        tabBarIcon: ({ focused, color }) => (
          <TabIcon name={route.name} focused={focused} color={color} />
        ),
        tabBarLabel: ({ color, focused }) => (
          <Text style={{ color, fontSize: 11, fontWeight: focused ? '700' : '500', letterSpacing: 0.1 }}>
            {route.name === 'Home'
              ? 'Home'
              : route.name === 'Tests'
              ? 'Packages'
              : route.name === 'StudyMaterials'
              ? 'Study PDF'
              : route.name === 'MyPurchases'
              ? 'Purchases'
              : route.name === 'Attempts'
              ? t('attempts')
              : t('dashboard')}
          </Text>
        ),
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Tests" component={TestsScreen} />
      <Tab.Screen name="StudyMaterials" component={StudyMaterialsScreen} />
      <Tab.Screen name="MyPurchases" component={MyPurchasesScreen} />
      <Tab.Screen name="Attempts" component={AttemptsScreen} />
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
    </Tab.Navigator>
  );
};

const styles = StyleSheet.create({
  iconContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default MainTabs;



