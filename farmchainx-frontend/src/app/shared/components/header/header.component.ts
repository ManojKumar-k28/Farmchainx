import { Component, Input, OnInit, HostListener, signal, WritableSignal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, NavigationEnd, RouterModule } from '@angular/router';

import { AuthService } from '../../../core/services/auth.service';
import { LanguageService, Language } from '../../../core/services/language.service';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule
  ],
  templateUrl: './header.component.html'
})
export class HeaderComponent implements OnInit {

  public isMenuOpen = false;
  public isProfileOpen = false;
  public user: any = null;
  public currentPath = '';

  @Input() public showPageTitle: boolean = true;
  public navigation: any[] = [];
  public scrolled = signal(false);
  public currentLang: any;

  constructor(
    public auth: AuthService,
    public router: Router,
    private langService: LanguageService
  ) {
    this.currentLang = this.langService.currentLanguage; // This is a signal from service
  }

  public setLanguage(lang: Language): void {
    this.langService.setLanguage(lang);
  }

  public t(key: string): string {
    return this.langService.translate(key);
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.scrolled.set(window.scrollY > 20);
  }

  ngOnInit(): void {
    this.auth.user$.subscribe(user => {
      this.user = user;
      this.buildNavigation();
    });

    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        this.currentPath = event.urlAfterRedirects;
        this.isMenuOpen = false;
        this.isProfileOpen = false;
      }
    });

    this.buildNavigation();
  }

  public buildNavigation(): void {
    const dashboard = this.getDashboardLink();
    const profileHref = this.getProfileLink();
    const marketplaceHref = this.getMarketplaceLink();
    this.navigation = [
      { name: 'home', href: '/' },
      { name: 'marketplace', href: marketplaceHref },
      { name: 'profile', href: profileHref },
      ...(dashboard ? [dashboard] : []),
      { name: 'contact', href: '/help-center' },
      { name: 'about', href: '/about' }
    ];
  }

  private getMarketplaceLink(): string {
    if (!this.user) return '/marketplace';
    switch (this.user.role) {
      case 'ADMIN': return '/marketplace';
      case 'FARMER': return '/farmer/marketplace';
      case 'BUYER': return '/consumer/marketplace';
      case 'DISTRIBUTOR': return '/distributor/marketplace';
      default: return '/marketplace';
    }
  }

  private getProfileLink(): string {
    if (!this.user) return '/profile';
    switch (this.user.role) {
      case 'ADMIN': return '/admin/profile';
      case 'FARMER': return '/farmer/profile';
      case 'BUYER': return '/consumer/profile';
      case 'DISTRIBUTOR': return '/distributor/profile';
      default: return '/profile';
    }
  }

  private getDashboardLink() {
    if (!this.user) return null;
    switch (this.user.role) {
      case 'ADMIN': return { name: 'dashboard', href: '/admin/dashboard' };
      case 'FARMER': return { name: 'dashboard', href: '/farmer' };
      case 'BUYER': return { name: 'dashboard', href: '/consumer' };
      case 'DISTRIBUTOR': return { name: 'dashboard', href: '/distributor' };
      default: return null;
    }
  }

  public toggleProfile(): void {
    this.isProfileOpen = !this.isProfileOpen;
  }

  @HostListener('document:click', ['$event'])
  public closeOnOutsideClick(event: Event) {
    const target = event.target as HTMLElement;
    if (!target.closest('.profile-menu')) {
      this.isProfileOpen = false;
    }
  }

  public goToProfile(): void {
    this.router.navigate([this.getProfileLink()]);
    this.isProfileOpen = false;
  }

  public getUserInitials(): string {
    if (!this.user?.name) return 'U';
    const parts = this.user.name.trim().split(/\s+/);
    return parts.length > 1
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0][0].toUpperCase();
  }

  public logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
