import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services';
import { AlertBannerComponent, IconComponent } from '../../shared/components';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, IconComponent, AlertBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  protected readonly showPassword = signal(false);
  protected readonly submitAttempted = signal(false);
  protected readonly authError = signal<string | null>(null);

  protected readonly loginForm = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected togglePasswordVisibility(): void {
    this.showPassword.update((visible) => !visible);
  }

  protected onSubmit(): void {
    this.submitAttempted.set(true);
    this.authError.set(null);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { email, password } = this.loginForm.getRawValue();
    const loggedIn = this.authService.login(email, password);

    if (!loggedIn) {
      this.authError.set(
        'Credenciales incorrectas. Verifica el correo electrónico y la contraseña ingresados.'
      );
      return;
    }

    const returnUrl = this.resolveReturnUrl();
    void this.router.navigateByUrl(returnUrl);
  }

  protected hasError(control: AbstractControl): boolean {
    return control.invalid && (control.touched || control.dirty || this.submitAttempted());
  }

  protected getEmailError(): string {
    const control = this.loginForm.controls.email;
    if (control.errors?.['required']) {
      return 'El correo electrónico es obligatorio.';
    }
    if (control.errors?.['email']) {
      return 'Ingresa un correo electrónico válido.';
    }
    return '';
  }

  protected getPasswordError(): string {
    const control = this.loginForm.controls.password;
    if (control.errors?.['required']) {
      return 'La contraseña es obligatoria.';
    }
    if (control.errors?.['minlength']) {
      return 'La contraseña debe tener al menos 6 caracteres.';
    }
    return '';
  }

  private resolveReturnUrl(): string {
    const requested = this.route.snapshot.queryParamMap.get('returnUrl');
    if (requested && requested.startsWith('/') && !requested.startsWith('//') && requested !== '/login') {
      return requested;
    }
    return '/enfermeria';
  }
}
