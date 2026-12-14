import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  CreateCasePayload,
  DOCUMENT_TYPE_OPTIONS,
  DocumentType,
  HEALTH_ENTITY_OPTIONS,
  HealthEntityOption,
  PATIENT_SEX_OPTIONS,
  PatientSex,
} from '../../core/models';
import { CaseDataGateway } from '../../core/services';
import { AlertBannerComponent, IconComponent } from '../../shared/components';
import { HttpErrorResponse } from '@angular/common/http';

function notFutureDateValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value as string;
    if (!raw) {
      return null;
    }
    const inputDate = new Date(raw);
    if (Number.isNaN(inputDate.getTime())) {
      return { invalidDate: true };
    }
    const today = new Date();
    if (inputDate.getTime() > today.getTime()) {
      return { futureDate: true };
    }
    if (inputDate.getFullYear() < 1900) {
      return { tooOldDate: true };
    }
    return null;
  };
}

function notFutureDateTimeValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const raw = control.value as string;
    if (!raw) {
      return null;
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      return { invalidDateTime: true };
    }
    if (parsed.getTime() > Date.now() + 60_000) {
      return { futureDateTime: true };
    }
    return null;
  };
}

@Component({
  selector: 'app-patient-registration',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AlertBannerComponent, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './patient-registration.component.html',
  styleUrl: './patient-registration.component.scss',
})
export class PatientRegistrationComponent {
  private readonly fb = inject(FormBuilder);
  private readonly caseGateway = inject(CaseDataGateway);
  private readonly router = inject(Router);

  protected readonly documentTypes = DOCUMENT_TYPE_OPTIONS;
  protected readonly sexOptions = PATIENT_SEX_OPTIONS;
  protected readonly healthEntities = HEALTH_ENTITY_OPTIONS;

  protected readonly currentStep = signal<1 | 2>(1);
  protected readonly submitAttempted = signal(false);

  protected readonly isSubmitting = signal(false);
  protected readonly submitError = signal<string | null>(null);

  protected readonly registrationForm = this.fb.nonNullable.group({
    personalInfo: this.fb.group({
      documentType: this.fb.nonNullable.control<DocumentType>('Cédula de Ciudadanía', [
        Validators.required,
      ]),
      documentNumber: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.minLength(4),
        Validators.maxLength(20),
        Validators.pattern(/^[A-Za-z0-9-]+$/),
      ]),
      firstName: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(80),
      ]),
      lastName: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.minLength(2),
        Validators.maxLength(80),
      ]),
      birthDate: this.fb.nonNullable.control('', [Validators.required, notFutureDateValidator()]),
      sex: this.fb.control<PatientSex | ''>(''),
      phone: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.pattern(/^[0-9+\-\s()]{7,20}$/),
      ]),
      healthEntity: this.fb.control<HealthEntityOption | ''>(''),
      healthEntityOther: this.fb.nonNullable.control('', [Validators.maxLength(100)]),
      email: this.fb.nonNullable.control('', [Validators.email, Validators.maxLength(120)]),
    }),
    careInfo: this.fb.group({
      chiefComplaint: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(150),
      ]),
      symptomsDescription: this.fb.nonNullable.control('', [
        Validators.required,
        Validators.minLength(10),
        Validators.maxLength(1000),
      ]),
      symptomOnsetAt: this.fb.nonNullable.control('', [
        Validators.required,
        notFutureDateTimeValidator(),
      ]),
      previouslyTreatedForReason: this.fb.control<boolean | null>(null, [Validators.required]),
      medicalHistory: this.fb.nonNullable.control('', [Validators.maxLength(600)]),
      currentMedications: this.fb.nonNullable.control('', [Validators.maxLength(600)]),
      knownAllergies: this.fb.nonNullable.control('', [Validators.maxLength(400)]),
    }),
  });

  protected readonly showOtherHealthEntity = signal(false);

  protected readonly maxDateToday = computed(() => new Date().toISOString().split('T')[0]);

  constructor() {
    this.personalGroup.controls.healthEntity.valueChanges.subscribe((value) => {
      const isOther = value === 'Otra';
      this.showOtherHealthEntity.set(isOther);
      if (!isOther) {
        this.personalGroup.controls.healthEntityOther.setValue('');
      }
    });
  }

  protected get personalGroup() {
    return this.registrationForm.controls.personalInfo;
  }

  protected get careGroup() {
    return this.registrationForm.controls.careInfo;
  }

  protected goToStep(step: 1 | 2): void {
    if (step === 2 && this.currentStep() === 1) {
      if (this.personalGroup.invalid) {
        this.personalGroup.markAllAsTouched();
        return;
      }
    }
    this.currentStep.set(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected nextStep(): void {
    if (this.personalGroup.invalid) {
      this.personalGroup.markAllAsTouched();
      return;
    }
    this.currentStep.set(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected previousStep(): void {
    this.currentStep.set(1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected async onSubmit(): Promise<void> {
    this.submitAttempted.set(true);
    this.submitError.set(null);

    if (this.isSubmitting()) {
      return;
    }

    if (this.personalGroup.invalid) {
      this.personalGroup.markAllAsTouched();
      this.currentStep.set(1);
      return;
    }

    if (this.careGroup.invalid) {
      this.careGroup.markAllAsTouched();
      this.currentStep.set(2);
      return;
    }

    const personal = this.personalGroup.getRawValue();
    const care = this.careGroup.getRawValue();

    const payload: CreateCasePayload = {
      documentType: personal.documentType,
      documentNumber: personal.documentNumber,
      firstName: personal.firstName,
      lastName: personal.lastName,
      birthDate: personal.birthDate,
      sex: personal.sex || undefined,
      phone: personal.phone,
      healthEntity: personal.healthEntity || undefined,
      healthEntityOther:
        personal.healthEntity === 'Otra' ? personal.healthEntityOther || undefined : undefined,
      email: personal.email || undefined,
      chiefComplaint: care.chiefComplaint,
      symptomsDescription: care.symptomsDescription,
      symptomOnsetAt: care.symptomOnsetAt,
      previouslyTreatedForReason: Boolean(care.previouslyTreatedForReason),
      medicalHistory: care.medicalHistory || undefined,
      currentMedications: care.currentMedications || undefined,
      knownAllergies: care.knownAllergies || undefined,
    };

    this.isSubmitting.set(true);

    try {
      const createdCase = await this.caseGateway.createCase(payload);

      await this.router.navigate(['/registro-confirmado'], {
        queryParams: { caso: createdCase.id },
      });
    } catch (error: unknown) {
      if (error instanceof HttpErrorResponse) {
        this.submitError.set(
          error.error?.message ??
            'No fue posible registrar el paciente. Verifica la conexión e inténtalo nuevamente.',
        );
      } else {
        this.submitError.set(
          'Ocurrió un error inesperado al registrar el paciente. Inténtalo nuevamente.',
        );
      }
    } finally {
      this.isSubmitting.set(false);
    }
  }

  protected hasError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty || this.submitAttempted());
  }

  protected getErrorMessage(control: AbstractControl, fieldLabel: string): string {
    if (!control.errors) {
      return '';
    }
    if (control.errors['required']) {
      return `El campo "${fieldLabel}" es obligatorio.`;
    }
    if (control.errors['minlength']) {
      const req = control.errors['minlength'] as { requiredLength: number };
      return `Debe tener al menos ${req.requiredLength} caracteres.`;
    }
    if (control.errors['maxlength']) {
      const req = control.errors['maxlength'] as { requiredLength: number };
      return `No puede superar los ${req.requiredLength} caracteres.`;
    }
    if (control.errors['email']) {
      return 'Ingresa un correo electrónico válido.';
    }
    if (control.errors['pattern']) {
      if (fieldLabel.includes('documento')) {
        return 'Usa solo letras, números o guiones (sin espacios).';
      }
      return 'Ingresa un número telefónico válido (7 a 20 dígitos).';
    }
    if (control.errors['futureDate'] || control.errors['futureDateTime']) {
      return 'La fecha ingresada no puede ser futura.';
    }
    if (
      control.errors['tooOldDate'] ||
      control.errors['invalidDate'] ||
      control.errors['invalidDateTime']
    ) {
      return 'Ingresa una fecha válida.';
    }
    return 'Valor inválido.';
  }
}
