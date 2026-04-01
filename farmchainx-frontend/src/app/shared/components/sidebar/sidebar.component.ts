import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { LanguageService } from '../../../core/services/language.service';
import { filter } from 'rxjs/operators';
import { 
  LucideAngularModule, 
  LayoutDashboard, 
  Users, 
  Sprout, 
  BarChart3, 
  Headphones, 
  UserCircle, 
  Home, 
  LogOut,
  Package,
  History,
  Bot,
  ShoppingCart,
  Truck,
  LineChart,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle,
  Menu,
  X,
  Leaf
} from 'lucide-angular';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule, 
    RouterModule, 
    LucideAngularModule, 
    TranslatePipe
  ],
  template: `
    <aside class="sidebar-container h-full flex flex-col bg-white border-r border-slate-200/60 shadow-[20px_0_40px_-20px_rgba(0,0,0,0.02)]">
      <!-- BRANDING (FCX NODE IDENTITY) -->
      <div class="p-8 pb-10">
        <div class="flex items-center gap-4 group cursor-pointer" (click)="goToHome()">
          <div class="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-2xl shadow-slate-900/20 group-hover:rotate-6 transition-transform duration-500 border border-white/10">
            <lucide-icon name="leaf" class="w-6 h-6 text-emerald-400"></lucide-icon>
          </div>
          <div class="flex flex-col">
            <h2 class="text-xl font-black text-slate-900 tracking-tighter leading-none">FarmChain<span class="text-emerald-600">X</span></h2>
            <p class="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] mt-1 italic">Node Protocol v2.4</p>
          </div>
        </div>
      </div>

      <!-- NAVIGATION (DYNAMIC BY ROLE) -->
      <nav class="flex-1 px-4 space-y-1 overflow-y-auto custom-scrollbar">
        <p class="px-5 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 opacity-50">Operational Terminal</p>
        
        <div class="space-y-1.5">
          <a *ngFor="let item of navItems" 
             [routerLink]="item.route"
             routerLinkActive="active"
             class="flex items-center gap-4 px-5 py-4 rounded-2xl text-slate-500 hover:bg-slate-50 transition-all group relative overflow-hidden">
            <div class="relative z-10">
              <lucide-icon [name]="item.icon" class="w-5 h-5 group-hover:scale-110 transition-transform duration-500"></lucide-icon>
            </div>
            <span class="relative z-10 text-[11px] font-black uppercase tracking-widest">{{ item.label | translate }}</span>
            
            <!-- ACTIVE INDICATOR -->
            <div class="active-indicator absolute inset-y-0 left-0 w-1 bg-slate-900 translate-x-[-100%] transition-transform"></div>
          </a>
        </div>

        <!-- DIVIDER -->
        <div class="my-8 mx-5 h-px bg-gradient-to-r from-transparent via-slate-100 to-transparent"></div>

        <p class="px-5 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 opacity-50">System Link</p>
        <a routerLink="/" class="flex items-center gap-4 px-5 py-4 rounded-2xl text-slate-500 hover:bg-slate-50 transition-all group">
          <lucide-icon name="home" class="w-5 h-5 group-hover:scale-110 transition-transform"></lucide-icon>
          <span class="text-[11px] font-black uppercase tracking-widest">{{ 'back_to_home' | translate }}</span>
        </a>
      </nav>

      <!-- AUTH FOOTER -->
      <div class="p-6 mt-auto">
        <div class="bg-slate-50 rounded-[2rem] p-5 border border-slate-100 flex items-center justify-between group">
           <div class="flex items-center gap-4">
              <div class="w-10 h-10 bg-white rounded-xl shadow-sm border border-slate-200 flex items-center justify-center font-black text-slate-900 group-hover:bg-slate-900 group-hover:text-white transition-all duration-500">
                {{ userInitial }}
              </div>
              <div class="flex flex-col">
                <p class="text-[10px] font-black text-slate-900 truncate max-w-[80px]">{{ userName }}</p>
                <div class="flex items-center gap-1.5">
                  <span class="w-1 h-1 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span class="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{{ role }}</span>
                </div>
              </div>
           </div>
           <button (click)="logout()" class="w-10 h-10 rounded-xl flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all" [title]="'logout' | translate">
             <lucide-icon name="log-out" class="w-4 h-4"></lucide-icon>
           </button>
        </div>
      </div>
    </aside>

    <style>
      .sidebar-container .active {
        background-color: #f1f5f9 !important;
        color: #0f172a !important;
      }
      .sidebar-container .active .active-indicator {
        transform: translateX(0);
      }
      .custom-scrollbar::-webkit-scrollbar {
        width: 4px;
      }
      .custom-scrollbar::-webkit-scrollbar-thumb {
        background: #f1f5f9;
        border-radius: 10px;
      }
    </style>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
    }
  `]
})
export class SidebarComponent implements OnInit {
  role: string = '';
  userName: string = 'Authorized Node';
  userInitial: string = 'A';
  navItems: NavItem[] = [];

  constructor(
    private authService: AuthService,
    private router: Router,
    private langService: LanguageService
  ) {
    // Explicitly pick icons if using names in templates with standalone
    LucideAngularModule.pick({
      LayoutDashboard, 
      Users, 
      Sprout, 
      BarChart3, 
      Headphones, 
      UserCircle, 
      Home, 
      LogOut,
      Package,
      History,
      Bot,
      ShoppingCart,
      Truck,
      LineChart,
      ChevronRight,
      TrendingUp,
      ShieldCheck,
      CheckCircle,
      Menu,
      X,
      Leaf
    });
  }

  ngOnInit(): void {
    this.authService.user$.subscribe(user => {
      this.role = user?.role || 'GUEST';
      this.userName = user?.name || 'Authorized Node';
      this.userInitial = this.userName[0]?.toUpperCase() || 'A';
      this.setupNav();
    });

    // Handle route changes to ensure active state is correct
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      // Re-setup nav if needed or just let routerLinkActive handle it
    });
  }

  setupNav(): void {
    switch (this.role) {
      case 'ADMIN':
        this.navItems = [
          { label: 'dashboard', icon: 'layout-dashboard', route: '/admin/dashboard' },
          { label: 'verified_nodes', icon: 'users', route: '/admin/users' },
          { label: 'inventory', icon: 'package', route: '/admin/crops' },
          { label: 'analytics', icon: 'bar-chart-3', route: '/admin/reports' },
          { label: 'node_support', icon: 'headphones', route: '/admin/support' },
          { label: 'my_cloud', icon: 'user-circle', route: '/admin/profile' },
        ];
        break;
      case 'FARMER':
        this.navItems = [
          { label: 'dashboard', icon: 'layout-dashboard', route: '/farmer/dashboard' },
          { label: 'my_assets', icon: 'sprout', route: '/farmer/crops' },
          { label: 'ledger_history', icon: 'history', route: '/farmer/history' },
          { label: 'analytics', icon: 'bar-chart-3', route: '/farmer/reports' },
          { label: 'ai_oracle', icon: 'bot', route: '/farmer/ai-assistant' },
          { label: 'market_node', icon: 'shopping-cart', route: '/farmer/marketplace' },
          { label: 'identity', icon: 'user-circle', route: '/farmer/profile' },
          { label: 'support', icon: 'headphones', route: '/farmer/support' },
        ];
        break;
      case 'DISTRIBUTOR':
        this.navItems = [
          { label: 'dashboard', icon: 'layout-dashboard', route: '/distributor/dashboard' },
          { label: 'logistics', icon: 'truck', route: '/distributor/marketplace' },
          { label: 'revenue_node', icon: 'bar-chart-3', route: '/distributor/reports' },
          { label: 'identity', icon: 'user-circle', route: '/distributor/profile' },
          { label: 'support', icon: 'headphones', route: '/distributor/support' },
        ];
        break;
      case 'BUYER':
      case 'CONSUMER':
        this.navItems = [
          { label: 'dashboard', icon: 'layout-dashboard', route: '/consumer/dashboard' },
          { label: 'market_node', icon: 'shopping-cart', route: '/consumer/marketplace' },
          { label: 'my_cart', icon: 'shopping-cart', route: '/consumer/cart' },
          { label: 'my_orders', icon: 'package', route: '/consumer/my-orders' },
          { label: 'history', icon: 'history', route: '/consumer/reports' },
          { label: 'ai_companion', icon: 'bot', route: '/consumer/ai-assistant' },
          { label: 'identity', icon: 'user-circle', route: '/consumer/profile' },
          { label: 'support', icon: 'headphones', route: '/consumer/support' },
        ];
        break;
      default:
        this.navItems = [
          { label: 'marketplace', icon: 'shopping-cart', route: '/marketplace' },
          { label: 'my_cart', icon: 'shopping-cart', route: '/consumer/cart' },
          { label: 'my_orders', icon: 'package', route: '/consumer/my-orders' },
          { label: 'profile', icon: 'user-circle', route: '/profile' },
        ];
    }
  }

  logout(): void { this.authService.logout(); }
  goToHome(): void { this.router.navigate(['/']); }
}
