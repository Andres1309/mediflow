import { Injectable } from '@angular/core';
import {
  AiStructuredSummary,
  AlertSignal,
  CreateCasePayload,
} from '../models';
import { AiAnalysisGateway, AiAnalysisOutput } from './ai-analysis.gateway';
import {
  calculateAgeFromBirthDate,
  formatEvolutionDuration,
  formatHealthAffiliation,
} from './patient-formatters';

interface AlertRule {
  code: string;
  keywords: string[];
  title: string;
  description: string;
  severity: AlertSignal['severity'];
}

const DEMO_ALERT_RULES: readonly AlertRule[] = [
  {
    code: 'CARDIOPULMONARY_SYMPTOMS',
    keywords: [
      'pecho',
      'toracico',
      'torácico',
      'dificultad respiratoria',
      'falta de aire',
      'disnea',
      'ahogo',
      'opresion',
      'opresión',
    ],
    title: 'Síntomas torácicos o respiratorios reportados',
    description:
      'El paciente reporta molestias torácicas y/o dificultad respiratoria. Esta señal requiere evaluación inmediata por personal sanitario.',
    severity: 'immediate_review',
  },
  {
    code: 'NEUROLOGICAL_ALERT',
    keywords: [
      'desmayo',
      'perdida de conciencia',
      'pérdida de conciencia',
      'convulsion',
      'convulsión',
      'confusion',
      'confusión',
      'debilidad subita',
      'debilidad súbita',
      'habla',
    ],
    title: 'Manifestaciones neurológicas reportadas',
    description:
      'Se mencionan síntomas neurológicos o alteración del estado de alerta que requieren evaluación prioritaria por personal sanitario.',
    severity: 'immediate_review',
  },
  {
    code: 'BLEEDING_OR_TRAUMA',
    keywords: ['sangrado', 'hemorragia', 'traumatismo', 'golpe fuerte', 'fractura', 'herida profunda'],
    title: 'Posible sangrado o traumatismo significativo',
    description:
      'El reporte incluye sangrado o evento traumático. Requiere inspección clínica presencial por parte del equipo de enfermería.',
    severity: 'attention',
  },
  {
    code: 'PERSISTENT_FEVER_OR_PAIN',
    keywords: ['fiebre alta', 'fiebre', 'dolor intenso', 'vomito', 'vómito', 'deshidratacion', 'deshidratación'],
    title: 'Cuadro febril, emético o dolor agudo referido',
    description:
      'Se registran síntomas agudos que requieren verificación de signos vitales y valoración clínica por el personal sanitario.',
    severity: 'attention',
  },
];

@Injectable({
  providedIn: 'root',
})
export class AiSummarySimulatorService extends AiAnalysisGateway {
  override analyzeCaseIntake(
    payload: CreateCasePayload,
    registeredAt: string,
    caseSeed: string
  ): AiAnalysisOutput {
    const alertSignals = this.detectDemoAlertSignals(payload, caseSeed);
    const summary = this.generateStructuredSummary(payload, registeredAt, alertSignals);
    return { summary, alertSignals };
  }

  /**
   * Temporary local simulator used solely for frontend testing until replaced by AWS REST API.
   * Internally identifies origin as SIMULATED and never assigns or recommends triage levels.
   */
  generateStructuredSummary(
    payload: CreateCasePayload,
    registeredAt: string,
    alertSignals: AlertSignal[] = []
  ): AiStructuredSummary {
    const age = calculateAgeFromBirthDate(payload.birthDate, new Date(registeredAt));
    const combinedText = `${payload.chiefComplaint} ${payload.symptomsDescription}`.toLowerCase();

    const reportedSymptoms = this.extractSymptomBullets(payload);
    const evolutionTime = formatEvolutionDuration(payload.symptomOnsetAt, registeredAt);
    const relevantInformation = this.buildRelevantInformation(payload, age);
    const areasForProfessionalReview = this.buildReviewPoints(payload, combinedText, age);

    return {
      reportedSymptoms,
      evolutionTime,
      relevantInformation,
      alertSignals,
      areasForProfessionalReview,
      generatedAt: registeredAt,
      processingStatus: 'COMPLETED',
      analysisOrigin: 'SIMULATED',
      sourceLabel: 'Información generada por IA',
      disclaimer:
        'Análisis informativo generado a partir de lo reportado por el paciente. No asigna ni recomienda nivel de triage y no sustituye la valoración clínica.',
    };
  }

  /**
   * Generates deterministic alert signals for nursing review.
   * Signals highlight items to inspect and never assign clinical priority automatically.
   */
  detectDemoAlertSignals(payload: CreateCasePayload, caseSeed: string): AlertSignal[] {
    const combinedText = `${payload.chiefComplaint} ${payload.symptomsDescription}`.toLowerCase();
    const matchedSignals: AlertSignal[] = [];

    for (const rule of DEMO_ALERT_RULES) {
      const hasMatch = rule.keywords.some((keyword) => combinedText.includes(keyword));
      if (hasMatch) {
        matchedSignals.push({
          id: `${caseSeed}-${rule.code}`,
          code: rule.code,
          title: rule.title,
          description: rule.description,
          severity: rule.severity,
          requiresProfessionalEvaluation: true,
          clinicalDisclaimer:
            'Señal orientativa para revisión profesional. No asigna triage ni sustituye la evaluación presencial; no se debe retrasar la atención.',
        });
      }
    }

    if (payload.knownAllergies?.trim()) {
      matchedSignals.push({
        id: `${caseSeed}-ALLERGY_DECLARED`,
        code: 'ALLERGY_DECLARED',
        title: 'Alergias declaradas por el paciente',
        description: `El paciente reportó alergias conocidas (${payload.knownAllergies.trim()}). Verificar antes de cualquier indicación o administración en urgencias.`,
        severity: 'info',
        requiresProfessionalEvaluation: true,
        clinicalDisclaimer:
          'Dato declarativo del paciente pendiente de confirmación por el personal sanitario.',
      });
    }

    return matchedSignals;
  }

  private extractSymptomBullets(payload: CreateCasePayload): string[] {
    const fragments = payload.symptomsDescription
      .split(/[.;,\n]+/)
      .map((item) => item.trim())
      .filter((item) => item.length > 2);

    const bullets = [`Motivo principal referido: ${payload.chiefComplaint.trim()}`];
    for (const fragment of fragments.slice(0, 4)) {
      bullets.push(fragment.charAt(0).toUpperCase() + fragment.slice(1));
    }
    return bullets;
  }

  private buildRelevantInformation(payload: CreateCasePayload, age: number): string[] {
    const info: string[] = [
      `Paciente de ${age} años.`,
      `Atención previa por el mismo motivo: ${payload.previouslyTreatedForReason ? 'Sí reportada' : 'No reportada'}.`,
      `Afiliación en salud: ${formatHealthAffiliation({
        healthEntity: payload.healthEntity,
        healthEntityOther: payload.healthEntityOther,
      })}.`,
    ];

    if (payload.medicalHistory?.trim()) {
      info.push(`Antecedentes referidos: ${payload.medicalHistory.trim()}`);
    }
    if (payload.currentMedications?.trim()) {
      info.push(`Medicación actual declarada: ${payload.currentMedications.trim()}`);
    }
    if (payload.knownAllergies?.trim()) {
      info.push(`Alergias declaradas: ${payload.knownAllergies.trim()}`);
    }

    return info;
  }

  private buildReviewPoints(
    payload: CreateCasePayload,
    combinedText: string,
    age: number
  ): string[] {
    const points: string[] = [
      'Confirmar signos vitales iniciales y coherencia entre el relato y el estado clínico presencial.',
    ];

    if (
      combinedText.includes('pecho') ||
      combinedText.includes('torácic') ||
      combinedText.includes('toracic') ||
      combinedText.includes('respiratori')
    ) {
      points.push(
        'Evaluación inmediata presencial de síntomas torácicos y patrón respiratorio por profesional sanitario.'
      );
    }

    if (payload.previouslyTreatedForReason) {
      points.push('Indagar manejo previo recibido y evolución desde la consulta anterior.');
    }

    if (payload.currentMedications?.trim() || payload.knownAllergies?.trim()) {
      points.push('Conciliar medicación habitual y alergias antes de procedimientos o fármacos.');
    }

    if (age >= 60) {
      points.push('Considerar edad y posibles comorbilidades durante la anamnesis presencial.');
    }

    return points;
  }
}
