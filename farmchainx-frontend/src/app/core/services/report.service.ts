import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ChartData {
  id: string;
  title: string;
  type: 'line' | 'bar' | 'pie' | 'doughnut';
  labels: string[];
  datasets: {
    label: string;
    data: number[];
  }[];
}

export interface ReportResponse {
  role: string;
  charts: ChartData[];
  keyMetrics: { [key: string]: any };
}

@Injectable({
  providedIn: 'root'
})
export class ReportService {
  private apiUrl = `${environment.apiUrl}/reports`;

  constructor(private http: HttpClient) {}

  getFarmerReport(farmerId: string): Observable<ReportResponse> {
    return this.http.get<ReportResponse>(`${this.apiUrl}/farmer/${farmerId}`);
  }

  getConsumerReport(consumerId: string): Observable<ReportResponse> {
    return this.http.get<ReportResponse>(`${this.apiUrl}/consumer/${consumerId}`);
  }

  getDistributorReport(distributorId: string): Observable<ReportResponse> {
    return this.http.get<ReportResponse>(`${this.apiUrl}/distributor/${distributorId}`);
  }

  getAdminReport(): Observable<ReportResponse> {
    return this.http.get<ReportResponse>(`${this.apiUrl}/admin`);
  }

  exportToExcel(data: any[], fileName: string): void {
    const ws: XLSX.WorkSheet = XLSX.utils.json_to_sheet(data);
    const wb: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Report');
    XLSX.writeFile(wb, `${fileName}.xlsx`);
  }

  exportToPdf(title: string, columns: string[], data: any[][], fileName: string): void {
    const doc = new jsPDF();
    
    // Add Brand Name and Report Title
    doc.setFontSize(22);
    doc.setTextColor(34, 197, 94); // Emerald 500
    doc.text('FarmChainX', 14, 15);
    
    doc.setFontSize(14);
    doc.setTextColor(100);
    doc.text(title, 14, 25);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 32);

    autoTable(doc, {
      head: [columns],
      body: data,
      startY: 40,
      theme: 'grid',
      headStyles: { fillColor: [34, 197, 94] },
      margin: { top: 40 }
    });
    
    doc.save(`${fileName}.pdf`);
  }
}
