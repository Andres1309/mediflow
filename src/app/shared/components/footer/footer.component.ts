import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <footer class="mf-footer">
      <div class="mf-container footer-inner">
        <div class="footer-brand">
          <strong>MediFlow</strong>
          <span>Plataforma institucional de recepción digital en urgencias</span>
        </div>
        <p class="footer-disclaimer">
          MediFlow facilita el pre-registro y la recepción en urgencias. No diagnostica ni
          sustituye la atención médica presencial.
        </p>
        <div class="footer-links">
          <a routerLink="/">Inicio</a>
          <a routerLink="/registro">Pre-registro</a>
          @if (isAuthenticated()) {
            <a routerLink="/enfermeria">Panel de enfermería</a>
          } @else {
            <a routerLink="/login">Acceso de enfermería</a>
          }
        </div>
      </div>
    </footer>
  `,
  styles: `
    .mf-footer {
      margin-top: auto;
      background: var(--mf-surface);
      border-top: 1px solid var(--mf-border);
      padding-block: 1.25rem;
      color: var(--mf-text-muted);
      font-size: 0.82rem;
    }

    .footer-inner {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .footer-brand {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      color: var(--mf-navy-900);
    }

    .footer-brand span {
      color: var(--mf-text-muted);
    }

    .footer-disclaimer {
      margin: 0;
      max-width: 68ch;
    }

    .footer-links {
      display: flex;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .footer-links a {
      text-decoration: none;
      font-weight: 600;
      color: var(--mf-navy-800);
    }

    .footer-links a:hover {
      color: var(--mf-teal-700);
    }

    @media (min-width: 768px) {
      .footer-inner {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
      }
    }
  `,
})
export class FooterComponent {
  private readonly authService = inject(AuthService);
  protected readonly isAuthenticated = this.authService.authenticated;
}
