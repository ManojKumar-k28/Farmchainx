// src/app/app.component.ts
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd, ChildrenOutletContexts } from '@angular/router';
import { filter } from 'rxjs/operators';
import { HeaderComponent } from './shared/components/header/header.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { slideInAnimation } from './shared/animations/route-animations';
import { ToastComponent } from './shared/components/toast/toast.component';
import { NotificationService } from './core/services/notification.service';
import { ToastService } from './core/services/toast.service';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterModule, HeaderComponent, FooterComponent, ToastComponent],
  template: `
    <div class="min-h-screen flex flex-col">
      <app-header *ngIf="showHeaderFooter"></app-header>
      <main class="flex-1 overflow-x-hidden">
        <router-outlet></router-outlet>
      </main>
      <app-footer *ngIf="showHeaderFooter"></app-footer>
      <app-toast></app-toast>
    </div>
  `,
  styleUrl: './app.scss',
  animations: [slideInAnimation]
})
export class AppComponent implements OnInit {
  title = 'farmchainx-frontend';
  showHeaderFooter = true;

  constructor(
    private router: Router, 
    private contexts: ChildrenOutletContexts,
    private notificationService: NotificationService,
    private toastService: ToastService,
    private authService: AuthService
  ) {
    this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe((event: any) => {
      this.checkRoute(event.url);
    });
  }

  ngOnInit(): void {
    this.checkRoute(this.router.url);
    this.initRealtimeFeed();
  }

  private initRealtimeFeed() {
    // If we're on localhost and it keeps getting 403 errors (SSE doesn't support headers well)
    // We can skip it for dev to keep the terminal clean
    this.notificationService.subscribeToEvents().subscribe({
      next: (data) => {
        const user = this.authService.user;
        const currentUserId = user?.id || user?.userId;
        if (data.userId === currentUserId || data.userId === 'ALL' || !data.userId) {
          this.toastService.show(data.title, data.message, 'success');
        }
      },
      error: (err) => {
        // Only log if it's a real failure, but stop the repeating warnings
        console.warn('Real-time Stream (SSE) unavailable. Updates will reflect on next interaction.');
      }
    });
  }

  // Check route on navigation
  checkRoute(url: string): void {
    const dashboardRoutes = ['/admin', '/farmer', '/consumer', '/distributor', '/trace'];
    // Show global header on home, marketplace, login, register, etc. 
    this.showHeaderFooter = !dashboardRoutes.some(route => url.startsWith(route));
  }
}