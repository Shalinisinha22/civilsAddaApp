// Navigation type definitions for the entire app

export type RootStackParamList = {
  Login: undefined;
  App: undefined;
};

export type TabParamList = {
  Home: undefined;
  Tests: { seriesId?: string; seriesName?: string } | undefined;
  StudyMaterials: undefined;
  MyPurchases: undefined;
  Attempts: undefined;
  Dashboard: undefined;
};

export type StackParamList = {
  TestDetail: { testId: string };
  TestAttempt: { testId: string; attemptId: string };
  Settings: undefined;
  Checkout: undefined;
  PaymentSuccess: { order_id: string };
  PaymentFailure: undefined;
  PackageDetail: { packageId: string; packageName?: string };
  CategoryTests: { packageId: string; categoryName: string; packageName?: string };
  Notifications: undefined;
  PdfViewer: { url: string; title?: string; fileName?: string };
  StudyMaterials: undefined;
};

// Drawer routes (must match DrawerParamList in AppDrawer)
export type DrawerParamList = {
  HomeTabs: undefined;
  MyTests: undefined;
  StudyMaterials: undefined;
  MyPurchases: undefined;
  Performance: undefined;
  Settings: undefined;
};

// Combined navigation types
export type AppNavigationParamList = RootStackParamList & TabParamList & StackParamList & DrawerParamList;

declare global {
  namespace ReactNavigation {
    interface RootParamList extends AppNavigationParamList {}
  }
}

