import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import {
  OPERATIONAL_STATUS_LABELS,
  OperationalStatus,
  TRIAGE_LEVEL_OPTIONS,
  TriageLevel,
} from '../../core/models';
import {
  AuthService,
  CaseDataGateway,
  calculateAgeFromBirthDate,
  formatEvolutionDuration,
  formatHealthAffiliation,
} from '../../core/services';
import { AlertBannerComponent, IconComponent, StatusBadgeComponent } from '../../shared/components';
import { AiSummaryCardComponent } from './components/ai-summary-card.component';
import { AlertSignalsCardComponent } from './components/alert-signals-card.component';
import { CaseTimelineComponent } from './components/case-timeline.component';

function currentLocalDateTimeInput(): string {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 16);
}

@Component({
  selector: 'app-case-detail',
  standalone: true,
  imports: [
    RouterLink,
    DatePipe,
    ReactiveFormsModule,
    IconComponent,
    StatusBadgeComponent,
    AlertBannerComponent,
    AiSummaryCardComponent,
    AlertSignalsCardComponent,
    CaseTimelineComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './case-detail.component.html',
  styleUrl: './case-detail.component.scss',
})
export class CaseDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder);
  private readonly caseGateway = inject(CaseDataGateway);
  private readonly authService = inject(AuthService);

  protected readonly isLoadingCase = signal(true);
  protected readonly caseLoadError = signal<string | null>(null);

  private loadRequestId = 0;

  protected readonly triageOptions = TRIAGE_LEVEL_OPTIONS;

  private readonly routeCaseId = toSignal(
    this.route.paramMap.pipe(map((params) => params.get('id') ?? '')),
    { initialValue: '' },
  );

  constructor() {
    effect(() => {
      const id = this.routeCaseId();

      if (id) {
        void this.loadCase(id);
      }
    });
  }

  protected readonly currentCase = computed(() => {
    const id = this.routeCaseId();
    return this.caseGateway.cases().find((c) => c.id === id || c.caseNumber === id);
  });

  protected readonly patientAge = computed(() => {
    const item = this.currentCase();
    return item ? calculateAgeFromBirthDate(item.patient.birthDate) : 0;
  });

  protected readonly healthAffiliationLabel = computed(() => {
    const item = this.currentCase();
    return item ? formatHealthAffiliation(item.patient) : 'No especificada';
  });

  protected readonly symptomEvolutionLabel = computed(() => {
    const item = this.currentCase();
    return item ? formatEvolutionDuration(item.symptomOnsetAt, item.registeredAt) : '';
  });

  protected readonly isPendingNursingStart = computed(() => {
    const status = this.currentCase()?.operationalStatus;
    return status === 'RECIBIDO' || status === 'PENDING_NURSING_REVIEW';
  });

  protected readonly canShowNursingForm = computed(() => {
    const item = this.currentCase();
    if (!item) {
      return false;
    }
    if (this.correctionMode()) {
      return true;
    }
    return item.operationalStatus === 'NURSING_REVIEW_IN_PROGRESS' && !item.professionalAssessment;
  });

  protected readonly feedbackMessage = signal<string | null>(null);
  protected readonly correctionMode = signal(false);
  protected readonly actionError = signal<string | null>(null);

  protected readonly isStartingNursingReview = signal(false);
  protected readonly isSavingNursingAssessment = signal(false);
  protected readonly isStartingMedicalAttention = signal(false);
  protected readonly isCompletingMedicalAttention = signal(false);
  protected readonly nursingSubmitAttempted = signal(false);
  protected readonly medicalStartAttempted = signal(false);
  protected readonly medicalCompleteAttempted = signal(false);

  protected readonly nursingForm = this.fb.group({
    responsibleProfessional: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(3),
      Validators.maxLength(100),
    ]),
    assessedAt: this.fb.nonNullable.control(currentLocalDateTimeInput(), [Validators.required]),
    triageClassification: this.fb.control<TriageLevel | null>(null, [Validators.required]),
    observations: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(10),
      Validators.maxLength(1000),
    ]),
  });

  protected readonly startMedicalForm = this.fb.group({
    attendingPhysician: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(3),
      Validators.maxLength(100),
    ]),
    startedAt: this.fb.nonNullable.control(currentLocalDateTimeInput(), [Validators.required]),
    medicalObservations: this.fb.nonNullable.control('', [Validators.maxLength(1000)]),
  });

  protected readonly completeMedicalForm = this.fb.group({
    completedAt: this.fb.nonNullable.control(currentLocalDateTimeInput(), [Validators.required]),
    medicalObservations: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(10),
      Validators.maxLength(1000),
    ]),
    outcomeOrClosure: this.fb.nonNullable.control('', [
      Validators.required,
      Validators.minLength(5),
      Validators.maxLength(500),
    ]),
  });

  protected async loadCase(id: string): Promise<void> {
    const requestId = ++this.loadRequestId;

    this.isLoadingCase.set(true);
    this.caseLoadError.set(null);

    try {
      await this.caseGateway.loadCaseById(id);
    } catch (error: unknown) {
      console.error('Error al cargar el caso:', error);

      if (requestId === this.loadRequestId) {
        this.caseLoadError.set(
          'No fue posible cargar la información del caso. Verifica la conexión e inténtalo nuevamente.',
        );
      }
    } finally {
      if (requestId === this.loadRequestId) {
        this.isLoadingCase.set(false);
      }
    }
  }

  protected retryLoadCase(): void {
    const id = this.routeCaseId();

    if (id) {
      void this.loadCase(id);
    }
  }

  protected getStatusLabel(status: OperationalStatus): string {
    return OPERATIONAL_STATUS_LABELS[status];
  }

  
protected async startNursingReview(): Promise<void> {
  const item = this.currentCase();

  if (!item || this.isStartingNursingReview()) {
    return;
  }

  const actor =
    this.nursingForm.controls.responsibleProfessional.value.trim() ||
    this.authService.currentUserEmail() ||
    'Personal de Enfermería';

  this.isStartingNursingReview.set(true);
  this.actionError.set(null);
  this.feedbackMessage.set(null);

  try {
    const updatedCase = await this.caseGateway.startNursingReview(item.id, actor);

    if (!updatedCase) {
      throw new Error('No se recibió la actualización del caso.');
    }

    this.nursingForm.patchValue({
      assessedAt: currentLocalDateTimeInput(),
    });

    this.showFeedback(
      'Revisión de enfermería iniciada. Ahora puedes registrar la valoración y el triage.',
    );
  } catch (error: unknown) {
    console.error('Error al iniciar la revisión de enfermería:', error);
    this.actionError.set(
      'No fue posible iniciar la revisión de enfermería. Verifica la conexión e inténtalo nuevamente.',
    );
  } finally {
    this.isStartingNursingReview.set(false);
  }
}

protected async onSubmitNursingAssessment(): Promise<void> {
  const item = this.currentCase();

  if (!item || this.isSavingNursingAssessment()) {
    return;
  }

  this.nursingSubmitAttempted.set(true);

  if (this.nursingForm.invalid) {
    this.nursingForm.markAllAsTouched();
    return;
  }

  const value = this.nursingForm.getRawValue();

  if (!value.triageClassification) {
    return;
  }

  const isCorrection = this.correctionMode();

  this.isSavingNursingAssessment.set(true);
  this.actionError.set(null);
  this.feedbackMessage.set(null);

  try {
    const updatedCase = await this.caseGateway.registerProfessionalAssessment(
      item.id,
      {
        responsibleProfessional: value.responsibleProfessional,
        observations: value.observations,
        triageClassification: value.triageClassification,
        assessedAt: value.assessedAt,
      },
      { isCorrection },
    );

    if (!updatedCase) {
      throw new Error('No se recibió la actualización del caso.');
    }

    this.correctionMode.set(false);
    this.nursingSubmitAttempted.set(false);

    this.nursingForm.reset({
      responsibleProfessional: '',
      assessedAt: currentLocalDateTimeInput(),
      triageClassification: null,
      observations: '',
    });

    this.startMedicalForm.patchValue({
      startedAt: currentLocalDateTimeInput(),
    });

    this.showFeedback(
      isCorrection
        ? `Valoración actualizada correctamente (Triage ${value.triageClassification}).`
        : `Valoración guardada y Triage ${value.triageClassification} asignado. El caso pasó a Pendiente de atención médica.`,
    );
  } catch (error: unknown) {
    console.error('Error al guardar la valoración de enfermería:', error);
    this.actionError.set(
      'No fue posible guardar la valoración. Los datos del formulario se conservaron para que puedas intentarlo nuevamente.',
    );
  } finally {
    this.isSavingNursingAssessment.set(false);
  }
}

protected async onStartMedicalAttention(): Promise<void> {
  const item = this.currentCase();

  if (!item || this.isStartingMedicalAttention()) {
    return;
  }

  this.medicalStartAttempted.set(true);

  if (this.startMedicalForm.invalid) {
    this.startMedicalForm.markAllAsTouched();
    return;
  }

  const value = this.startMedicalForm.getRawValue();

  this.isStartingMedicalAttention.set(true);
  this.actionError.set(null);
  this.feedbackMessage.set(null);

  try {
    const updatedCase = await this.caseGateway.startMedicalAttention(item.id, {
      attendingPhysician: value.attendingPhysician,
      startedAt: value.startedAt,
      medicalObservations: value.medicalObservations || undefined,
    });

    if (!updatedCase) {
      throw new Error('No se recibió la actualización del caso.');
    }

    this.medicalStartAttempted.set(false);

    this.completeMedicalForm.patchValue({
      completedAt: currentLocalDateTimeInput(),
      medicalObservations: value.medicalObservations || '',
    });

    this.showFeedback('Atención médica iniciada. El caso pasó a En atención médica.');
  } catch (error: unknown) {
    console.error('Error al iniciar la atención médica:', error);
    this.actionError.set(
      'No fue posible iniciar la atención médica. Los datos del formulario se conservaron para reintentar.',
    );
  } finally {
    this.isStartingMedicalAttention.set(false);
  }
}

protected async onCompleteMedicalAttention(): Promise<void> {
  const item = this.currentCase();

  if (!item || this.isCompletingMedicalAttention()) {
    return;
  }

  this.medicalCompleteAttempted.set(true);

  if (this.completeMedicalForm.invalid) {
    this.completeMedicalForm.markAllAsTouched();
    return;
  }

  const value = this.completeMedicalForm.getRawValue();

  this.isCompletingMedicalAttention.set(true);
  this.actionError.set(null);
  this.feedbackMessage.set(null);

  try {
    const updatedCase = await this.caseGateway.completeMedicalAttention(item.id, {
      completedAt: value.completedAt,
      medicalObservations: value.medicalObservations,
      outcomeOrClosure: value.outcomeOrClosure,
    });

    if (!updatedCase) {
      throw new Error('No se recibió la actualización del caso.');
    }

    this.medicalCompleteAttempted.set(false);

    this.showFeedback('Atención médica finalizada. El caso pasó a estado Finalizado.');
  } catch (error: unknown) {
    console.error('Error al finalizar la atención médica:', error);
    this.actionError.set(
      'No fue posible finalizar la atención médica. Los datos del formulario se conservaron para reintentar.',
    );
  } finally {
    this.isCompletingMedicalAttention.set(false);
  }
}


  protected enableCorrectionMode(): void {
    const item = this.currentCase();
    if (!item?.professionalAssessment) {
      return;
    }
    const existing = item.professionalAssessment;
    this.nursingForm.reset({
      responsibleProfessional: existing.responsibleProfessional,
      assessedAt: existing.assessedAt,
      triageClassification: existing.triageClassification,
      observations: existing.observations,
    });
    this.nursingSubmitAttempted.set(false);
    this.correctionMode.set(true);
  }

  protected cancelCorrectionMode(): void {
    this.correctionMode.set(false);
    this.nursingSubmitAttempted.set(false);
    this.nursingForm.reset({
      responsibleProfessional: '',
      assessedAt: currentLocalDateTimeInput(),
      triageClassification: null,
      observations: '',
    });
  }

  protected hasNursingError(controlName: keyof typeof this.nursingForm.controls): boolean {
    const control = this.nursingForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty || this.nursingSubmitAttempted());
  }

  protected hasStartMedicalError(
    controlName: keyof typeof this.startMedicalForm.controls,
  ): boolean {
    const control = this.startMedicalForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty || this.medicalStartAttempted());
  }

  protected hasCompleteMedicalError(
    controlName: keyof typeof this.completeMedicalForm.controls,
  ): boolean {
    const control = this.completeMedicalForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty || this.medicalCompleteAttempted());
  }

  private showFeedback(message: string): void {
    this.feedbackMessage.set(message);
  }
}
