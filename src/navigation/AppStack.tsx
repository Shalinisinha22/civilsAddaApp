import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import AppDrawer from './AppDrawer';
import TestDetailScreen from '@screens/tests/TestDetailScreen';
import TestAttemptScreen from '@screens/tests/TestAttemptScreen';
import CheckoutScreen from '@screens/cart/CheckoutScreen';
import PaymentSuccessScreen from '@screens/payment/PaymentSuccessScreen';
import PaymentFailureScreen from '@screens/payment/PaymentFailureScreen';
import PackageDetailScreen from '@screens/tests/PackageDetailScreen';
import CategoryTestsScreen from '@screens/tests/CategoryTestsScreen';
import NotificationsScreen from '@screens/notifications/NotificationsScreen';
import PdfViewerScreen from '@screens/pdf/PdfViewerScreen';
import StudyMaterialsScreen from '@screens/studyMaterial/StudyMaterialsScreen';
import { StackParamList } from './types';

const Stack = createNativeStackNavigator<StackParamList & { MainDrawer: undefined }>();

const AppStack: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <Stack.Screen name="MainDrawer" component={AppDrawer} />
      <Stack.Screen name="TestDetail" component={TestDetailScreen} />
      <Stack.Screen name="TestAttempt" component={TestAttemptScreen} />
      <Stack.Screen name="Checkout" component={CheckoutScreen} />
      <Stack.Screen name="PaymentSuccess" component={PaymentSuccessScreen} />
      <Stack.Screen name="PaymentFailure" component={PaymentFailureScreen} />
      <Stack.Screen name="PackageDetail" component={PackageDetailScreen} />
      <Stack.Screen name="CategoryTests" component={CategoryTestsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="PdfViewer" component={PdfViewerScreen} />
      <Stack.Screen name="StudyMaterials" component={StudyMaterialsScreen} />
    </Stack.Navigator>
  );
};

export default AppStack;

