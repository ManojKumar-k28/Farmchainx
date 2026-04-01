import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { QualityService } from '../../core/services/quality.service';
import { LanguageService } from '../../core/services/language.service';

@Component({
  selector: 'app-crop-quality-analysis',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
      <div class="flex items-center justify-between mb-6">
        <h3 class="text-xl font-black text-gray-900">🛡️ {{ t('quality_analysis') }}</h3>
        <span *ngIf="lastResult"
          [class]="getGradeClass(lastResult.qualityGrade)"
          class="px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest">
          {{ lastResult.qualityGrade }}
        </span>
      </div>

      <!-- INPUT FORM -->
      <div *ngIf="!lastResult" class="space-y-6">

        <!-- Section: Crop Condition -->
        <div>
          <p class="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-3">Crop Condition</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase">Freshness (0-100)</label>
              <input type="range" [(ngModel)]="freshness" min="0" max="100" class="w-full accent-emerald-500" />
              <div class="flex justify-between text-xs text-gray-400"><span>Wilted</span><span class="font-bold text-emerald-600">{{ freshness }}%</span><span>Fresh</span></div>
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase">Size Uniformity (0-100)</label>
              <input type="range" [(ngModel)]="size" min="0" max="100" class="w-full accent-blue-500" />
              <div class="flex justify-between text-xs text-gray-400"><span>Uneven</span><span class="font-bold text-blue-600">{{ size }}%</span><span>Uniform</span></div>
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase">Moisture Level (0-100)</label>
              <input type="range" [(ngModel)]="moisture" min="0" max="100" class="w-full accent-cyan-500" />
              <div class="flex justify-between text-xs text-gray-400"><span>Dry</span><span class="font-bold text-cyan-600">{{ moisture }}%</span><span>Wet</span></div>
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase">Physical Damage (0-100)</label>
              <input type="range" [(ngModel)]="damage" min="0" max="100" class="w-full accent-rose-500" />
              <div class="flex justify-between text-xs text-gray-400"><span>None</span><span class="font-bold text-rose-600">{{ damage }}%</span><span>Severe</span></div>
            </div>
          </div>
        </div>

        <!-- Section: Farmer-Specific Metrics -->
        <div>
          <p class="text-[11px] font-black text-gray-400 uppercase tracking-widest mb-3">Farm Quality Metrics</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase">Pest Level (0=None, 100=Heavy)</label>
              <input type="range" [(ngModel)]="pestLevel" min="0" max="100" class="w-full accent-orange-500" />
              <div class="flex justify-between text-xs text-gray-400"><span>Pest-Free</span><span class="font-bold text-orange-600">{{ pestLevel }}%</span><span>Heavily Infested</span></div>
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase">Organic Level (0-100)</label>
              <input type="range" [(ngModel)]="organicLevel" min="0" max="100" class="w-full accent-lime-500" />
              <div class="flex justify-between text-xs text-gray-400"><span>Chemical</span><span class="font-bold text-lime-600">{{ organicLevel }}%</span><span>Fully Organic</span></div>
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase">Nutritional Value (0-100)</label>
              <input type="range" [(ngModel)]="nutrition" min="0" max="100" class="w-full accent-purple-500" />
              <div class="flex justify-between text-xs text-gray-400"><span>Low</span><span class="font-bold text-purple-600">{{ nutrition }}%</span><span>High</span></div>
            </div>
            <div class="space-y-1">
              <label class="text-xs font-bold text-gray-500 uppercase">Storage Condition</label>
              <select [(ngModel)]="storage" class="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm font-semibold bg-gray-50 focus:outline-none focus:ring-2 focus:ring-emerald-400">
                <option value="Ambient">Ambient (Room Temp)</option>
                <option value="Dry">Dry Storage</option>
                <option value="Cold">Cold Storage (Refrigerated)</option>
                <option value="Deep-Frozen">Deep Frozen</option>
              </select>
            </div>
          </div>
        </div>

        <button (click)="analyze()" [disabled]="loading"
          class="w-full bg-black text-white py-4 rounded-2xl font-bold uppercase tracking-widest hover:bg-gray-800 transition-all active:scale-[0.98] disabled:opacity-50">
          {{ loading ? 'Analyzing...' : '🔬 Run Quality Analysis' }}
        </button>
      </div>

      <!-- RESULTS -->
      <div *ngIf="lastResult" class="animate-fade-in space-y-5">

        <!-- Final Score Hero -->
        <div class="p-6 rounded-2xl text-center relative overflow-hidden"
          [ngClass]="{
            'bg-emerald-500': lastResult.finalQualityScore >= 88,
            'bg-emerald-400': lastResult.finalQualityScore >= 75 && lastResult.finalQualityScore < 88,
            'bg-blue-400':    lastResult.finalQualityScore >= 62 && lastResult.finalQualityScore < 75,
            'bg-amber-400':   lastResult.finalQualityScore >= 48 && lastResult.finalQualityScore < 62,
            'bg-rose-500':    lastResult.finalQualityScore < 48
          }">
          <div class="text-white/70 text-[10px] font-black uppercase tracking-widest mb-1">Final Quality Score</div>
          <div class="text-7xl font-black text-white">{{ fmt(lastResult.finalQualityScore, 1) }}</div>
          <div class="text-white/80 text-xs font-bold mt-1">/ 100</div>
          <div class="mt-3 inline-block px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-black/20 text-white">
            {{ lastResult.qualityGrade }}
          </div>
        </div>

        <!-- Formula Breakdown -->
        <div class="bg-gray-50 rounded-2xl p-4 border border-gray-100">
          <p class="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Score Breakdown (Formula Components)</p>

          <!-- Base Score row -->
          <div class="flex items-center justify-between text-xs mb-1">
            <span class="text-gray-500 font-semibold">📊 Weighted Base Score</span>
            <span class="font-black text-gray-700">{{ fmt(lastResult.weightedBaseScore, 1) }} / 100</span>
          </div>
          <div class="h-1.5 w-full bg-gray-200 rounded-full mb-4">
            <div class="h-full bg-gray-500 rounded-full transition-all duration-700"
              [style.width]="lastResult.weightedBaseScore + '%'"></div>
          </div>

          <!-- Component bars -->
          <div class="space-y-3">
            <div *ngFor="let item of getBreakdownItems()" class="flex items-center gap-3">
              <div class="w-28 shrink-0">
                <div class="text-[10px] font-black text-gray-500 uppercase">{{ item.label }}</div>
                <div class="text-[9px] text-gray-400">weight: {{ item.weight }}</div>
              </div>
              <div class="flex-1 h-2.5 bg-gray-200 rounded-full overflow-hidden">
                <div class="h-full rounded-full transition-all duration-700"
                  [style.width]="item.score + '%'"
                  [ngClass]="item.barColor"></div>
              </div>
              <div class="w-10 text-right text-xs font-black" [ngClass]="item.textColor">
                {{ fmt(item.score, 0) }}%
              </div>
            </div>
          </div>

          <!-- Multipliers row -->
          <div class="mt-4 pt-4 border-t border-gray-200 grid grid-cols-2 gap-3">
            <div class="bg-white rounded-xl p-3 border border-gray-100">
              <div class="text-[9px] font-black text-gray-400 uppercase tracking-wider mb-1">Storage Bonus</div>
              <div class="text-sm font-black" [ngClass]="lastResult.storageMultiplier > 1 ? 'text-emerald-600' : 'text-gray-500'">
                ×{{ fmt(lastResult.storageMultiplier, 2) }}
              </div>
              <div class="text-[9px] text-gray-400">{{ lastResult.storageCondition }}</div>
            </div>
            <div class="bg-white rounded-xl p-3 border border-gray-100">
              <div class="text-[9px] font-black text-gray-400 uppercase tracking-wider mb-1">Safety Penalty</div>
              <div class="text-sm font-black" [ngClass]="lastResult.penaltyFactor < 0.95 ? 'text-rose-600' : 'text-emerald-600'">
                ×{{ fmt(lastResult.penaltyFactor, 3) }}
              </div>
              <div class="text-[9px] text-gray-400">{{ lastResult.penaltyFactor < 0.95 ? 'Deductions applied' : 'No deduction' }}</div>
            </div>
          </div>
        </div>

        <!-- Recommendation -->
        <div *ngIf="lastResult.recommendation" class="p-4 bg-amber-50 border border-amber-100 rounded-2xl flex gap-3 items-start">
          <span class="text-xl shrink-0">💡</span>
          <div>
            <div class="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-1">Farmer Recommendation</div>
            <div class="text-sm font-semibold text-gray-800">{{ lastResult.recommendation }}</div>
          </div>
        </div>

        <!-- Export buttons -->
        <div class="flex gap-3">
          <button (click)="exportPdf()" class="flex-1 bg-gray-100 text-gray-900 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-gray-200 transition-all">
            📄 {{ t('download_pdf') }}
          </button>
          <button (click)="exportExcel()" class="flex-1 bg-gray-100 text-gray-900 py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-gray-200 transition-all">
            📊 {{ t('export_excel') }}
          </button>
        </div>
        <button (click)="lastResult = null" class="w-full text-gray-400 text-[10px] font-bold uppercase tracking-widest py-2 hover:text-gray-600">
          ↩ Clear & Re-analyze
        </button>
      </div>
    </div>
  `,
  styles: [`
    .animate-fade-in { animation: fadeIn 0.4s ease-out; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    select { appearance: auto; }
  `]
})
export class CropQualityAnalysisComponent {
  @Input() cropId!: number;

  // Crop condition defaults (realistic median values)
  freshness = 85;
  size = 80;
  moisture = 70;
  damage = 10;

  // Farmer-specific defaults
  pestLevel = 5;
  organicLevel = 80;
  nutrition = 75;
  storage = 'Ambient';

  loading = false;
  lastResult: any = null;

  constructor(
    private qualityService: QualityService,
    private langService: LanguageService
  ) { }

  t(key: string): string {
    return this.langService.translate(key);
  }

  /** Safe number formatter — replaces ?.toFixed() in templates */
  fmt(value: number | null | undefined, decimals = 0): string {
    if (value == null || isNaN(value)) return '0';
    return Number(value).toFixed(decimals);
  }

  async analyze() {
    this.loading = true;
    try {
      this.lastResult = await this.qualityService.evaluateCrop(
        this.cropId,
        this.freshness,
        this.size,
        this.moisture,
        this.damage,
        this.pestLevel,
        this.organicLevel,
        this.nutrition,
        this.storage
      );
    } catch (err) {
      alert('Quality analysis failed. Please check your connection and try again.');
      console.error('Quality analysis error:', err);
    } finally {
      this.loading = false;
    }
  }

  exportPdf() {
    this.qualityService.exportPdf(this.cropId);
  }

  exportExcel() {
    this.qualityService.exportExcel(this.cropId);
  }

  getGradeClass(grade: string) {
    if (grade?.includes('A+')) return 'bg-emerald-600 text-white';
    if (grade?.includes('A')) return 'bg-emerald-500 text-white';
    if (grade?.includes('B')) return 'bg-blue-500 text-white';
    if (grade?.includes('C')) return 'bg-amber-500 text-white';
    return 'bg-rose-500 text-white';
  }

  getBreakdownItems(): Array<{ label: string; weight: string; score: number; barColor: string; textColor: string }> {
    if (!this.lastResult) return [];
    const r = this.lastResult;
    return [
      {
        label: 'Freshness',
        weight: '25%',
        score: r.freshnessScore ?? 0,
        barColor: 'bg-emerald-500',
        textColor: 'text-emerald-700'
      },
      {
        label: 'Dmg Avoid',
        weight: '20%',
        score: r.damageAvoidanceScore ?? (100 - (r.damageScore ?? 0)),
        barColor: r.damageScore > 30 ? 'bg-rose-500' : 'bg-emerald-500',
        textColor: r.damageScore > 30 ? 'text-rose-600' : 'text-emerald-700'
      },
      {
        label: 'Pest Avoid',
        weight: '15%',
        score: r.pestAvoidanceScore ?? (100 - (r.pestLevel ?? 0)),
        barColor: r.pestLevel > 25 ? 'bg-orange-500' : 'bg-emerald-500',
        textColor: r.pestLevel > 25 ? 'text-orange-600' : 'text-emerald-700'
      },
      {
        label: 'Size Unif.',
        weight: '12%',
        score: r.sizeScore ?? 0,
        barColor: 'bg-blue-500',
        textColor: 'text-blue-700'
      },
      {
        label: 'Organic',
        weight: '10%',
        score: r.organicLevel ?? 0,
        barColor: 'bg-lime-500',
        textColor: 'text-lime-700'
      },
      {
        label: 'Moisture',
        weight: '10%',
        score: r.moistureOptimalityScore ?? 0,
        barColor: 'bg-cyan-500',
        textColor: 'text-cyan-700'
      },
      {
        label: 'Nutrition',
        weight: '8%',
        score: r.nutritionalValue ?? 0,
        barColor: 'bg-purple-500',
        textColor: 'text-purple-700'
      }
    ];
  }
}
