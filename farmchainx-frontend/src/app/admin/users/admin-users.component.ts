// src/app/admin/users/admin-users.component.ts [SYNCHRONIZED_NODES_ACTIVE]
import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  templateUrl: './admin-users.component.html',
  styleUrls: ['./admin-users.component.css']
})
export class AdminUsersComponent implements OnInit {

  users = signal<any[]>([]);
  loading = signal(true);
  
  // Filters
  search = signal('');
  statusFilter = signal<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');
  roleFilter = signal<'ALL' | 'FARMER' | 'DISTRIBUTOR' | 'BUYER' | 'ADMIN'>('ALL');

  filteredUsers = computed(() => {
    let list = this.users();
    const query = this.search().toLowerCase();
    const status = this.statusFilter();
    const role = this.roleFilter();

    if (query) {
      list = list.filter(u => 
        (u.name || u.fullName || '').toLowerCase().includes(query) || 
        u.email?.toLowerCase().includes(query)
      );
    }
    if (status !== 'ALL') {
      list = list.filter(u => status === 'ACTIVE' ? !u.blocked : u.blocked);
    }
    if (role !== 'ALL') {
      list = list.filter(u => u.role === role);
    }
    return list;
  });

  pendingRoleChange: { user: any; role: string } | null = null;

  constructor(private apiService: ApiService) { }

  ngOnInit(): void {
    this.loadUsers();
  }

  async loadUsers(): Promise<void> {
    this.loading.set(true);
    try {
      // Re-integrating existing multi-protocol node fetching
      const [farmers, distributors, consumers, admins]: any = await Promise.all([
        this.apiService.getFarmers().toPromise(),
        this.apiService.getDistributors().toPromise(),
        this.apiService.getConsumers().toPromise(),
        this.apiService.getAdmins().toPromise()
      ]);

      const allNodes = [
        ...(farmers || []),
        ...(distributors || []),
        ...(consumers || []),
        ...(admins || [])
      ];

      this.users.set(allNodes);
      this.loading.set(false);
    } catch (err) {
      console.error('Ledger sync failed', err);
      this.loading.set(false);
    }
  }

  toggleBlock(u: any): void {
    const action = u.blocked ? this.apiService.unblockUser(u.id) : this.apiService.blockUser(u.id);
    action.subscribe(() => this.loadUsers());
  }

  confirmRoleChange(): void {
    if (!this.pendingRoleChange) return;
    const { user, role } = this.pendingRoleChange;
    this.apiService.updateUserRole(user.id, role).subscribe(() => {
      this.pendingRoleChange = null;
      this.loadUsers();
    });
  }
}
