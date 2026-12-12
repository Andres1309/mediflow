import { TestBed } from '@angular/core/testing';
import { CaseSimulationService } from './case-simulation.service';
import { formatHealthAffiliation } from './patient-formatters';

describe('CaseSimulationService', () => {
  let service: CaseSimulationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CaseSimulationService);
  });

  it('should preload at least 5 demo cases including Carlos Rodríguez without auto-triage', () => {
    const cases = service.getAllCases();
    expect(cases.length).toBeGreaterThanOrEqual(5);

    const carlos = cases.find(
      (c) => c.patient.firstName === 'Carlos' && c.patient.lastName === 'Rodríguez'
    );
    expect(carlos).toBeDefined();
    expect(carlos?.operationalStatus).toBe('Pendiente de valoración');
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
    expect(created.operationalStatus).toBe('Recibido');
    expect(created.professionalAssessment).toBeUndefined();
    expect(formatHealthAffiliation(created.patient)).toBe('Otra (Aseguradora Demo Salud)');
    expect(created.alertSignals.some((s) => s.severity === 'immediate_review')).toBe(true);
    expect(service.getCaseHistory(created.id).length).toBe(1);
    expect(service.lastCreatedCase()?.id).toBe(created.id);
  });

  it('should update operational status and register manual professional assessment', () => {
    const target = service.getAllCases()[0];
    const updatedStatus = service.updateOperationalStatus(
      target.id,
      'En valoración',
      'Enf. Prueba'
    );
    expect(updatedStatus?.operationalStatus).toBe('En valoración');

    const assessed = service.registerProfessionalAssessment(
      target.id,
      {
        responsibleProfessional: 'Dr. Prueba Clínica',
        observations: 'Paciente valorado en cubículo de urgencias.',
        triageClassification: 'II',
        assessedAt: '2026-12-11T19:20',
      },
      'Valorado'
    );

    expect(assessed?.operationalStatus).toBe('Valorado');
    expect(assessed?.professionalAssessment?.triageClassification).toBe('II');
    expect(assessed?.history.some((h) => h.actionType === 'ASSESSMENT_RECORDED')).toBe(true);
  });
});
