// src/app/app.config.ts
import { ApplicationConfig, importProvidersFrom } from '@angular/core';
import { provideRouter, withViewTransitions, withComponentInputBinding, withHashLocation } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { provideClientHydration } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import { LucideAngularModule, Plus, Leaf, Sprout, LayoutDashboard, Package, Truck, Database, BarChart3, Settings, ChevronLeft, ChevronRight, Search, Sliders, Check, AlertCircle, SearchX, TrendingUp, ChevronUp, FileSpreadsheet, Download, RefreshCw, QrCode, Edit3, Trash2, ShieldCheck, Users, Globe, ChevronDown, Menu, X, ShieldAlert, AlertTriangle, Headphones, UserCircle, Home, LogOut, History, Bot, ShoppingCart, LineChart, PackageSearch, Link } from 'lucide-angular';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideRouter(
      routes,
      withComponentInputBinding(),
      withHashLocation()
    ),
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor])
    ),
    provideClientHydration(),
    provideAnimations(),
    provideCharts(withDefaultRegisterables()),
    importProvidersFrom(LucideAngularModule.pick({ Plus, Leaf, Sprout, LayoutDashboard, Package, Truck, Database, BarChart3, Settings, ChevronLeft, ChevronRight, Search, Sliders, Check, AlertCircle, SearchX, TrendingUp, ChevronUp, FileSpreadsheet, Download, RefreshCw, QrCode, Edit3, Trash2, ShieldCheck, Users, Globe, ChevronDown, Menu, X, ShieldAlert, AlertTriangle, Headphones, UserCircle, Home, LogOut, History, Bot, ShoppingCart, LineChart, PackageSearch, Link }))
  ]
};