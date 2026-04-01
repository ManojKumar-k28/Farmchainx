import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReportDashboardComponent } from '../../shared/components/report-dashboard/report-dashboard.component';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-distributor-reports',
  standalone: true,
  imports: [CommonModule, ReportDashboardComponent],
  template: `
    <div class="h-screen overflow-y-auto p-12 bg-slate-50 font-['Outfit']">
      <header class="mb-12">
        <div class="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div>
            <h1 class="text-5xl font-black text-slate-900 tracking-tight mb-2 uppercase italic shadow-sm w-fit">Audit <span class="text-emerald-600">Logs</span></h1>
            <p class="text-slate-500 font-medium max-w-xl">Digital ledger of all food supply chain activities including Farmer-to-Consumer flow.</p>
          </div>
        </div>
      </header>

      <div class="animate-slide-up">
         <app-report-dashboard role="DISTRIBUTOR" [userId]="userId"></app-report-dashboard>
      </div>
    </div>
  `
})
export class DistributorReportsComponent implements OnInit {
  userId: string = '';

  constructor(private authService: AuthService) {}

  ngOnInit() {
    this.userId = this.authService.currentUserId || '';
  }
}
