
import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import {
  CaseHistory,
  CompleteMedicalAttentionPayload,
  CreateCasePayload,
  DashboardStats,
  EmergencyCase,
  NursingAssessment,
  StartMedicalAttentionPayload,
} from '../models';
import { CaseDataGateway, SaveNursingAssessmentOptions } from './case-data.gateway';
import { CaseApiService } from './case-api.service';

const EMPTY_STATS: DashboardStats = {
  totalReceived: 0,
  pendingNursingReview: 0,
  nursingReviewInProgress: 0,
  pendingMedicalAttention: 0,
  medicalAttentionInProgress: 0,
  completed: 0,
};

@Injectable({
  providedIn: 'root',
})
export class CaseApiGateway extends CaseDataGateway {
  private readonly api = inject(CaseApiService);

  private readonly casesState = signal<EmergencyCase[]>([]);
  private readonly statsState = signal<DashboardStats>(EMPTY_STATS);
  private readonly lastCreatedCaseState = signal<EmergencyCase | null>(null);

  readonly cases = this.casesState.asReadonly();
  readonly stats = this.statsState.asReadonly();
  readonly lastCreatedCase = this.lastCreatedCaseState.asReadonly();

  async loadDashboard(): Promise<void> {
    const [response, stats] = await Promise.all([
      firstValueFrom(this.api.getCases(100)),
      firstValueFrom(this.api.getDashboardStats()),
    ]);

    this.casesState.set(response.items);
    this.statsState.set(stats);
  }

  async loadCaseById(id: string): Promise<EmergencyCase> {
    const emergencyCase = await firstValueFrom(this.api.getCaseById(id));
    this.upsertCase(emergencyCase);
    return emergencyCase;
  }

    async createCase(payload: CreateCasePayload): Promise<EmergencyCase> {
    const createdCase = await firstValueFrom(this.api.createCase(payload));

    this.upsertCase(createdCase);
    this.lastCreatedCaseState.set(createdCase);

    await this.refreshStats();

    try {
      const analyzedCase = await firstValueFrom(
        this.api.analyzeCase(createdCase.id),
      );

      this.upsertCase(analyzedCase);
      this.lastCreatedCaseState.set(analyzedCase);

      return analyzedCase;
    } catch (error) {
      console.error('Error al analizar el caso con Bedrock:', error);

      return createdCase;
    }
  }

  async startNursingReview(
    caseId: string,
    actor: string,
  ): Promise<EmergencyCase> {
    const updatedCase = await firstValueFrom(
      this.api.startNursingReview(caseId, actor),
    );

    return this.applyUpdatedCase(updatedCase);
  }

  async registerProfessionalAssessment(
    caseId: string,
    assessment: Omit<NursingAssessment, 'id' | 'recordedAt' | 'updatedAt'>,
    options?: SaveNursingAssessmentOptions,
  ): Promise<EmergencyCase> {
    const updatedCase = await firstValueFrom(
      this.api.registerProfessionalAssessment(caseId, assessment, options),
    );

    return this.applyUpdatedCase(updatedCase);
  }

  async startMedicalAttention(
    caseId: string,
    payload: StartMedicalAttentionPayload,
  ): Promise<EmergencyCase> {
    const updatedCase = await firstValueFrom(
      this.api.startMedicalAttention(caseId, payload),
    );

    return this.applyUpdatedCase(updatedCase);
  }

  async completeMedicalAttention(
    caseId: string,
    payload: CompleteMedicalAttentionPayload,
  ): Promise<EmergencyCase> {
    const updatedCase = await firstValueFrom(
      this.api.completeMedicalAttention(caseId, payload),
    );

    return this.applyUpdatedCase(updatedCase);
  }

  async getCaseHistory(caseId: string): Promise<CaseHistory[]> {
    return firstValueFrom(this.api.getCaseHistory(caseId));
  }

  private async applyUpdatedCase(
    emergencyCase: EmergencyCase,
  ): Promise<EmergencyCase> {
    this.upsertCase(emergencyCase);
    await this.refreshStats();
    return emergencyCase;
  }

  private upsertCase(emergencyCase: EmergencyCase): void {
    this.casesState.update((currentCases) => {
      const existingIndex = currentCases.findIndex(
        (item) => item.id === emergencyCase.id,
      );

      if (existingIndex === -1) {
        return [emergencyCase, ...currentCases];
      }

      return currentCases.map((item) =>
        item.id === emergencyCase.id ? emergencyCase : item,
      );
    });
  }

  private async refreshStats(): Promise<void> {
    const stats = await firstValueFrom(this.api.getDashboardStats());
    this.statsState.set(stats);
  }
}
