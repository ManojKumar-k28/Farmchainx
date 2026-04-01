import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class FileUploadService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  /**
   * Upload a file to the backend
   */
  uploadFile(file: File, endpoint: string): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    console.log(`[FileUpload] Uploading file to ${this.baseUrl}${endpoint}`);
    return this.http.post(`${this.baseUrl}${endpoint}`, formData);
  }

  /**
   * Upload multiple files
   */
  uploadMultipleFiles(files: File[], endpoint: string): Observable<any> {
    const formData = new FormData();
    files.forEach(file => {
      formData.append('files', file);
    });

    console.log(`[FileUpload] Uploading ${files.length} files to ${this.baseUrl}${endpoint}`);
    return this.http.post(`${this.baseUrl}${endpoint}`, formData);
  }

  /**
   * Upload image for AI analysis - DISABLED FOR NOW
   * Use backend API instead of Python Flask service
   */
  uploadImageForAI(file: File): Observable<any> {
    // Disabled Python AI module integration
    // Instead, use the backend API for image analysis
    const formData = new FormData();
    formData.append('image', file);

    console.log('[FileUpload] Uploading image for analysis to backend API');
    return this.http.post(`${this.baseUrl}/analysis/predict`, formData);
  }
}
