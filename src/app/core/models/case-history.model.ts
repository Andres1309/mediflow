export type CaseHistoryActionType =
  | 'PATIENT_REGISTERED'
  | 'NURSING_REVIEW_STARTED'
  | 'NURSING_ASSESSMENT_RECORDED'
  | 'TRIAGE_ASSIGNED'
  | 'MEDICAL_ATTENTION_STARTED'
  | 'MEDICAL_ATTENTION_COMPLETED'
  | 'STATUS_CHANGED';

export interface CaseHistory {
  id: string;
  caseId: string;
  actionType: CaseHistoryActionType;
  title: string;
  description: string;
  actor: string;
  timestamp: string;
}
