import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_CONFIG } from '../config/api.config';
import {
  CaseHistory,
  CompleteMedicalAttentionPayload,
  CreateCasePayload,
  DashboardStats,
  EmergencyCase,
  NursingAssessment,
  StartMedicalAttentionPayload,
} from '../models';

import { SaveNursingAssessmentOptions } from './case-data.gateway';

export interface CasesResponse {
  items: EmergencyCase[];
  count: number;
  nextToken: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class CaseApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${API_CONFIG.baseUrl}/cases`;

  getCases(limit = 50, nextToken?: string): Observable<CasesResponse> {
    let params = new HttpParams().set('limit', limit);

    if (nextToken) {
      params = params.set('nextToken', nextToken);
    }

    return this.http.get<CasesResponse>(this.baseUrl, { params });
  }

  getCaseById(id: string): Observable<EmergencyCase> {
    return this.http.get<EmergencyCase>(`${this.baseUrl}/${encodeURIComponent(id)}`);
  }

    createCase(payload: CreateCasePayload): Observable<EmergencyCase> {
    return this.http.post<EmergencyCase>(this.baseUrl, payload);
  }

  analyzeCase(caseId: string): Observable<EmergencyCase> {
    return this.http.post<EmergencyCase>(
      `${this.baseUrl}/${encodeURIComponent(caseId)}/ai-analysis`,
      {}
    );
  }

  startNursingReview(caseId: string, actor: string): Observable<EmergencyCase> {
    return this.http.post<EmergencyCase>(
      `${this.baseUrl}/${encodeURIComponent(caseId)}/nursing-review`,
      { actor },
    );
  }

  registerProfessionalAssessment(
    caseId: string,
    assessment: Omit<NursingAssessment, 'id' | 'recordedAt' | 'updatedAt'>,
    options?: SaveNursingAssessmentOptions,
  ): Observable<EmergencyCase> {
    return this.http.put<EmergencyCase>(
      `${this.baseUrl}/${encodeURIComponent(caseId)}/assessment`,
      {
        ...assessment,
        ...(options?.isCorrection ? { isCorrection: true } : {}),
      },
    );
  }

  startMedicalAttention(
    caseId: string,
    payload: StartMedicalAttentionPayload,
  ): Observable<EmergencyCase> {
    return this.http.put<EmergencyCase>(
      `${this.baseUrl}/${encodeURIComponent(caseId)}/medical-attention`,
      payload,
    );
  }

  completeMedicalAttention(
    caseId: string,
    payload: CompleteMedicalAttentionPayload,
  ): Observable<EmergencyCase> {
    return this.http.put<EmergencyCase>(
      `${this.baseUrl}/${encodeURIComponent(caseId)}/medical-attention/completion`,
      payload,
    );
  }

  getCaseHistory(caseId: string): Observable<CaseHistory[]> {
    return this.http.get<CaseHistory[]>(`${this.baseUrl}/${encodeURIComponent(caseId)}/history`);
  }

  getDashboardStats(): Observable<DashboardStats> {
    return this.http.get<DashboardStats>(`${API_CONFIG.baseUrl}/dashboard/stats`);
  }
}
