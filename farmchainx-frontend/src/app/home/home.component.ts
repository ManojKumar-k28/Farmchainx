import { Component, OnInit, signal, inject } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Meta, Title } from '@angular/platform-browser';
import { ParticlesComponent } from '../shared/components/particles/particles.component';
import { InventoryService, Crop } from '../core/services/inventory.service';
import { GeolocationService } from '../core/services/geolocation.service';
import { LanguageService, Language } from '../core/services/language.service';
import { HostListener } from '@angular/core';
import { Subject, debounceTime, distinctUntilChanged } from 'rxjs';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.component.html',
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,

  ]
})
export class HomeComponent implements OnInit {
  private auth = inject(AuthService);
  public router = inject(Router);
  private title = inject(Title);
  private meta = inject(Meta);
  private inventory = inject(InventoryService);
  private geo = inject(GeolocationService);
  private langService = inject(LanguageService);

  isMenuOpen = signal(false);
  crops = signal<Crop[]>([]);
  scrolled = signal(false);
  location = this.geo.placeName;
  currentLanguage = this.langService.currentLanguage;

  constructor() {}

  dynamicWord = signal('Solutions');
  private words = ['Solutions', 'Future', 'Innovation'];
  private wordIndex = 0;

  private searchSubject = new Subject<string>();

  ngOnInit(): void {
    setInterval(() => {
      this.wordIndex = (this.wordIndex + 1) % this.words.length;
      this.dynamicWord.set(this.words[this.wordIndex]);
    }, 3000);

    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged()
    ).subscribe(query => {
      this.inventory.searchCrops(query).subscribe((data: Crop[]) => {
        this.crops.set(data || []);
      });
    });

    this.title.setTitle('FarmChainX - From Soil to Soul with Digital Trust');
    this.meta.addTags([
      { name: 'description', content: 'FarmChainX brings transparency to agriculture using AI and Blockchain technology.' },
      { name: 'keywords', content: 'agriculture, ai, blockchain, traceability, farm to table, quality scoring' }
    ]);

    // Fetch crops for "all works" display
    const defaultCrops: Crop[] = [
      { cropId: 1, cropName: 'Premium Basmati Rice', price: 85, image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&q=80&w=800', quantity: 1200, cropType: 'Grains', status: 'A+' },
      { cropId: 2, cropName: 'Organic Alphonso Mango', price: 450, image: 'https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&q=80&w=800', quantity: 350, cropType: 'Fruits', status: 'Premium' },
      { cropId: 3, cropName: 'Hybrid Yellow Corn', price: 45, image: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&q=80&w=800', quantity: 2500, cropType: 'Grains', status: 'A' },
      { cropId: 4, cropName: 'Saffron Grade A+', price: 1200, image: 'https://images.unsplash.com/photo-1599366152162-47ada81528ec?auto=format&fit=crop&q=80&w=800', quantity: 50, cropType: 'Spices', status: 'A++' },
      { cropId: 5, cropName: 'Organic Red Tomatoes', price: 30, image: 'https://images.unsplash.com/photo-1518977676601-b53f02ac6d31?auto=format&fit=crop&q=80&w=800', quantity: 1800, cropType: 'Vegetables', status: 'B+' }
    ];
    this.crops.set(defaultCrops);
    
    this.inventory.getCrops().subscribe((data: Crop[]) => {
      if (data && data.length > 0) this.crops.set(data);
    });

    // Get location
    this.geo.getCurrentPosition();

    // TEMPORARILY DISABLED REDIRECT TO DEBUG HOME PAGE COMPONENT
    /*
    const user = this.auth.getUser();
    if (user) {
      this.redirectToDashboard(user.role);
    }
    */
  }

  private redirectToDashboard(role: string) {
    let path = '';
    switch (role) {
      case 'ADMIN': path = '/admin/dashboard'; break;
      case 'FARMER': path = '/farmer'; break;
      case 'BUYER': path = '/consumer'; break;
      case 'DISTRIBUTOR': path = '/distributor'; break;
    }
    if (path) {
      this.router.navigate([path], { replaceUrl: true });
    }
  }

  searchQuery = signal('');

  onSearchChange(event: any) {
    const query = event.target.value;
    this.searchQuery.set(query);
    this.searchSubject.next(query);
  }

  setLanguage(lang: Language) {
    this.langService.setLanguage(lang);
  }

  t(key: string): string {
    return this.langService.translate(key);
  }

  @HostListener('window:scroll', [])
  onWindowScroll() {
    this.scrolled.set(window.scrollY > 20);
  }
}

