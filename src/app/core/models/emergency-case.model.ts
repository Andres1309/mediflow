import { AlertSignal } from './alert-signal.model';
import { CaseHistory } from './case-history.model';
import { MedicalAttention } from './medical-attention.model';
import { DocumentType, HealthEntityOption, Patient, PatientSex } from './patient.model';
import { NursingAssessment } from './professional-assessment.model';

export type OperationalStatus =
  | 'RECIBIDO'
  | 'PENDING_NURSING_REVIEW'
  | 'NURSING_REVIEW_IN_PROGRESS'
  | 'PENDING_MEDICAL_ATTENTION'
  | 'MEDICAL_ATTENTION_IN_PROGRESS'
  | 'COMPLETED';

export interface OperationalStatusOption {
  value: OperationalStatus;
  label: string;
}

export const OPERATIONAL_STATUS_LABELS: Record<OperationalStatus, string> = {
  RECIBIDO: 'Recibido',
  PENDING_NURSING_REVIEW: 'Pendiente de revisión de enfermería',
  NURSING_REVIEW_IN_PROGRESS: 'En revisión de enfermería',
  PENDING_MEDICAL_ATTENTION: 'Pendiente de atención médica',
  MEDICAL_ATTENTION_IN_PROGRESS: 'En atención médica',
  COMPLETED: 'Finalizado',
};

export const OPERATIONAL_STATUS_OPTIONS: readonly OperationalStatusOption[] = [
  { value: 'RECIBIDO', label: OPERATIONAL_STATUS_LABELS.RECIBIDO },
  {
    value: 'PENDING_NURSING_REVIEW',
    label: OPERATIONAL_STATUS_LABELS.PENDING_NURSING_REVIEW,
  },
  {
    value: 'NURSING_REVIEW_IN_PROGRESS',
    label: OPERATIONAL_STATUS_LABELS.NURSING_REVIEW_IN_PROGRESS,
  },
  {
    value: 'PENDING_MEDICAL_ATTENTION',
    label: OPERATIONAL_STATUS_LABELS.PENDING_MEDICAL_ATTENTION,
  },
  {
    value: 'MEDICAL_ATTENTION_IN_PROGRESS',
    label: OPERATIONAL_STATUS_LABELS.MEDICAL_ATTENTION_IN_PROGRESS,
  },
  { value: 'COMPLETED', label: OPERATIONAL_STATUS_LABELS.COMPLETED },
] as const;

export type AiProcessingStatus = 'PENDING' | 'COMPLETED' | 'UNAVAILABLE';
export type AiAnalysisOrigin = 'SIMULATED' | 'REMOTE_API';

export interface AiStructuredSummary {
  reportedSymptoms: string[];
  evolutionTime: string;
  relevantInformation: string[];
  alertSignals: AlertSignal[];
  areasForProfessionalReview: string[];
  generatedAt: string;
  processingStatus: AiProcessingStatus;
  analysisOrigin: AiAnalysisOrigin;
  sourceLabel: string;
  disclaimer: string;
}

export type PriorityRecommendationLevel =
  'IMMEDIATE' | 'HIGH' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_INFORMATION';

export interface PriorityRecommendation {
  level: PriorityRecommendationLevel;
  justification: string;
  supportingSignals: string[];
  missingInformation: string[];
  disclaimer: string;
}

export interface EmergencyCase {
  id: string;
  caseNumber: string;
  registeredAt: string;
  operationalStatus: OperationalStatus;
  patient: Patient;
  chiefComplaint: string;
  symptomsDescription: string;
  symptomOnsetAt: string;
  previouslyTreatedForReason: boolean;
  medicalHistory?: string;
  currentMedications?: string;
  knownAllergies?: string;
  aiSummary: AiStructuredSummary;
  alertSignals: AlertSignal[];
  professionalAssessment?: NursingAssessment;
  medicalAttention?: MedicalAttention;
  history: CaseHistory[];
  priorityRecommendation?: PriorityRecommendation;
}

export interface CreateCasePayload {
  documentType: DocumentType;
  documentNumber: string;
  firstName: string;
  lastName: string;
  birthDate: string;
  sex?: PatientSex;
  phone: string;
  healthEntity?: HealthEntityOption;
  healthEntityOther?: string;
  email?: string;
  chiefComplaint: string;
  symptomsDescription: string;
  symptomOnsetAt: string;
  previouslyTreatedForReason: boolean;
  medicalHistory?: string;
  currentMedications?: string;
  knownAllergies?: string;
}

export interface DashboardStats {
  totalReceived: number;
  pendingNursingReview: number;
  nursingReviewInProgress: number;
  pendingMedicalAttention: number;
  medicalAttentionInProgress: number;
  completed: number;
}
