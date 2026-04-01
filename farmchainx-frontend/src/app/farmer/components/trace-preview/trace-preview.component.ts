import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-trace-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './trace-preview.component.html'
})
export class TracePreviewComponent {

  traces: any[] = [];
  batchMeta: any = {};
  loading = false;

  private _batchId: string | null = null;

  @Input()
  set batchId(value: string | null) {
    if (value && value !== this._batchId) {
      this._batchId = value;
      this.loadTrace();
    }
  }

  get batchId(): string | null {
    return this._batchId;
  }

  @Input()
  set traceRenderKey(val: number) {
    if (this._batchId) {
      this.loadTrace();
    }
  }

  constructor(private http: HttpClient) { }

  private loadTrace(): void {
    if (!this._batchId) return;

    this.loading = true;
    this.traces = [];

    this.http
      .get<any>(`${environment.apiUrl}/batches/${this._batchId}/trace`)
      .subscribe({
        next: res => {
          // Parse ApiResponse format { success: true, data: { traces: [...], farmerId: ..., etc } }
          const data = res?.data || res || {};
          this.traces = data.traces || [];
          this.batchMeta = {
            farmerId: data.farmerId,
            distributorId: data.distributorId,
            cropType: data.cropType
          };
          this.loading = false;
        },
        error: err => {
          console.error('Trace load failed', err);
          this.traces = [];
          this.loading = false;
        }
      });
  }
}
