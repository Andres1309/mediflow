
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
 * Contrato común para persistencia y gestión de casos.
 * Admite implementaciones síncronas (simulador) y asíncronas (API HTTP).
 */
export abstract class CaseDataGateway {
  abstract readonly cases: Signal<EmergencyCase[]>;
  abstract readonly stats: Signal<DashboardStats>;
  abstract readonly lastCreatedCase: Signal<EmergencyCase | null>;

  abstract loadDashboard(): Promise<void> | void;

  abstract loadCaseById(
    id: string,
  ): Promise<EmergencyCase> | EmergencyCase;

  abstract createCase(
    payload: CreateCasePayload,
  ): Promise<EmergencyCase> | EmergencyCase;

  abstract startNursingReview(
    caseId: string,
    actor: string,
  ): Promise<EmergencyCase | undefined> | EmergencyCase | undefined;

  abstract registerProfessionalAssessment(
    caseId: string,
    assessment: Omit<NursingAssessment, 'id' | 'recordedAt' | 'updatedAt'>,
    options?: SaveNursingAssessmentOptions,
  ): Promise<EmergencyCase | undefined> | EmergencyCase | undefined;

  abstract startMedicalAttention(
    caseId: string,
    payload: StartMedicalAttentionPayload,
  ): Promise<EmergencyCase | undefined> | EmergencyCase | undefined;

  abstract completeMedicalAttention(
    caseId: string,
    payload: CompleteMedicalAttentionPayload,
  ): Promise<EmergencyCase | undefined> | EmergencyCase | undefined;

  abstract getCaseHistory(
    caseId: string,
  ): Promise<CaseHistory[]> | CaseHistory[];
}
