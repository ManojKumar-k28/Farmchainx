// src/app/admin/crops/admin-crops.component.ts [SYNCHRONIZED_ASSETS_ACTIVE]
import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { LucideAngularModule } from 'lucide-angular';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-admin-crops',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, RouterModule],
  templateUrl: './admin-crops.component.html',
  styleUrls: ['./admin-crops.component.css']
})
export class AdminCropsComponent implements OnInit {

  crops = signal<any[]>([]);
  loading = signal(true);
  
  // Filters
  search = signal('');
  statusFilter = signal<string>('ALL');

  filteredCrops = computed(() => {
    let list = this.crops();
    const query = this.search().toLowerCase();
    const status = this.statusFilter();

    if (query) {
      list = list.filter(c => 
        (c.cropName || '').toLowerCase().includes(query) || 
        (c.cropType || '').toLowerCase().includes(query) ||
        (c.batchId || '').toLowerCase().includes(query)
      );
    }
    if (status !== 'ALL') {
      list = list.filter(c => c.status === status);
    }
    return list;
  });

  constructor(private apiService: ApiService) { }

  ngOnInit(): void {
    this.loadCrops();
  }

  loadCrops(): void {
    this.loading.set(true);
    this.apiService.getCrops().subscribe({
      next: (res: any) => {
        this.crops.set(res || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  deleteCrop(id: string): void {
    if (confirm('Permanently delete this crop record from the ledger?')) {
      this.apiService.deleteCrop(id).subscribe(() => this.loadCrops());
    }
  }
}
