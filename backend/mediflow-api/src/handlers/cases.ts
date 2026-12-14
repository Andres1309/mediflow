import { APIGatewayProxyEvent, APIGatewayProxyResult, APIGatewayProxyHandler } from 'aws-lambda';

import { randomUUID } from 'node:crypto';

import { DynamoDBClient } from '@aws-sdk/client-dynamodb';
import { DynamoDBDocumentClient, GetCommand, PutCommand, ScanCommand } from '@aws-sdk/lib-dynamodb';

import { analyzeCaseWithBedrock } from '../services/bedrock-ai.service';

const client = new DynamoDBClient({
  ...(process.env.DYNAMODB_ENDPOINT && {
    endpoint: process.env.DYNAMODB_ENDPOINT,
    credentials: {
      accessKeyId: 'local',
      secretAccessKey: 'local',
    },
  }),
});

const dynamodb = DynamoDBDocumentClient.from(client);

console.log('MEDIFLOW LOCAL CONFIG:', {
  endpoint: process.env.DYNAMODB_ENDPOINT ?? 'NO DEFINIDO',
  table: process.env.CASES_TABLE ?? 'NO DEFINIDA',
  region: process.env.AWS_REGION ?? 'NO DEFINIDA',
  hasLocalCredentials: Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY),
});

const TABLE_NAME = process.env.CASES_TABLE;

const headers = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type,Authorization',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
};

const response = (statusCode: number, body: unknown): APIGatewayProxyResult => ({
  statusCode,
  headers,
  body: JSON.stringify(body),
});

class HttpError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

type CaseRecord = Record<string, any> & {
  caseId: string;
  id: string;
  operationalStatus: string;
  registeredAt: string;
  history: Record<string, unknown>[];
};

const VALID_TRIAGE_LEVELS = ['I', 'II', 'III', 'IV', 'V'];

function getTableName(): string {
  if (!TABLE_NAME) {
    throw new Error('La variable CASES_TABLE no está configurada');
  }

  return TABLE_NAME;
}

function parseBody(event: APIGatewayProxyEvent): Record<string, any> {
  if (!event.body) {
    throw new HttpError(400, 'El cuerpo de la solicitud es obligatorio');
  }

  let parsed: unknown;

  try {
    parsed = JSON.parse(event.body);
  } catch {
    throw new HttpError(400, 'El cuerpo de la solicitud no contiene JSON válido');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new HttpError(400, 'El cuerpo debe ser un objeto JSON');
  }

  return parsed as Record<string, any>;
}

function requiredString(payload: Record<string, any>, field: string): string {
  const value = payload[field];

  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `El campo ${field} es obligatorio`);
  }

  return value.trim();
}

function optionalString(payload: Record<string, any>, field: string): string | undefined {
  const value = payload[field];

  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value !== 'string') {
    throw new HttpError(400, `El campo ${field} debe ser texto`);
  }

  return value.trim();
}

function addHistory(
  caseRecord: CaseRecord,
  actionType: string,
  title: string,
  description: string,
  actor: string,
): void {
  caseRecord.history = caseRecord.history ?? [];

  caseRecord.history.push({
    id: randomUUID(),
    caseId: caseRecord.caseId,
    actionType,
    title,
    description,
    actor,
    timestamp: new Date().toISOString(),
  });
}

async function getStoredCase(caseId?: string): Promise<CaseRecord> {
  if (!caseId) {
    throw new HttpError(400, 'El identificador del caso es obligatorio');
  }

  const result = await dynamodb.send(
    new GetCommand({
      TableName: getTableName(),
      Key: { caseId },
    }),
  );

  if (!result.Item) {
    throw new HttpError(404, 'Caso no encontrado');
  }

  return result.Item as CaseRecord;
}

async function saveCase(caseRecord: CaseRecord): Promise<void> {
  await dynamodb.send(
    new PutCommand({
      TableName: getTableName(),
      Item: caseRecord,
      ConditionExpression: 'attribute_exists(caseId)',
    }),
  );
}

function encodeToken(key: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(key)).toString('base64url');
}

function decodeToken(token?: string): Record<string, unknown> | undefined {
  if (!token) {
    return undefined;
  }

  try {
    const decoded = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));

    if (typeof decoded !== 'object' || decoded === null || Array.isArray(decoded)) {
      throw new Error('Token inválido');
    }

    return decoded;
  } catch {
    throw new HttpError(400, 'El token de paginación no es válido');
  }
}

export const handler: APIGatewayProxyHandler = async (event) => {
  try {
    if (event.httpMethod === 'OPTIONS') {
      return response(200, { message: 'OK' });
    }

    const method = event.httpMethod;
    const path = event.resource;
    const caseId = event.pathParameters?.id;

    if (method === 'POST' && path === '/cases') {
      return await createCase(event);
    }

    if (method === 'POST' && path === '/cases/{id}/ai-analysis') {
      return await analyzeCase(caseId);
    }

    if (method === 'GET' && path === '/cases') {
      return await getCases(event);
    }

    if (method === 'GET' && path === '/cases/{id}') {
      return await getCaseById(caseId);
    }

    if (method === 'POST' && path === '/cases/{id}/nursing-review') {
      return await startNursingReview(event, caseId);
    }

    if (method === 'PUT' && path === '/cases/{id}/assessment') {
      return await saveAssessment(event, caseId);
    }

    if (method === 'PUT' && path === '/cases/{id}/medical-attention') {
      return await startMedicalAttention(event, caseId);
    }

    if (method === 'PUT' && path === '/cases/{id}/medical-attention/completion') {
      return await completeMedicalAttention(event, caseId);
    }

    if (method === 'GET' && path === '/cases/{id}/history') {
      return await getCaseHistory(caseId);
    }

    if (method === 'GET' && path === '/dashboard/stats') {
      return await getDashboardStats();
    }

    return response(404, { message: 'Endpoint no encontrado' });
  } catch (error) {
    if (error instanceof HttpError) {
      return response(error.statusCode, {
        message: error.message,
        ...(error.details !== undefined && { details: error.details }),
      });
    }

    if (error instanceof Error && error.name === 'ConditionalCheckFailedException') {
      return response(409, {
        message: 'El caso cambió durante la operación. Consulta su estado e inténtalo nuevamente.',
      });
    }

    console.error('Error procesando solicitud:', error);

    return response(500, {
      message: 'Error interno del servidor',
    });
  }
};

// POST /cases
async function createCase(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const payload = parseBody(event);

  const requiredFields = [
    'documentType',
    'documentNumber',
    'firstName',
    'lastName',
    'birthDate',
    'phone',
    'chiefComplaint',
    'symptomsDescription',
    'symptomOnsetAt',
  ];

  for (const field of requiredFields) {
    requiredString(payload, field);
  }

  if (typeof payload.previouslyTreatedForReason !== 'boolean') {
    throw new HttpError(400, 'previouslyTreatedForReason debe ser un valor booleano');
  }

  const now = new Date().toISOString();
  const id = randomUUID();

  const newCase: CaseRecord = {
    caseId: id,
    id,
    caseNumber: `MF-${new Date().getFullYear()}-${id.slice(0, 8).toUpperCase()}`,
    registeredAt: now,
    operationalStatus: 'PENDING_NURSING_REVIEW',

    patient: {
      id: randomUUID(),
      documentType: requiredString(payload, 'documentType'),
      documentNumber: requiredString(payload, 'documentNumber'),
      firstName: requiredString(payload, 'firstName'),
      lastName: requiredString(payload, 'lastName'),
      birthDate: requiredString(payload, 'birthDate'),
      phone: requiredString(payload, 'phone'),
      ...(optionalString(payload, 'sex') && {
        sex: optionalString(payload, 'sex'),
      }),
      ...(optionalString(payload, 'healthEntity') && {
        healthEntity: optionalString(payload, 'healthEntity'),
      }),
      ...(optionalString(payload, 'healthEntityOther') && {
        healthEntityOther: optionalString(payload, 'healthEntityOther'),
      }),
      ...(optionalString(payload, 'email') && {
        email: optionalString(payload, 'email'),
      }),
    },

    chiefComplaint: requiredString(payload, 'chiefComplaint'),
    symptomsDescription: requiredString(payload, 'symptomsDescription'),
    symptomOnsetAt: requiredString(payload, 'symptomOnsetAt'),
    previouslyTreatedForReason: payload.previouslyTreatedForReason,

    ...(optionalString(payload, 'medicalHistory') && {
      medicalHistory: optionalString(payload, 'medicalHistory'),
    }),
    ...(optionalString(payload, 'currentMedications') && {
      currentMedications: optionalString(payload, 'currentMedications'),
    }),
    ...(optionalString(payload, 'knownAllergies') && {
      knownAllergies: optionalString(payload, 'knownAllergies'),
    }),

    aiSummary: {
      reportedSymptoms: [],
      evolutionTime: '',
      relevantInformation: [],
      alertSignals: [],
      areasForProfessionalReview: [],
      generatedAt: now,
      processingStatus: 'UNAVAILABLE',
      analysisOrigin: 'SIMULATED',
      sourceLabel: 'Análisis no disponible',
      disclaimer:
        'No se ha generado un análisis de IA. La valoración y clasificación corresponden exclusivamente al profesional sanitario.',
    },

    alertSignals: [],

    history: [
      {
        id: randomUUID(),
        caseId: id,
        actionType: 'PATIENT_REGISTERED',
        title: 'Registro del paciente',
        description: `Caso ${id} registrado y pendiente de revisión de enfermería.`,
        actor: 'Portal Paciente MediFlow',
        timestamp: now,
      },
    ],
  };

  await dynamodb.send(
    new PutCommand({
      TableName: getTableName(),
      Item: newCase,
      ConditionExpression: 'attribute_not_exists(caseId)',
    }),
  );

  return response(201, newCase);
}

// GET /cases
async function getCases(event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> {
  const requestedLimit = Number(event.queryStringParameters?.limit ?? 50);

  if (!Number.isInteger(requestedLimit) || requestedLimit < 1 || requestedLimit > 100) {
    throw new HttpError(400, 'El límite debe estar entre 1 y 100');
  }

  const exclusiveStartKey = decodeToken(event.queryStringParameters?.nextToken);

  const result = await dynamodb.send(
    new ScanCommand({
      TableName: getTableName(),
      Limit: requestedLimit,
      ExclusiveStartKey: exclusiveStartKey,
    }),
  );

  const items = result.Items ?? [];

  return response(200, {
    items,
    count: items.length,
    nextToken: result.LastEvaluatedKey ? encodeToken(result.LastEvaluatedKey) : null,
  });
}

// GET /cases/{id}
async function getCaseById(caseId?: string): Promise<APIGatewayProxyResult> {
  const caseRecord = await getStoredCase(caseId);
  return response(200, caseRecord);
}

// POST /cases/{id}/nursing-review
async function startNursingReview(
  event: APIGatewayProxyEvent,
  caseId?: string,
): Promise<APIGatewayProxyResult> {
  const payload = event.body ? parseBody(event) : {};
  const actor = optionalString(payload, 'actor') ?? 'Profesional de enfermería';

  const caseRecord = await getStoredCase(caseId);

  if (caseRecord.operationalStatus === 'NURSING_REVIEW_IN_PROGRESS') {
    return response(200, caseRecord);
  }

  if (!['RECIBIDO', 'PENDING_NURSING_REVIEW'].includes(caseRecord.operationalStatus)) {
    throw new HttpError(409, 'El caso no se encuentra pendiente de revisión de enfermería');
  }

  caseRecord.operationalStatus = 'NURSING_REVIEW_IN_PROGRESS';

  addHistory(
    caseRecord,
    'NURSING_REVIEW_STARTED',
    'Revisión de enfermería iniciada',
    'Un profesional de enfermería inició la revisión del caso.',
    actor,
  );

  await saveCase(caseRecord);

  return response(200, caseRecord);
}

// PUT /cases/{id}/assessment
async function saveAssessment(
  event: APIGatewayProxyEvent,
  caseId?: string,
): Promise<APIGatewayProxyResult> {
  const payload = parseBody(event);
  const caseRecord = await getStoredCase(caseId);

  const isCorrection = payload.isCorrection === true;

  if (caseRecord.professionalAssessment && !isCorrection) {
    throw new HttpError(
      409,
      'El caso ya tiene una valoración. Para modificarla debes indicar isCorrection: true.',
    );
  }

  const responsibleProfessional = requiredString(payload, 'responsibleProfessional');
  const observations = requiredString(payload, 'observations');
  const triageClassification = requiredString(payload, 'triageClassification');

  if (!VALID_TRIAGE_LEVELS.includes(triageClassification)) {
    throw new HttpError(400, 'La clasificación de triaje debe ser I, II, III, IV o V');
  }

  const now = new Date().toISOString();

  const assessment = {
    id: caseRecord.professionalAssessment?.id ?? randomUUID(),
    responsibleProfessional,
    observations,
    triageClassification,
    assessedAt: optionalString(payload, 'assessedAt') ?? now,
    recordedAt: caseRecord.professionalAssessment?.recordedAt ?? now,
    ...(isCorrection && { updatedAt: now }),
  };

  if (['RECIBIDO', 'PENDING_NURSING_REVIEW'].includes(caseRecord.operationalStatus)) {
    caseRecord.operationalStatus = 'NURSING_REVIEW_IN_PROGRESS';

    addHistory(
      caseRecord,
      'NURSING_REVIEW_STARTED',
      'Revisión de enfermería iniciada',
      'La revisión se inició durante el registro de la valoración.',
      responsibleProfessional,
    );
  }

  caseRecord.professionalAssessment = assessment;

  addHistory(
    caseRecord,
    'NURSING_ASSESSMENT_RECORDED',
    isCorrection ? 'Valoración de enfermería corregida' : 'Valoración de enfermería registrada',
    observations,
    responsibleProfessional,
  );

  addHistory(
    caseRecord,
    'TRIAGE_ASSIGNED',
    'Clasificación de triaje asignada',
    `Clasificación registrada: ${triageClassification}.`,
    responsibleProfessional,
  );

  if (!['MEDICAL_ATTENTION_IN_PROGRESS', 'COMPLETED'].includes(caseRecord.operationalStatus)) {
    caseRecord.operationalStatus = 'PENDING_MEDICAL_ATTENTION';
  }

  await saveCase(caseRecord);

  return response(200, caseRecord);
}

// PUT /cases/{id}/medical-attention
async function startMedicalAttention(
  event: APIGatewayProxyEvent,
  caseId?: string,
): Promise<APIGatewayProxyResult> {
  const payload = parseBody(event);
  const caseRecord = await getStoredCase(caseId);

  if (!caseRecord.professionalAssessment) {
    throw new HttpError(
      409,
      'No se puede iniciar la atención médica sin una valoración de enfermería y clasificación de triaje.',
    );
  }

  if (caseRecord.operationalStatus === 'MEDICAL_ATTENTION_IN_PROGRESS') {
    return response(200, caseRecord);
  }

  if (caseRecord.operationalStatus !== 'PENDING_MEDICAL_ATTENTION') {
    throw new HttpError(409, 'El caso no está pendiente de atención médica');
  }

  const attendingPhysician = requiredString(payload, 'attendingPhysician');

  const now = new Date().toISOString();

  caseRecord.medicalAttention = {
    id: randomUUID(),
    attendingPhysician,
    startedAt: optionalString(payload, 'startedAt') ?? now,
    ...(optionalString(payload, 'medicalObservations') && {
      medicalObservations: optionalString(payload, 'medicalObservations'),
    }),
    recordedAt: now,
  };

  caseRecord.operationalStatus = 'MEDICAL_ATTENTION_IN_PROGRESS';

  addHistory(
    caseRecord,
    'MEDICAL_ATTENTION_STARTED',
    'Atención médica iniciada',
    `El profesional ${attendingPhysician} inició la atención médica.`,
    attendingPhysician,
  );

  await saveCase(caseRecord);

  return response(200, caseRecord);
}

// PUT /cases/{id}/medical-attention/completion
async function completeMedicalAttention(
  event: APIGatewayProxyEvent,
  caseId?: string,
): Promise<APIGatewayProxyResult> {
  const payload = parseBody(event);
  const caseRecord = await getStoredCase(caseId);

  if (caseRecord.operationalStatus !== 'MEDICAL_ATTENTION_IN_PROGRESS') {
    throw new HttpError(409, 'El caso no tiene una atención médica en curso');
  }

  if (!caseRecord.medicalAttention) {
    throw new HttpError(409, 'No existe información de atención médica para completar');
  }

  const completedAt = optionalString(payload, 'completedAt') ?? new Date().toISOString();

  const medicalObservations = requiredString(payload, 'medicalObservations');

  const outcomeOrClosure = requiredString(payload, 'outcomeOrClosure');

  caseRecord.medicalAttention = {
    ...caseRecord.medicalAttention,
    completedAt,
    medicalObservations,
    outcomeOrClosure,
  };

  caseRecord.operationalStatus = 'COMPLETED';

  addHistory(
    caseRecord,
    'MEDICAL_ATTENTION_COMPLETED',
    'Atención médica finalizada',
    outcomeOrClosure,
    caseRecord.medicalAttention.attendingPhysician,
  );

  await saveCase(caseRecord);

  return response(200, caseRecord);
}

// GET /cases/{id}/history
async function getCaseHistory(caseId?: string): Promise<APIGatewayProxyResult> {
  const caseRecord = await getStoredCase(caseId);

  return response(200, caseRecord.history ?? []);
}

// GET /dashboard/stats
async function getDashboardStats(): Promise<APIGatewayProxyResult> {
  const counts = {
    totalReceived: 0,
    pendingNursingReview: 0,
    nursingReviewInProgress: 0,
    pendingMedicalAttention: 0,
    medicalAttentionInProgress: 0,
    completed: 0,
  };

  let lastEvaluatedKey: Record<string, unknown> | undefined;

  do {
    const result = await dynamodb.send(
      new ScanCommand({
        TableName: getTableName(),
        ProjectionExpression: 'operationalStatus',
        ExclusiveStartKey: lastEvaluatedKey,
      }),
    );

    for (const item of result.Items ?? []) {
      counts.totalReceived++;

      switch (item.operationalStatus) {
        case 'RECIBIDO':
        case 'PENDING_NURSING_REVIEW':
          counts.pendingNursingReview++;
          break;

        case 'NURSING_REVIEW_IN_PROGRESS':
          counts.nursingReviewInProgress++;
          break;

        case 'PENDING_MEDICAL_ATTENTION':
          counts.pendingMedicalAttention++;
          break;

        case 'MEDICAL_ATTENTION_IN_PROGRESS':
          counts.medicalAttentionInProgress++;
          break;

        case 'COMPLETED':
          counts.completed++;
          break;
      }
    }

    lastEvaluatedKey = result.LastEvaluatedKey;
  } while (lastEvaluatedKey);

  return response(200, counts);
}

// POST /cases/{id}/ai-analysis
async function analyzeCase(caseId?: string): Promise<APIGatewayProxyResult> {
  const caseRecord = await getStoredCase(caseId);

  // Solo enviamos a Bedrock información clínica necesaria.
  // Nunca enviamos datos personales del paciente.
  const clinicalData = {
    chiefComplaint: caseRecord.chiefComplaint,
    symptomsDescription: caseRecord.symptomsDescription,
    symptomOnsetAt: caseRecord.symptomOnsetAt,
    previouslyTreatedForReason: caseRecord.previouslyTreatedForReason,
    ...(caseRecord.medicalHistory && {
      medicalHistory: caseRecord.medicalHistory,
    }),
    ...(caseRecord.currentMedications && {
      currentMedications: caseRecord.currentMedications,
    }),
    ...(caseRecord.knownAllergies && {
      knownAllergies: caseRecord.knownAllergies,
    }),
  };

  let analysis: Awaited<ReturnType<typeof analyzeCaseWithBedrock>>;

  // 1. Ejecutar exclusivamente el análisis de Bedrock dentro del try/catch.
  try {
    analysis = await analyzeCaseWithBedrock(clinicalData);
  } catch (error) {
    console.error(
      'Error generando análisis con Bedrock:',
      error instanceof Error ? error.message : 'Error desconocido',
    );

    // Si ya existe un análisis exitoso, conservarlo.
    if (caseRecord.aiSummary?.processingStatus === 'COMPLETED') {
      return response(503, {
        message: 'No fue posible generar un nuevo análisis. Se conserva el análisis anterior.',
        caseId: caseRecord.caseId,
        aiSummary: caseRecord.aiSummary,
        priorityRecommendation: caseRecord.priorityRecommendation,
      });
    }

    // Si no existe un análisis exitoso, registrar que no está disponible.
    const now = new Date().toISOString();

    caseRecord.aiSummary = {
      reportedSymptoms: [],
      evolutionTime: '',
      relevantInformation: [],
      alertSignals: [],
      areasForProfessionalReview: [],
      generatedAt: now,
      processingStatus: 'UNAVAILABLE',
      analysisOrigin: 'REMOTE_API',
      sourceLabel: 'Amazon Bedrock no disponible',
      disclaimer:
        'No fue posible generar el análisis. La valoración y clasificación corresponden exclusivamente al profesional sanitario.',
    };

    caseRecord.alertSignals = [];
    delete caseRecord.priorityRecommendation;

    addHistory(
      caseRecord,
      'AI_ANALYSIS_UNAVAILABLE',
      'Análisis de IA no disponible',
      'No fue posible completar el análisis con Amazon Bedrock.',
      'Sistema MediFlow',
    );

    // Si DynamoDB falla, el error llegará al manejador general.
    await saveCase(caseRecord);

    return response(503, {
      message: 'No fue posible generar el análisis con Amazon Bedrock.',
      caseId: caseRecord.caseId,
      aiSummary: caseRecord.aiSummary,
    });
  }

  caseRecord.aiSummary = analysis.summary;
  caseRecord.alertSignals = analysis.alertSignals;
  caseRecord.priorityRecommendation = analysis.priorityRecommendation;

  addHistory(
    caseRecord,
    'AI_ANALYSIS_COMPLETED',
    'Análisis informativo generado',
    'Amazon Bedrock generó un resumen clínico y una sugerencia orientativa de prioridad para revisión profesional.',
    'Amazon Bedrock · Nova Lite',
  );

  // 3. Guardar fuera del try/catch de Bedrock.
  // Un error de DynamoDB no debe confundirse con un error de IA.
  await saveCase(caseRecord);

  return response(200, caseRecord);
}
