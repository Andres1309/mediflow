import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    title: 'MediFlow — Inicio',
    loadComponent: () =>
      import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'registro',
    title: 'MediFlow — Pre-registro de paciente',
    loadComponent: () =>
      import('./features/patient-registration/patient-registration.component').then(
        (m) => m.PatientRegistrationComponent
      ),
  },
  {
    path: 'registro-confirmado',
    title: 'MediFlow — Pre-registro confirmado',
    loadComponent: () =>
      import('./features/registration-confirmation/registration-confirmation.component').then(
        (m) => m.RegistrationConfirmationComponent
      ),
  },
  {
    path: 'login',
    title: 'MediFlow — Acceso al personal de enfermería',
    loadComponent: () =>
      import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'enfermeria',
    title: 'MediFlow — Panel de enfermería',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/nursing-dashboard/nursing-dashboard.component').then(
        (m) => m.NursingDashboardComponent
      ),
  },
  {
    path: 'caso/:id',
    title: 'MediFlow — Detalle del caso',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/case-detail/case-detail.component').then(
        (m) => m.CaseDetailComponent
      ),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
