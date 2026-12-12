import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from '../../app.routes';
import { AuthService, CaseDataGateway, CaseSimulationService } from '../services';

describe('authGuard route protection', () => {
  let router: Router;
  let authService: AuthService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: CaseDataGateway, useExisting: CaseSimulationService },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    authService = TestBed.inject(AuthService);
    authService.logout();
  });

  it('should redirect unauthenticated navigation from /enfermeria to /login with returnUrl', async () => {
    await router.navigateByUrl('/enfermeria');
    expect(router.url).toBe('/login?returnUrl=%2Fenfermeria');
  });

  it('should redirect unauthenticated navigation from /caso/:id to /login with returnUrl', async () => {
    await router.navigateByUrl('/caso/case-mf-001');
    expect(router.url).toBe('/login?returnUrl=%2Fcaso%2Fcase-mf-001');
  });

  it('should allow access to /enfermeria and /caso/:id when authenticated', async () => {
    authService.login('enfermeria@mediflow.test', 'Mediflow2026!');

    await router.navigateByUrl('/enfermeria');
    expect(router.url).toBe('/enfermeria');

    await router.navigateByUrl('/caso/case-mf-001');
    expect(router.url).toBe('/caso/case-mf-001');
  });

  it('should allow public access to /, /registro, /registro-confirmado and /login without auth', async () => {
    await router.navigateByUrl('/');
    expect(router.url).toBe('/');

    await router.navigateByUrl('/registro');
    expect(router.url).toBe('/registro');

    await router.navigateByUrl('/registro-confirmado');
    expect(router.url).toBe('/registro-confirmado');

    await router.navigateByUrl('/login');
    expect(router.url).toBe('/login');
  });
});
