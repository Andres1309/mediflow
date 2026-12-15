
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
          <img
            src="images/logo-2.png"
            alt="MediFlow - Plataforma institucional de recepción digital en urgencias"
            class="footer-logo"
            loading="lazy"
          />
          <span class="footer-description">
            Plataforma institucional de recepción digital en urgencias
          </span>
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
      padding-block: 1.5rem;
      color: var(--mf-text-muted);
      font-size: 0.82rem;
    }

    .footer-inner {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .footer-brand {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.45rem;
      min-width: 0;
    }

    .footer-logo {
      display: block;
      width: clamp(145px, 18vw, 190px);
      height: auto;
      max-width: 100%;
      object-fit: contain;
    }

    .footer-description {
      color: var(--mf-text-muted);
      line-height: 1.5;
    }

    .footer-disclaimer {
      margin: 0;
      max-width: 68ch;
      line-height: 1.6;
    }

    .footer-links {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem 1rem;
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
        gap: 1.5rem;
      }

      .footer-brand {
        flex: 0 1 230px;
      }

      .footer-disclaimer {
        flex: 1 1 300px;
      }

      .footer-links {
        flex: 0 1 auto;
      }
    }

    @media (max-width: 480px) {
      .mf-footer {
        padding-block: 1.25rem;
      }

      .footer-logo {
        width: 155px;
      }

      .footer-links {
        gap: 0.65rem 1rem;
      }
    }

    @media (max-width: 767px) {
  .footer-brand {
    align-items: center;
    text-align: center;
  }

  .footer-links {
    display: flex;
    justify-content: space-between;
    width: 100%;
    gap: 0.5rem;
  }

  .footer-links a {
    text-align: center;
  }
}
  `,
})
export class FooterComponent {
  private readonly authService = inject(AuthService);
  protected readonly isAuthenticated = this.authService.authenticated;
}
