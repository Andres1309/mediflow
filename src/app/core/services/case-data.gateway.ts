import { Signal } from '@angular/core';
import {
  CaseHistory,
  CompleteMedicalAttentionPayload,
  CreateCasePayload,
  DashboardStats,
  EmergencyCase,
  NursingAssessment,
  StartMedicalAttentionPayload,
} from '../models';

export interface SaveNursingAssessmentOptions {
  isCorrection?: boolean;
}

/**
 * Abstraction layer for emergency case persistence and workflow state transitions.
 */
export abstract class CaseDataGateway {
  abstract readonly cases: Signal<EmergencyCase[]>;
  abstract readonly stats: Signal<DashboardStats>;
  abstract readonly lastCreatedCase: Signal<EmergencyCase | null>;

  abstract createCase(payload: CreateCasePayload): EmergencyCase;
  abstract getAllCases(): EmergencyCase[];
  abstract getCaseById(id: string): EmergencyCase | undefined;

  abstract startNursingReview(caseId: string, actor: string): EmergencyCase | undefined;
  abstract registerProfessionalAssessment(
    caseId: string,
    assessment: Omit<NursingAssessment, 'id' | 'recordedAt' | 'updatedAt'>,
    options?: SaveNursingAssessmentOptions
  ): EmergencyCase | undefined;

  abstract startMedicalAttention(
    caseId: string,
    payload: StartMedicalAttentionPayload
  ): EmergencyCase | undefined;
  abstract completeMedicalAttention(
    caseId: string,
    payload: CompleteMedicalAttentionPayload
  ): EmergencyCase | undefined;

  abstract getCaseHistory(caseId: string): CaseHistory[];
}
