import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { Crop } from '../../core/services/inventory.service';
import { trigger, transition, style, animate } from '@angular/animations';

@Component({
  selector: 'app-crop-card',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  animations: [
    trigger('stockChange', [
      transition(':increment', [
        style({ color: '#10b981', transform: 'scale(1.2)' }),
        animate('300ms ease-out', style({ color: 'inherit', transform: 'scale(1)' }))
      ]),
      transition(':decrement', [
        style({ color: '#ef4444', transform: 'scale(0.8)' }),
        animate('300ms ease-out', style({ color: 'inherit', transform: 'scale(1)' }))
      ])
    ])
  ],
  template: `
    <div class="premium-card p-6 h-full flex flex-col group animate-slide-up">
      <!-- IMAGE BOX -->
      <div class="relative h-48 rounded-[2rem] overflow-hidden mb-6">
        <img [src]="crop.image" [alt]="crop.cropName" 
             class="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110">
        <div class="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/60 to-transparent"></div>
        <div class="absolute bottom-4 left-6">
          <span class="px-3 py-1 bg-emerald-500 text-white text-[10px] font-black uppercase tracking-widest rounded-lg">
            {{ crop.status || 'Verified' }}
          </span>
        </div>
      </div>

      <!-- CONTENT -->
      <div class="flex-1 space-y-4">
        <div class="flex justify-between items-start">
          <h3 class="text-xl font-black text-slate-800 tracking-tight group-hover:text-emerald-500 transition-colors uppercase">
            {{ crop.cropName }}
          </h3>
          <lucide-icon name="leaf" class="text-emerald-500 h-5 w-5"></lucide-icon>
        </div>

        <div class="flex items-center justify-between text-slate-400 text-[11px] font-black uppercase tracking-widest">
          <span>{{ crop.cropType }}</span>
          <span class="text-emerald-600">₹{{ crop.price }}/kg</span>
        </div>

        <!-- STOCK COUNTER -->
        <div class="p-4 bg-slate-900/50 rounded-2xl border border-white/5 flex items-center justify-between">
          <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Available Stock</span>
          <span class="text-lg font-black text-white" [@stockChange]="crop.quantity">
            {{ crop.quantity }}<span class="text-[10px] ml-1 opacity-50">KG</span>
          </span>
        </div>

        <!-- QUANTITY SELECTOR -->
        <div class="flex items-center space-x-4">
          <div class="flex-1 flex items-center justify-between bg-white/5 rounded-2xl p-2 border border-white/10">
            <button (click)="changeQty(-1)" 
                    class="w-10 h-10 rounded-xl hover:bg-white/10 text-white transition flex items-center justify-center font-bold"
                    [disabled]="qty() <= 1"> - </button>
            <span class="text-sm font-black text-white">{{ qty() }}</span>
            <button (click)="changeQty(1)"
                    class="w-10 h-10 rounded-xl hover:bg-white/10 text-white transition flex items-center justify-center font-bold"
                    [disabled]="qty() >= crop.quantity"> + </button>
          </div>
          
          <button (click)="onBuy()" 
                  [disabled]="crop.quantity === 0"
                  class="ripple flex-[1.5] py-4 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all"
                  [ngStyle]="{'background': crop.quantity > 0 ? 'linear-gradient(135deg, #10b981, #059669)' : '#1e293b'}"
                  [class]="crop.quantity > 0 ? 'text-white shadow-lg' : 'text-slate-500 cursor-not-allowed'">
            {{ crop.quantity > 0 ? 'Acquire Now' : 'Out of Stock' }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class CropCardComponent {
  @Input() crop!: Crop;
  @Output() buy = new EventEmitter<number>();

  qty = signal(1);

  changeQty(val: number) {
    const newQty = this.qty() + val;
    if (newQty >= 1 && newQty <= (this.crop.quantity || 0)) {
      this.qty.set(newQty);
    }
  }

  onBuy() {
    this.buy.emit(this.qty());
    this.qty.set(1);
  }
}
