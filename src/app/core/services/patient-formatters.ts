import { Patient } from '../models';

/**
 * Calculates age in completed years from an ISO date string (YYYY-MM-DD).
 */
export function calculateAgeFromBirthDate(birthDate: string, referenceDate = new Date()): number {
  const parsed = new Date(birthDate);
  if (Number.isNaN(parsed.getTime())) {
    return 0;
  }

  let age = referenceDate.getFullYear() - parsed.getFullYear();
  const monthDiff = referenceDate.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && referenceDate.getDate() < parsed.getDate())) {
    age--;
  }
  return Math.max(0, age);
}

/**
 * Resolves the human-readable health affiliation label for a patient.
 */
export function formatHealthAffiliation(patient: Pick<Patient, 'healthEntity' | 'healthEntityOther'>): string {
  if (!patient.healthEntity) {
    return 'No especificada';
  }
  if (patient.healthEntity === 'Otra') {
    const custom = patient.healthEntityOther?.trim();
    return custom ? `Otra (${custom})` : 'Otra entidad (no especificada)';
  }
  return patient.healthEntity;
}

/**
 * Formats an elapsed symptom duration between onset and registration/current time.
 */
export function formatEvolutionDuration(onsetIso: string, referenceIso: string): string {
  const onset = new Date(onsetIso).getTime();
  const reference = new Date(referenceIso).getTime();

  if (Number.isNaN(onset) || Number.isNaN(reference) || reference < onset) {
    return 'Tiempo de evolución pendiente de confirmar en valoración';
  }

  const diffMinutes = Math.round((reference - onset) / 60000);
  if (diffMinutes < 60) {
    return `Aproximadamente ${Math.max(1, diffMinutes)} minuto(s) antes del pre-registro`;
  }

  const hours = Math.floor(diffMinutes / 60);
  const remainingMinutes = diffMinutes % 60;
  if (hours < 24) {
    return remainingMinutes > 0
      ? `Aproximadamente ${hours} h ${remainingMinutes} min antes del pre-registro`
      : `Aproximadamente ${hours} hora(s) antes del pre-registro`;
  }

  const days = Math.floor(hours / 24);
  const remainingHours = hours % 24;
  return remainingHours > 0
    ? `Aproximadamente ${days} día(s) y ${remainingHours} hora(s)`
    : `Aproximadamente ${days} día(s)`;
}
