
import { Injectable, Signal, signal } from '@angular/core';

interface StoredSession {
  email: string;
  expiresAt: number;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly expectedEmail = 'enfermeria@mediflow.test';
  private readonly expectedPassword = 'Mediflow2026!';
  private readonly sessionKey = 'mediflow_session';
  private readonly sessionDuration = 60 * 60 * 1000;

  private readonly authenticatedState = signal(false);
  private readonly currentUserEmailState = signal<string | null>(null);

  readonly authenticated: Signal<boolean> =
    this.authenticatedState.asReadonly();

  readonly currentUserEmail: Signal<string | null> =
    this.currentUserEmailState.asReadonly();

  constructor() {
    this.restoreSession();
  }

  login(email: string, password: string): boolean {
    const normalizedEmail = email.trim().toLowerCase();

    const isValid =
      normalizedEmail === this.expectedEmail &&
      password === this.expectedPassword;

    if (!isValid) {
      return false;
    }

    const session: StoredSession = {
      email: normalizedEmail,
      expiresAt: Date.now() + this.sessionDuration,
    };

    try {
      localStorage.setItem(this.sessionKey, JSON.stringify(session));
    } catch {
      return false;
    }

    this.authenticatedState.set(true);
    this.currentUserEmailState.set(normalizedEmail);

    return true;
  }

  isAuthenticated(): boolean {
    const session = this.readSession();

    if (!session || session.expiresAt <= Date.now()) {
      this.clearSession();
      return false;
    }

    this.authenticatedState.set(true);
    this.currentUserEmailState.set(session.email);

    return true;
  }

  logout(): void {
    this.clearSession();
  }

  private restoreSession(): void {
    this.isAuthenticated();
  }

  private readSession(): StoredSession | null {
    try {
      const storedSession = localStorage.getItem(this.sessionKey);

      if (!storedSession) {
        return null;
      }

      const session: unknown = JSON.parse(storedSession);

      if (
        typeof session !== 'object' ||
        session === null ||
        !('email' in session) ||
        !('expiresAt' in session) ||
        typeof session.email !== 'string' ||
        typeof session.expiresAt !== 'number' ||
        session.email !== this.expectedEmail
      ) {
        return null;
      }

      return session as StoredSession;
    } catch {
      return null;
    }
  }

  private clearSession(): void {
    try {
      localStorage.removeItem(this.sessionKey);
    } catch {
      // La sesión en memoria también debe cerrarse si el almacenamiento falla.
    }

    this.authenticatedState.set(false);
    this.currentUserEmailState.set(null);
  }
}
