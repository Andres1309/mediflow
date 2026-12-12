export type AlertSignalSeverity = 'immediate_review' | 'attention' | 'info';

export interface AlertSignal {
  id: string;
  code: string;
  title: string;
  description: string;
  severity: AlertSignalSeverity;
  requiresProfessionalEvaluation: boolean;
  clinicalDisclaimer: string;
}
