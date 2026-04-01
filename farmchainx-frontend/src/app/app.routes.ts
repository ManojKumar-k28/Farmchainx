import { Routes } from '@angular/router';
import { AuthGuard } from './core/guards/auth.guard';

/* =======================
   APP ROUTES
======================= */
export const routes: Routes = [

  /* =======================
     PUBLIC ROUTES
  ======================= */
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./home/home.component')
        .then(m => m.HomeComponent)
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./auth/login.component')
        .then(m => m.LoginComponent)
  },
  {
    path: 'signin',
    redirectTo: 'login'
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./auth/register.component')
        .then(m => m.RegisterComponent)
  },
  {
    path: 'signup',
    redirectTo: 'register'
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./auth/forgot-password.component')
        .then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./auth/reset-password.component')
        .then(m => m.ResetPasswordComponent)
  },
  {
    path: 'marketplace',
    loadComponent: () =>
      import('./features/marketplace/marketplace.component')
        .then(m => m.MarketplaceComponent)
  },
  {
    path: 'about',
    loadComponent: () =>
      import('./pages/about.component')
        .then(m => m.AboutComponent)
  },
  {
    path: 'inventory',
    loadComponent: () =>
      import('./features/inventory-dashboard/inventory-dashboard.component')
        .then(m => m.InventoryDashboardComponent)
  },

  /* =======================
     PROFILE ROUTE
  ======================= */
  {
    path: 'profile',
    canActivate: [AuthGuard],
    loadComponent: () =>
      import('./pages/profile.component')
        .then(m => m.ProfileComponent)
  },

  /* =======================
     TRACEABILITY
  ======================= */
  {
    path: 'trace/:batchId',
    loadComponent: () =>
      import('./features/traceability/traceability.component')
        .then(m => m.TraceabilityComponent)
  },

  /* =======================
     SUPPORT & LEGAL
  ======================= */
  {
    path: 'help-center',
    loadComponent: () =>
      import('./pages/help-center/help-center.component')
        .then(m => m.HelpCenterComponent)
  },
  {
    path: 'privacy-policy',
    loadComponent: () =>
      import('./pages/legal/privacy-policy.component')
        .then(m => m.PrivacyPolicyComponent)
  },
  {
    path: 'terms-conditions',
    loadComponent: () =>
      import('./pages/legal/terms-conditions.component')
        .then(m => m.TermsConditionsComponent)
  },

  /* =======================
     FARMER ROUTES
  ======================= */
  {
    path: 'farmer',
    canActivate: [AuthGuard],
    data: { roles: ['FARMER'] },
    loadComponent: () =>
      import('./pages/dashboard-wrapper/dashboard-wrapper.component')
        .then(m => m.DashboardWrapperComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./farmer/farmer-dashboard/farmer-dashboard.component')
            .then(m => m.FarmerDashboardComponent)
      },
      {
        path: 'crops',
        loadComponent: () =>
          import('./farmer/farmer-crops/farmer-crops.component')
            .then(m => m.FarmerCropsComponent)
      },
      {
        path: 'ai-assistant',
        loadComponent: () =>
          import('./farmer/ai-assistant/farmer-ai.component')
            .then(m => m.FarmerAIComponent)
      },
      {
        path: 'marketplace',
        loadComponent: () =>
          import('./features/marketplace/marketplace.component')
            .then(m => m.MarketplaceComponent)
      },
      {
        path: 'trace/:batchId',
        loadComponent: () =>
          import('./features/traceability/traceability.component')
            .then(m => m.TraceabilityComponent)
      },
      {
        path: 'history',
        loadComponent: () =>
          import('./farmer/farmer-history/farmer-history.component')
            .then(m => m.FarmerHistoryComponent)
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./farmer/reports/farmer-reports.component')
            .then(m => m.FarmerReportsComponent)
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/profile.component')
            .then(m => m.ProfileComponent)
      },
      {
        path: 'support',
        loadComponent: () =>
          import('./shared/components/support/support.component')
            .then(m => m.SupportComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  /* =======================
     CONSUMER ROUTES
  ======================= */
  {
    path: 'consumer',
    canActivate: [AuthGuard],
    data: { roles: ['BUYER'] },
    loadComponent: () =>
      import('./pages/dashboard-wrapper/dashboard-wrapper.component')
        .then(m => m.DashboardWrapperComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./consumer/consumer-dashboard/consumer-dashboard.component')
            .then(m => m.ConsumerDashboardComponent)
      },
      {
        path: 'ai-assistant',
        loadComponent: () =>
          import('./consumer/ai-assistant/ai-assistant.component')
            .then(m => m.AIAssistantComponent)
      },
      {
        path: 'my-orders',
        loadComponent: () =>
          import('./consumer/my-orders/my-orders.component')
            .then(m => m.MyOrdersComponent)
      },
      {
        path: 'marketplace',
        loadComponent: () =>
          import('./features/marketplace/marketplace.component')
            .then(m => m.MarketplaceComponent)
      },
      {
        path: 'cart',
        loadComponent: () =>
          import('./consumer/cart/cart.component')
            .then(m => m.CartComponent)
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/profile.component')
            .then(m => m.ProfileComponent)
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./consumer/reports/consumer-reports.component')
            .then(m => m.ConsumerReportsComponent)
      },
      {
        path: 'trace/:batchId',
        loadComponent: () =>
          import('./features/traceability/traceability.component')
            .then(m => m.TraceabilityComponent)
      },
      {
        path: 'support',
        loadComponent: () =>
          import('./shared/components/support/support.component')
            .then(m => m.SupportComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  /* =======================
     DISTRIBUTOR ROUTES
  ======================= */
  {
    path: 'distributor',
    canActivate: [AuthGuard],
    data: { roles: ['DISTRIBUTOR'] },
    loadComponent: () =>
      import('./pages/dashboard-wrapper/dashboard-wrapper.component')
        .then(m => m.DashboardWrapperComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./distributor/distributor-dashboard/distributor-dashboard.component')
            .then(m => m.DistributorDashboardComponent)
      },
      {
        path: 'marketplace',
        loadComponent: () =>
          import('./features/marketplace/marketplace.component')
            .then(m => m.MarketplaceComponent)
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/profile.component')
            .then(m => m.ProfileComponent)
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./distributor/reports/distributor-reports.component')
            .then(m => m.DistributorReportsComponent)
      },
      {
        path: 'support',
        loadComponent: () =>
          import('./shared/components/support/support.component')
            .then(m => m.SupportComponent)
      },
      {
        path: 'trace/:batchId',
        loadComponent: () =>
          import('./features/traceability/traceability.component')
            .then(m => m.TraceabilityComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  /* =======================
     ADMIN ROUTES
  ======================= */
  {
    path: 'admin',
    canActivate: [AuthGuard],
    data: { roles: ['ADMIN'] },
    loadComponent: () =>
      import('./admin/admin-layout/admin-layout.component')
        .then(m => m.AdminLayoutComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./admin/dashboard/admin-dashboard.component')
            .then(m => m.AdminDashboardComponent)
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./admin/users/admin-users.component')
            .then(m => m.AdminUsersComponent)
      },
      {
        path: 'crops',
        loadComponent: () =>
          import('./admin/crops/admin-crops.component')
            .then(m => m.AdminCropsComponent)
      },
      {
        path: 'reports',
        loadComponent: () =>
          import('./admin/reports/admin-reports.component')
            .then(m => m.AdminReportsComponent)
      },
      {
        path: 'support',
        loadComponent: () =>
          import('./admin/support/admin-support.component')
            .then(m => m.AdminSupportComponent)
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./pages/profile.component')
            .then(m => m.ProfileComponent)
      },
      {
        path: 'trace/:batchId',
        loadComponent: () =>
          import('./features/traceability/traceability.component')
            .then(m => m.TraceabilityComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  /* =======================
     FALLBACK & REDIRECT
  ======================= */
  { path: '**', redirectTo: '' }
];
