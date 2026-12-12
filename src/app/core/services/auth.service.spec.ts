import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(AuthService);
  });

  it('should start unauthenticated', () => {
    expect(service.isAuthenticated()).toBe(false);
    expect(service.authenticated()).toBe(false);
    expect(service.currentUserEmail()).toBeNull();
  });

  it('should reject invalid credentials', () => {
    const result = service.login('enfermeria@mediflow.test', 'WrongPass123');
    expect(result).toBe(false);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('should authenticate valid nursing credentials and logout cleanly', () => {
    const result = service.login('  Enfermeria@mediflow.test ', 'Mediflow2026!');
    expect(result).toBe(true);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.currentUserEmail()).toBe('enfermeria@mediflow.test');

    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.currentUserEmail()).toBeNull();
  });
});
