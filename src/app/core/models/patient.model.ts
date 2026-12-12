export type DocumentType =
  | 'Cédula de Ciudadanía'
  | 'Cédula de Extranjería'
  | 'Tarjeta de Identidad'
  | 'Pasaporte'
  | 'Registro Civil'
  | 'Otro';

export type PatientSex = 'Femenino' | 'Masculino' | 'Otro' | 'Prefiero no decir';

export type HealthEntityOption =
  | 'EPS SURA'
  | 'Sanitas'
  | 'Nueva EPS'
  | 'Salud Total'
  | 'Famisanar'
  | 'Compensar'
  | 'Coosalud'
  | 'Mutual Ser'
  | 'SOS'
  | 'Otra'
  | 'No afiliado / No sabe';

export const DOCUMENT_TYPE_OPTIONS: readonly DocumentType[] = [
  'Cédula de Ciudadanía',
  'Cédula de Extranjería',
  'Tarjeta de Identidad',
  'Pasaporte',
  'Registro Civil',
  'Otro',
] as const;

export const PATIENT_SEX_OPTIONS: readonly PatientSex[] = [
  'Femenino',
  'Masculino',
  'Otro',
  'Prefiero no decir',
] as const;

export const HEALTH_ENTITY_OPTIONS: readonly HealthEntityOption[] = [
  'EPS SURA',
  'Sanitas',
  'Nueva EPS',
  'Salud Total',
  'Famisanar',
  'Compensar',
  'Coosalud',
  'Mutual Ser',
  'SOS',
  'Otra',
  'No afiliado / No sabe',
] as const;

export interface Patient {
  id: string;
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
}
