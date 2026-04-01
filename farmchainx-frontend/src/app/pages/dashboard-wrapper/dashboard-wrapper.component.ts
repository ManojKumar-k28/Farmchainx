import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { NotificationBellComponent } from '../../shared/components/notification-bell/notification-bell.component';

@Component({
  standalone: true,
  selector: 'app-dashboard-wrapper',
  imports: [CommonModule, RouterOutlet, SidebarComponent, NotificationBellComponent],
  template: `
    <div class="flex h-screen bg-[#f8fafc] overflow-hidden font-['Poppins']">
      <!-- SIDEBAR -->
      <app-sidebar [class.open]="isSidebarOpen()"
                   class="sidebar-host z-[100] transition-all duration-300 ease-in-out shrink-0"
                   [ngClass]="{
                     'fixed inset-y-0 left-0 lg:relative lg:translate-x-0': true,
                     'translate-x-0 shadow-2xl': isSidebarOpen(),
                     '-translate-x-full lg:translate-x-0': !isSidebarOpen()
                   }">
      </app-sidebar>

      <!-- MOBILE OVERLAY -->
      <div *ngIf="isSidebarOpen()" (click)="toggleSidebar()" 
           class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[90] lg:hidden"></div>

      <!-- MAIN CONTENT WRAPPER -->
      <div class="flex-1 flex flex-col min-w-0 h-full relative scroll-content shadow-[inset_10px_0_30px_-15px_rgba(0,0,0,0.05)]">
        
        <!-- TOP BAR (Elevated) -->
        <header class="h-20 bg-white/80 backdrop-blur-2xl border-b border-slate-200/50 flex items-center justify-between px-6 md:px-10 sticky top-0 z-40 shrink-0">
          <div class="flex items-center gap-6">
            <button (click)="toggleSidebar()" class="lg:hidden p-3 text-slate-900 bg-white border border-slate-200 rounded-2xl shadow-sm hover:shadow-md transition-all active:scale-95">
              <span class="text-xl">☰</span>
            </button>
            <div class="flex flex-col">
              <h2 class="text-lg md:text-xl font-black text-slate-900 tracking-tight leading-none mb-1">FarmChainX Workspace</h2>
              <div class="flex items-center gap-2">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span class="text-[9px] font-black text-emerald-600 uppercase tracking-[0.2em] opacity-70">Mainnet Live</span>
              </div>
            </div>
          </div>
          
          <div class="flex items-center gap-3 md:gap-6">
            <app-notification-bell class="relative z-50"></app-notification-bell>
            <div class="flex items-center gap-4 pl-5 border-l border-slate-200">
              <div class="text-right hidden md:block">
                <div class="text-xs font-black text-slate-900 leading-none mb-1">Authenticated</div>
                <div class="text-[9px] font-bold text-slate-400 uppercase tracking-widest text-right">SECURED BY FCX</div>
              </div>
              <div class="h-11 w-11 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black shadow-xl shadow-slate-900/10 rotate-3 hover:rotate-0 transition-transform cursor-pointer border-2 border-white">
                FC
              </div>
            </div>
          </div>
        </header>

        <!-- PAGE CONTENT (Dynamic Scroll Area) -->
        <main class="flex-1 overflow-y-auto overflow-x-hidden p-6 md:p-10 bg-[#f8fafc]/50">
          <div class="max-w-[1700px] mx-auto pb-10">
            <router-outlet></router-outlet>
          </div>
        </main>
      </div>
    </div>
    <style>
      .sidebar-host {
        width: 17rem;
      }
      @media (max-width: 1024px) {
        .sidebar-host {
          width: 18rem;
          position: fixed !important;
        }
      }
      .scroll-content {
        overflow: hidden;
      }
    </style>
    <style>
      .sidebar-container {
        width: 17rem;
      }
      @media (max-width: 1024px) {
        .sidebar-container {
          width: 18rem;
          box-shadow: 20px 0 50px rgba(0,0,0,0.1);
        }
      }
    </style>
  `
})
export class DashboardWrapperComponent {
  isSidebarOpen = signal(false);

  toggleSidebar() {
    this.isSidebarOpen.update(v => !v);
  }
}
