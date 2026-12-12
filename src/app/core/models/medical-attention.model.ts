export interface MedicalAttention {
  id: string;
  attendingPhysician: string;
  startedAt: string;
  completedAt?: string;
  medicalObservations?: string;
  outcomeOrClosure?: string;
  recordedAt: string;
}

export interface StartMedicalAttentionPayload {
  attendingPhysician: string;
  startedAt: string;
  medicalObservations?: string;
}

export interface CompleteMedicalAttentionPayload {
  completedAt: string;
  medicalObservations: string;
  outcomeOrClosure: string;
}
