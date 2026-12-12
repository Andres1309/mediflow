import { Injectable, Signal, signal } from '@angular/core';

/**
 * Provisional in-memory authentication service for local learning environment.
 * Not intended as a production security mechanism or protection for real medical data.
 */
@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly expectedEmail = 'enfermeria@mediflow.test';
  private readonly expectedPassword = 'Mediflow2026!';

  private readonly authenticatedState = signal(false);
  private readonly currentUserEmailState = signal<string | null>(null);

  readonly authenticated: Signal<boolean> = this.authenticatedState.asReadonly();
  readonly currentUserEmail: Signal<string | null> = this.currentUserEmailState.asReadonly();

  login(email: string, password: string): boolean {
    const normalizedEmail = email.trim().toLowerCase();
    const isValid =
      normalizedEmail === this.expectedEmail && password === this.expectedPassword;

    if (!isValid) {
      return false;
    }

    this.authenticatedState.set(true);
    this.currentUserEmailState.set(normalizedEmail);
    return true;
  }

  isAuthenticated(): boolean {
    return this.authenticatedState();
  }

  logout(): void {
    this.authenticatedState.set(false);
    this.currentUserEmailState.set(null);
  }
}
