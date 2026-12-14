import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { AuthService, CaseDataGateway, CaseSimulationService } from './core/services';
import { AiAnalysisGateway } from './core/services/ai-analysis.gateway';
import { AiSummarySimulatorService } from './core/services/ai-summary-simulator.service';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter(routes),
        { provide: CaseDataGateway, useExisting: CaseSimulationService },
        { provide: AiAnalysisGateway, useClass: AiSummarySimulatorService },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render public navigation links when unauthenticated', async () => {
    const fixture = TestBed.createComponent(App);
    const authService = TestBed.inject(AuthService);
    authService.logout();
    fixture.detectChanges();
    await fixture.whenStable();

    const navText = fixture.nativeElement.querySelector('nav')?.textContent ?? '';
    expect(navText).toContain('Inicio');
    expect(navText).toContain('Pre-registro');
    expect(navText).toContain('Acceso de enfermería');
    expect(navText).not.toContain('Cerrar sesión');
  });

  it('should render staff links when authenticated and redirect home on logout', async () => {
    const fixture = TestBed.createComponent(App);
    const authService = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);

    authService.login('enfermeria@mediflow.test', 'Mediflow2026!');
    await router.navigateByUrl('/enfermeria');
    fixture.detectChanges();

    const nav = fixture.nativeElement.querySelector('nav') as HTMLElement;
    expect(nav.textContent).toContain('Panel de enfermería');
    expect(nav.textContent).toContain('Cerrar sesión');

    const logoutBtn = nav.querySelector('.nav-logout-btn') as HTMLButtonElement;
    logoutBtn.click();
    await fixture.whenStable();

    expect(authService.isAuthenticated()).toBe(false);
    expect(router.url).toBe('/');
  });
});
