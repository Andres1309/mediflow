import { Injectable, Signal, computed, inject, signal } from '@angular/core';
import {
  CaseHistory,
  CompleteMedicalAttentionPayload,
  CreateCasePayload,
  DashboardStats,
  EmergencyCase,
  MedicalAttention,
  NursingAssessment,
  OperationalStatus,
  StartMedicalAttentionPayload,
} from '../models';
import { AiAnalysisGateway } from './ai-analysis.gateway';
import { CaseDataGateway, SaveNursingAssessmentOptions } from './case-data.gateway';
import { INITIAL_MOCK_CASES } from './mock-cases.data';

@Injectable({
  providedIn: 'root',
})
export class CaseSimulationService extends CaseDataGateway {
  private readonly aiGateway = inject(AiAnalysisGateway);

  private readonly casesState = signal<EmergencyCase[]>(
    INITIAL_MOCK_CASES.map((item) => structuredClone(item)),
  );
  private readonly lastCreatedCaseState = signal<EmergencyCase | null>(null);
  private sequenceCounter = INITIAL_MOCK_CASES.length + 1;

  readonly cases: Signal<EmergencyCase[]> = this.casesState.asReadonly();
  readonly lastCreatedCase: Signal<EmergencyCase | null> = this.lastCreatedCaseState.asReadonly();

  loadDashboard(): void {
  }

  loadCaseById(id: string): EmergencyCase {
    const emergencyCase = this.getCaseById(id);

    if (!emergencyCase) {
      throw new Error(`No se encontró el caso con identificador ${id}.`);
    }

    return emergencyCase;
  }

  readonly stats: Signal<DashboardStats> = computed(() => {
    const items = this.casesState();
    return {
      totalReceived: items.length,
      pendingNursingReview: items.filter(
        (c) =>
          c.operationalStatus === 'PENDING_NURSING_REVIEW' || c.operationalStatus === 'RECIBIDO',
      ).length,
      nursingReviewInProgress: items.filter(
        (c) => c.operationalStatus === 'NURSING_REVIEW_IN_PROGRESS',
      ).length,
      pendingMedicalAttention: items.filter(
        (c) => c.operationalStatus === 'PENDING_MEDICAL_ATTENTION',
      ).length,
      medicalAttentionInProgress: items.filter(
        (c) => c.operationalStatus === 'MEDICAL_ATTENTION_IN_PROGRESS',
      ).length,
      completed: items.filter((c) => c.operationalStatus === 'COMPLETED').length,
    };
  });

  override createCase(payload: CreateCasePayload): EmergencyCase {
    const nowIso = new Date().toISOString();
    const seq = this.sequenceCounter++;
    const paddedSeq = String(seq).padStart(4, '0');
    const year = new Date().getFullYear();
    const caseId = `case-mf-${paddedSeq}`;
    const caseNumber = `MF-${year}-${paddedSeq}`;

    const { summary: aiSummary, alertSignals } = this.aiGateway.analyzeCaseIntake(
      payload,
      nowIso,
      caseId,
    );

    const newCase: EmergencyCase = {
      id: caseId,
      caseNumber,
      registeredAt: nowIso,
      operationalStatus: 'PENDING_NURSING_REVIEW',
      patient: {
        id: `pat-${paddedSeq}`,
        documentType: payload.documentType,
        documentNumber: payload.documentNumber.trim(),
        firstName: payload.firstName.trim(),
        lastName: payload.lastName.trim(),
        birthDate: payload.birthDate,
        sex: payload.sex || undefined,
        phone: payload.phone.trim(),
        healthEntity: payload.healthEntity || undefined,
        healthEntityOther:
          payload.healthEntity === 'Otra'
            ? payload.healthEntityOther?.trim() || undefined
            : undefined,
        email: payload.email?.trim() || undefined,
      },
      chiefComplaint: payload.chiefComplaint.trim(),
      symptomsDescription: payload.symptomsDescription.trim(),
      symptomOnsetAt: payload.symptomOnsetAt,
      previouslyTreatedForReason: payload.previouslyTreatedForReason,
      medicalHistory: payload.medicalHistory?.trim() || undefined,
      currentMedications: payload.currentMedications?.trim() || undefined,
      knownAllergies: payload.knownAllergies?.trim() || undefined,
      aiSummary,
      alertSignals,
      history: [
        {
          id: `hist-${paddedSeq}-1`,
          caseId,
          actionType: 'PATIENT_REGISTERED',
          title: 'Registro del paciente',
          description: `El paciente completó el pre-registro ${caseNumber} con motivo: ${payload.chiefComplaint.trim()}. Caso en espera de revisión de enfermería.`,
          actor: 'Portal Paciente MediFlow',
          timestamp: nowIso,
        },
      ],
    };

    this.casesState.update((current) => [newCase, ...current]);
    this.lastCreatedCaseState.set(newCase);
    return newCase;
  }

  getAllCases(): EmergencyCase[] {
    return this.casesState();
  }

  getCaseById(id: string): EmergencyCase | undefined {
    return this.casesState().find((c) => c.id === id || c.caseNumber === id);
  }

  override startNursingReview(caseId: string, actor: string): EmergencyCase | undefined {
    const existing = this.getCaseById(caseId);
    if (!existing) {
      return undefined;
    }

    if (
      existing.operationalStatus !== 'RECIBIDO' &&
      existing.operationalStatus !== 'PENDING_NURSING_REVIEW'
    ) {
      return existing;
    }

    const nowIso = new Date().toISOString();
    const responsible = actor.trim() || 'Personal de Enfermería';
    const reviewEntry: CaseHistory = {
      id: this.buildHistoryId('nurs-rev'),
      caseId: existing.id,
      actionType: 'NURSING_REVIEW_STARTED',
      title: 'Inicio de revisión de enfermería',
      description: 'Enfermería inició la revisión clínica y documental del caso.',
      actor: responsible,
      timestamp: nowIso,
    };

    return this.updateCaseById(existing.id, (item) => ({
      ...item,
      operationalStatus: 'NURSING_REVIEW_IN_PROGRESS',
      history: [...item.history, reviewEntry],
    }));
  }

  override registerProfessionalAssessment(
    caseId: string,
    assessment: Omit<NursingAssessment, 'id' | 'recordedAt' | 'updatedAt'>,
    options?: SaveNursingAssessmentOptions,
  ): EmergencyCase | undefined {
    const existing = this.getCaseById(caseId);
    if (!existing) {
      return undefined;
    }

    const isCorrection = options?.isCorrection === true;
    if (existing.professionalAssessment && !isCorrection) {
      throw new Error(
        'La valoración inicial de enfermería ya fue registrada. Utiliza la acción explícita de corrección o actualización.',
      );
    }

    const nowIso = new Date().toISOString();
    const responsible = assessment.responsibleProfessional.trim();
    const observations = assessment.observations.trim();

    const savedAssessment: NursingAssessment = existing.professionalAssessment
      ? {
          ...existing.professionalAssessment,
          responsibleProfessional: responsible,
          observations,
          triageClassification: assessment.triageClassification,
          assessedAt: assessment.assessedAt,
          updatedAt: nowIso,
        }
      : {
          id: `assess-${Date.now()}`,
          responsibleProfessional: responsible,
          observations,
          triageClassification: assessment.triageClassification,
          assessedAt: assessment.assessedAt,
          recordedAt: nowIso,
        };

    const newEntries: CaseHistory[] = [];
    const hasStartedNursingReview = existing.history.some(
      (entry) => entry.actionType === 'NURSING_REVIEW_STARTED',
    );

    if (!hasStartedNursingReview) {
      newEntries.push({
        id: this.buildHistoryId('nurs-rev'),
        caseId: existing.id,
        actionType: 'NURSING_REVIEW_STARTED',
        title: 'Inicio de revisión de enfermería',
        description:
          'Enfermería revisó la información del paciente antes de registrar la valoración.',
        actor: responsible,
        timestamp: nowIso,
      });
    }

    newEntries.push({
      id: this.buildHistoryId('assess'),
      caseId: existing.id,
      actionType: 'NURSING_ASSESSMENT_RECORDED',
      title: isCorrection
        ? 'Actualización de valoración de enfermería'
        : 'Valoración de enfermería registrada',
      description: isCorrection
        ? `Valoración actualizada explícitamente por ${responsible}.`
        : `Valoración clínica documentada por ${responsible}.`,
      actor: responsible,
      timestamp: nowIso,
    });

    newEntries.push({
      id: this.buildHistoryId('triage'),
      caseId: existing.id,
      actionType: 'TRIAGE_ASSIGNED',
      title: `Asignación manual de Triage ${savedAssessment.triageClassification}`,
      description: isCorrection
        ? `Nivel de triage actualizado manualmente a Triage ${savedAssessment.triageClassification}.`
        : `Clasificación clínica Triage ${savedAssessment.triageClassification} asignada manualmente. Caso pasa a Pendiente de atención médica.`,
      actor: responsible,
      timestamp: nowIso,
    });

    const nextStatus: OperationalStatus =
      existing.operationalStatus === 'MEDICAL_ATTENTION_IN_PROGRESS' ||
      existing.operationalStatus === 'COMPLETED'
        ? existing.operationalStatus
        : 'PENDING_MEDICAL_ATTENTION';

    return this.updateCaseById(existing.id, (item) => ({
      ...item,
      operationalStatus: nextStatus,
      professionalAssessment: savedAssessment,
      history: [...item.history, ...newEntries],
    }));
  }

  override startMedicalAttention(
    caseId: string,
    payload: StartMedicalAttentionPayload,
  ): EmergencyCase | undefined {
    const existing = this.getCaseById(caseId);
    if (!existing) {
      return undefined;
    }

    if (!existing.professionalAssessment) {
      throw new Error(
        'El caso requiere valoración y clasificación de triage de enfermería antes de iniciar atención médica.',
      );
    }

    if (existing.operationalStatus !== 'PENDING_MEDICAL_ATTENTION') {
      return existing;
    }

    const nowIso = new Date().toISOString();
    const physician = payload.attendingPhysician.trim();
    const medicalRecord: MedicalAttention = {
      id: `med-${Date.now()}`,
      attendingPhysician: physician,
      startedAt: payload.startedAt,
      medicalObservations: payload.medicalObservations?.trim() || undefined,
      recordedAt: nowIso,
    };

    const startEntry: CaseHistory = {
      id: this.buildHistoryId('med-start'),
      caseId: existing.id,
      actionType: 'MEDICAL_ATTENTION_STARTED',
      title: 'Inicio de atención médica',
      description: `${physician} inició la atención médica (Triage ${existing.professionalAssessment.triageClassification}).`,
      actor: physician,
      timestamp: nowIso,
    };

    return this.updateCaseById(existing.id, (item) => ({
      ...item,
      operationalStatus: 'MEDICAL_ATTENTION_IN_PROGRESS',
      medicalAttention: medicalRecord,
      history: [...item.history, startEntry],
    }));
  }

  override completeMedicalAttention(
    caseId: string,
    payload: CompleteMedicalAttentionPayload,
  ): EmergencyCase | undefined {
    const existing = this.getCaseById(caseId);
    if (!existing || !existing.medicalAttention) {
      return existing;
    }

    if (existing.operationalStatus !== 'MEDICAL_ATTENTION_IN_PROGRESS') {
      return existing;
    }

    const nowIso = new Date().toISOString();
    const physician = existing.medicalAttention.attendingPhysician;
    const completedMedicalRecord: MedicalAttention = {
      ...existing.medicalAttention,
      completedAt: payload.completedAt,
      medicalObservations: payload.medicalObservations.trim(),
      outcomeOrClosure: payload.outcomeOrClosure.trim(),
    };

    const completeEntry: CaseHistory = {
      id: this.buildHistoryId('med-end'),
      caseId: existing.id,
      actionType: 'MEDICAL_ATTENTION_COMPLETED',
      title: 'Finalización de atención médica',
      description: `Atención médica finalizada. Cierre registrado: ${payload.outcomeOrClosure.trim()}`,
      actor: physician,
      timestamp: nowIso,
    };

    return this.updateCaseById(existing.id, (item) => ({
      ...item,
      operationalStatus: 'COMPLETED',
      medicalAttention: completedMedicalRecord,
      history: [...item.history, completeEntry],
    }));
  }

  override getCaseHistory(caseId: string): CaseHistory[] {
    return this.getCaseById(caseId)?.history ?? [];
  }

  private updateCaseById(
    caseId: string,
    updater: (item: EmergencyCase) => EmergencyCase,
  ): EmergencyCase | undefined {
    let updated: EmergencyCase | undefined;
    this.casesState.update((items) =>
      items.map((item) => {
        if (item.id !== caseId) {
          return item;
        }
        updated = updater(item);
        return updated;
      }),
    );
    return updated;
  }

  private buildHistoryId(prefix: string): string {
    return `hist-${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  }
}
