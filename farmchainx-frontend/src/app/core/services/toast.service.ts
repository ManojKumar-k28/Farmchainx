import { Injectable } from '@angular/core';
import { BehaviorSubject, filter } from 'rxjs';

export interface Toast {
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  id: number;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private toasts = new BehaviorSubject<Toast[]>([]);
  toasts$ = this.toasts.asObservable();

  show(title: string, message: string, type: Toast['type'] = 'info') {
    const id = Date.now();
    const newToast: Toast = { id, title, message, type };
    this.toasts.next([...this.toasts.value, newToast]);

    setTimeout(() => {
      this.remove(id);
    }, 5000);
  }

  remove(id: number) {
    this.toasts.next(this.toasts.value.filter(t => t.id !== id));
  }
}
