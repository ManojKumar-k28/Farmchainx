import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReportDashboardComponent } from '../../shared/components/report-dashboard/report-dashboard.component';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-consumer-reports',
  standalone: true,
  imports: [CommonModule, ReportDashboardComponent],
  template: `
    <div class="p-6">
      <h1 class="text-3xl font-bold text-slate-900 mb-6">Spending Analysis</h1>
      <app-report-dashboard role="CONSUMER" [userId]="userId"></app-report-dashboard>
    </div>
  `
})
export class ConsumerReportsComponent implements OnInit {
  userId: string = '';

  constructor(private authService: AuthService) {}

  ngOnInit() {
    this.userId = this.authService.currentUserId || '';
  }
}
