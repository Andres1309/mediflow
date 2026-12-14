
import { TestBed } from '@angular/core/testing';
import { AiAnalysisGateway } from './ai-analysis.gateway';
import { AiSummarySimulatorService } from './ai-summary-simulator.service';
import { CaseSimulationService } from './case-simulation.service';
import { formatHealthAffiliation } from './patient-formatters';

describe('CaseSimulationService', () => {
  let service: CaseSimulationService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: AiAnalysisGateway,
          useClass: AiSummarySimulatorService,
        },
      ],
    });

    service = TestBed.inject(CaseSimulationService);
  });

  it('should preload at least 5 demo cases including Carlos Rodríguez without auto-triage', () => {
    const cases = service.getAllCases();
    expect(cases.length).toBeGreaterThanOrEqual(5);

    const carlos = cases.find(
      (c) => c.patient.firstName === 'Carlos' && c.patient.lastName === 'Rodríguez'
    );

    expect(carlos).toBeDefined();
    expect(carlos?.operationalStatus).toBe('PENDING_NURSING_REVIEW');
    expect(carlos?.professionalAssessment).toBeUndefined();
    expect(carlos?.alertSignals.some((s) => s.severity === 'immediate_review')).toBe(true);
  });

  it('should create a new case with custom EPS affiliation and record history', () => {
    const created = service.createCase({
      documentType: 'Cédula de Ciudadanía',
      documentNumber: '1010202030',
      firstName: 'Andrea',
      lastName: 'Salazar',
      birthDate: '1992-04-10',
      phone: '3001112233',
      healthEntity: 'Otra',
      healthEntityOther: 'Aseguradora Demo Salud',
      chiefComplaint: 'Dolor en el pecho al esfuerzo',
      symptomsDescription: 'Opresión en el pecho y dificultad respiratoria desde hace 30 minutos.',
      symptomOnsetAt: '2026-12-11T18:45',
      previouslyTreatedForReason: false,
    });

    expect(created.caseNumber).toMatch(/^MF-\d{4}-\d{4}$/);
    expect(created.operationalStatus).toBe('PENDING_NURSING_REVIEW');
    expect(created.professionalAssessment).toBeUndefined();
    expect(formatHealthAffiliation(created.patient)).toBe('Otra (Aseguradora Demo Salud)');
    expect(created.alertSignals.some((s) => s.severity === 'immediate_review')).toBe(true);
    expect(service.getCaseHistory(created.id).length).toBe(1);
    expect(service.lastCreatedCase()?.id).toBe(created.id);
  });

  it('should start nursing review and register manual professional assessment', () => {
    const target = service.getAllCases()[0];

    const reviewStarted = service.startNursingReview(target.id, 'Enf. Prueba');

    expect(reviewStarted?.operationalStatus).toBe('NURSING_REVIEW_IN_PROGRESS');
    expect(
      reviewStarted?.history.some((h) => h.actionType === 'NURSING_REVIEW_STARTED')
    ).toBe(true);

    const assessed = service.registerProfessionalAssessment(target.id, {
      responsibleProfessional: 'Dr. Prueba Clínica',
      observations: 'Paciente valorado en cubículo de urgencias.',
      triageClassification: 'II',
      assessedAt: '2026-12-11T19:20',
    });

    expect(assessed?.operationalStatus).toBe('PENDING_MEDICAL_ATTENTION');
    expect(assessed?.professionalAssessment?.triageClassification).toBe('II');
    expect(
      assessed?.history.some((h) => h.actionType === 'NURSING_ASSESSMENT_RECORDED')
    ).toBe(true);
    expect(
      assessed?.history.some((h) => h.actionType === 'TRIAGE_ASSIGNED')
    ).toBe(true);
  });
});
