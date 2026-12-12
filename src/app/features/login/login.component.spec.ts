import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../../app.routes';
import { AuthService, CaseDataGateway, CaseSimulationService } from '../../core/services';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        provideRouter(routes),
        { provide: CaseDataGateway, useExisting: CaseSimulationService },
      ],
    }).compileComponents();
  });

  it('should show error on invalid credentials and keep user unauthenticated', async () => {
    const fixture = TestBed.createComponent(LoginComponent);
    const authService = TestBed.inject(AuthService);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const emailInput = compiled.querySelector('#loginEmail') as HTMLInputElement;
    const passwordInput = compiled.querySelector('#loginPassword') as HTMLInputElement;
    const form = compiled.querySelector('form') as HTMLFormElement;

    emailInput.value = 'enfermeria@mediflow.test';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'Incorrecta123';
    passwordInput.dispatchEvent(new Event('input'));

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(authService.isAuthenticated()).toBe(false);
    expect(compiled.textContent).toContain('Credenciales incorrectas');
  });

  it('should authenticate valid credentials and navigate to /enfermeria', async () => {
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/login');

    const fixture = TestBed.createComponent(LoginComponent);
    const authService = TestBed.inject(AuthService);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const emailInput = compiled.querySelector('#loginEmail') as HTMLInputElement;
    const passwordInput = compiled.querySelector('#loginPassword') as HTMLInputElement;
    const form = compiled.querySelector('form') as HTMLFormElement;

    emailInput.value = 'enfermeria@mediflow.test';
    emailInput.dispatchEvent(new Event('input'));
    passwordInput.value = 'Mediflow2026!';
    passwordInput.dispatchEvent(new Event('input'));

    form.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(authService.isAuthenticated()).toBe(true);
    expect(router.url).toBe('/enfermeria');
  });

  it('should toggle password visibility when clicking the eye button', () => {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const passwordInput = compiled.querySelector('#loginPassword') as HTMLInputElement;
    const toggleBtn = compiled.querySelector('.toggle-password-btn') as HTMLButtonElement;

    expect(passwordInput.type).toBe('password');
    toggleBtn.click();
    fixture.detectChanges();
    expect(passwordInput.type).toBe('text');
  });
});
