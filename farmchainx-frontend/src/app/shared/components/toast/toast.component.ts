import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService, Toast } from '../../../core/services/toast.service';
import { LucideAngularModule } from 'lucide-angular';
import { animate, style, transition, trigger } from '@angular/animations';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  template: `
    <div class="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      <div *ngFor="let toast of toasts$ | async" 
           [@toastAnimation]
           class="pointer-events-auto min-w-[320px] max-w-[400px] p-4 rounded-2xl shadow-xl border backdrop-blur-md flex items-start gap-4"
           [ngClass]="getTypeStyles(toast.type)">
        
        <div class="p-2 rounded-xl" [ngClass]="getIconBgStyles(toast.type)">
          <lucide-icon [name]="getIcon(toast.type)" class="w-5 h-5" [ngClass]="getIconColorStyles(toast.type)"></lucide-icon>
        </div>

        <div class="flex-1">
          <h4 class="text-sm font-black tracking-tight" [ngClass]="getTextTitleStyles(toast.type)">{{ toast.title }}</h4>
          <p class="text-[11px] font-medium text-slate-500 leading-relaxed mt-1">{{ toast.message }}</p>
        </div>

        <button (click)="remove(toast.id)" class="p-1 hover:bg-slate-100/50 rounded-lg transition-colors group">
          <lucide-icon name="x" class="w-4 h-4 text-slate-400 group-hover:text-slate-600"></lucide-icon>
        </button>
      </div>
    </div>
  `,
  animations: [
    trigger('toastAnimation', [
      transition(':enter', [
        style({ transform: 'translateX(100%)', opacity: 0 }),
        animate('0.3s cubic-bezier(0.34, 1.56, 0.64, 1)', style({ transform: 'translateX(0)', opacity: 1 }))
      ]),
      transition(':leave', [
        animate('0.25s ease-in', style({ transform: 'scale(0.9)', opacity: 0 }))
      ])
    ])
  ]
})
export class ToastComponent implements OnInit {

  toasts$: any;

  constructor(private toastService: ToastService) {
    this.toasts$ = this.toastService.toasts$;
  }

  ngOnInit(): void {}

  remove(id: number) {
    this.toastService.remove(id);
  }

  getTypeStyles(type: string) {
    switch (type) {
      case 'success': return 'bg-white/90 border-emerald-100 shadow-emerald-500/10';
      case 'error': return 'bg-white/90 border-red-100 shadow-red-500/10';
      case 'warning': return 'bg-white/90 border-amber-100 shadow-amber-500/10';
      default: return 'bg-white/90 border-slate-100 shadow-slate-500/10';
    }
  }

  getIcon(type: string) {
    switch (type) {
      case 'success': return 'check-circle';
      case 'error': return 'alert-circle';
      case 'warning': return 'alert-triangle';
      default: return 'bell';
    }
  }

  getIconBgStyles(type: string) {
    switch (type) {
      case 'success': return 'bg-emerald-50';
      case 'error': return 'bg-red-50';
      case 'warning': return 'bg-amber-50';
      default: return 'bg-slate-50';
    }
  }

  getIconColorStyles(type: string) {
    switch (type) {
      case 'success': return 'text-emerald-600';
      case 'error': return 'text-red-600';
      case 'warning': return 'text-amber-600';
      default: return 'text-slate-600';
    }
  }

  getTextTitleStyles(type: string) {
    switch (type) {
      case 'success': return 'text-emerald-900';
      case 'error': return 'text-red-900';
      case 'warning': return 'text-amber-900';
      default: return 'text-slate-900';
    }
  }
}
