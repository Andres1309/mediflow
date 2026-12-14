import { BedrockRuntimeClient, ConverseCommand } from '@aws-sdk/client-bedrock-runtime';
import { randomUUID } from 'node:crypto';

const MODEL_ID = process.env.BEDROCK_MODEL_ID;

const bedrock = new BedrockRuntimeClient({
  region: process.env.AWS_REGION ?? 'us-east-2',
});

export type SuggestedPriority =
  'IMMEDIATE' | 'HIGH' | 'MODERATE' | 'LOW' | 'INSUFFICIENT_INFORMATION';

export interface PriorityRecommendation {
  level: SuggestedPriority;
  justification: string;
  supportingSignals: string[];
  missingInformation: string[];
  disclaimer: string;
}

export interface BedrockAnalysis {
  summary: {
    reportedSymptoms: string[];
    evolutionTime: string;
    relevantInformation: string[];
    alertSignals: Array<{
      title: string;
      description: string;
      severity: 'immediate_review' | 'attention' | 'info';
    }>;
    areasForProfessionalReview: string[];
  };
  priorityRecommendation: PriorityRecommendation;
}

export async function analyzeCaseWithBedrock(clinicalData: {
  chiefComplaint: string;
  symptomsDescription: string;
  symptomOnsetAt: string;
  previouslyTreatedForReason: boolean;
  medicalHistory?: string;
  currentMedications?: string;
  knownAllergies?: string;
}): Promise<{
  summary: BedrockAnalysis['summary'] & {
    generatedAt: string;
    processingStatus: 'COMPLETED';
    analysisOrigin: 'REMOTE_API';
    sourceLabel: string;
    disclaimer: string;
  };
  alertSignals: Array<{
    id: string;
    code: string;
    title: string;
    description: string;
    severity: 'immediate_review' | 'attention' | 'info';
    requiresProfessionalEvaluation: boolean;
    clinicalDisclaimer: string;
  }>;
  priorityRecommendation: PriorityRecommendation;
}> {
  if (!MODEL_ID) {
    throw new Error('BEDROCK_MODEL_ID no está configurado');
  }

  const prompt = `
Analiza la siguiente información de ingreso hospitalario.

Tu función es organizar la información reportada y ofrecer una
SUGERENCIA ORIENTATIVA DE PRIORIDAD ASISTENCIAL para revisión profesional.

No diagnostiques enfermedades.
No asignes niveles oficiales de triaje I, II, III, IV o V.
No presentes tu sugerencia como una decisión clínica.
No inventes síntomas, antecedentes ni signos vitales.
No asumas que un dato ausente es normal.
Si la información es insuficiente, indícalo expresamente.
Ante señales potencialmente graves, recomienda valoración profesional inmediata.

INFORMACIÓN CLÍNICA:
${JSON.stringify(clinicalData)}

Devuelve exclusivamente JSON válido con esta estructura:

{
  "summary": {
    "reportedSymptoms": ["síntomas expresamente reportados"],
    "evolutionTime": "tiempo de evolución o información insuficiente",
    "relevantInformation": ["datos relevantes reportados"],
    "alertSignals": [
      {
        "title": "señal identificada",
        "description": "dato que la sustenta",
        "severity": "immediate_review | attention | info"
      }
    ],
    "areasForProfessionalReview": ["aspectos que debe revisar el profesional"]
  },
  "priorityRecommendation": {
    "level": "IMMEDIATE | HIGH | MODERATE | LOW | INSUFFICIENT_INFORMATION",
    "justification": "explicación basada exclusivamente en los datos recibidos",
    "supportingSignals": ["datos que sustentan la sugerencia"],
    "missingInformation": ["información importante no suministrada"]
  }
}
`;

  const command = new ConverseCommand({
    modelId: MODEL_ID,
    system: [
      {
        text: 'Eres un asistente informativo para organizar datos de ingreso hospitalario. No sustituyes al personal sanitario. Nunca inventes información clínica.',
      },
    ],
    messages: [
      {
        role: 'user',
        content: [{ text: prompt }],
      },
    ],
    inferenceConfig: {
      maxTokens: 1200,
      temperature: 0.1,
    },
  });

  const result = await bedrock.send(command);

  const text = result.output?.message?.content
    ?.map((item) => ('text' in item ? item.text : ''))
    .join('')
    .trim();

  if (!text) {
    throw new Error('Bedrock devolvió una respuesta vacía');
  }

  let parsed: BedrockAnalysis;

  try {
    const jsonText = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');

    parsed = JSON.parse(jsonText) as BedrockAnalysis;
  } catch {
    throw new Error('Bedrock no devolvió un JSON válido');
  }

  const validPriorities: SuggestedPriority[] = [
    'IMMEDIATE',
    'HIGH',
    'MODERATE',
    'LOW',
    'INSUFFICIENT_INFORMATION',
  ];

  if (
    !parsed.summary ||
    !Array.isArray(parsed.summary.reportedSymptoms) ||
    !Array.isArray(parsed.summary.relevantInformation) ||
    !Array.isArray(parsed.summary.alertSignals) ||
    !Array.isArray(parsed.summary.areasForProfessionalReview) ||
    !parsed.priorityRecommendation ||
    !validPriorities.includes(parsed.priorityRecommendation.level)
  ) {
    throw new Error('La respuesta de Bedrock no cumple la estructura esperada');
  }

  const disclaimer =
    'Análisis informativo generado por Amazon Bedrock. La sugerencia de prioridad no constituye un diagnóstico ni una clasificación oficial de triaje. La valoración definitiva corresponde al profesional sanitario.';

  const alertSignals = parsed.summary.alertSignals.map((signal) => ({
    id: randomUUID(),
    code: 'BEDROCK_ALERT',
    title: String(signal.title ?? 'Señal identificada'),
    description: String(signal.description ?? ''),
    severity: signal.severity,
    requiresProfessionalEvaluation: true,
    clinicalDisclaimer: disclaimer,
  }));

  return {
    summary: {
      ...parsed.summary,
      alertSignals,
      generatedAt: new Date().toISOString(),
      processingStatus: 'COMPLETED',
      analysisOrigin: 'REMOTE_API',
      sourceLabel: 'Amazon Bedrock · Nova Lite',
      disclaimer,
    },
    alertSignals,
    priorityRecommendation: {
      ...parsed.priorityRecommendation,
      disclaimer,
    },
  };
}
