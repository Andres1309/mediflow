export type TriageLevel = 'I' | 'II' | 'III' | 'IV' | 'V';

export interface TriageOption {
  level: TriageLevel;
  label: string;
  description: string;
}

export const TRIAGE_LEVEL_OPTIONS: readonly TriageOption[] = [
  {
    level: 'I',
    label: 'Triage I',
    description: 'Atención inmediata por compromiso vital',
  },
  {
    level: 'II',
    label: 'Triage II',
    description: 'Emergencia con alto riesgo clínico',
  },
  {
    level: 'III',
    label: 'Triage III',
    description: 'Urgencia que requiere valoración prioritaria',
  },
  {
    level: 'IV',
    label: 'Triage IV',
    description: 'Urgencia menor sin riesgo vital inmediato',
  },
  {
    level: 'V',
    label: 'Triage V',
    description: 'Situación no urgente / consulta prioritaria',
  },
] as const;

export interface NursingAssessment {
  id: string;
  responsibleProfessional: string;
  observations: string;
  triageClassification: TriageLevel;
  assessedAt: string;
  recordedAt: string;
  updatedAt?: string;
}

export type ProfessionalAssessment = NursingAssessment;
