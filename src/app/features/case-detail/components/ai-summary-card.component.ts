import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { AiStructuredSummary } from '../../../core/models';
import { IconComponent } from '../../../shared/components';

@Component({
  selector: 'app-ai-summary-card',
  standalone: true,
  imports: [DatePipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mf-card ai-card" aria-labelledby="ai-summary-heading">
      <div class="mf-card-header">
        <div class="ai-title-wrap">
          <span class="ai-badge">
            <app-icon name="sparkles" [size]="16" />
            <span>Análisis informativo de IA</span>
          </span>
          <h2 id="ai-summary-heading" class="mf-card-title">
            B. Análisis informativo de IA
          </h2>
        </div>
        <span class="ai-source">{{ summary().sourceLabel }}</span>
      </div>

      <p class="ai-guidance-note">
        Esta información organiza los datos ingresados por el paciente para facilitar la revisión
        sanitaria. No determina prioridad clínica ni asigna o recomienda nivel de triage.
      </p>

      <div class="ai-grid">
        <div class="ai-block">
          <h3>Resumen de los síntomas</h3>
          <ul>
            @for (symptom of summary().reportedSymptoms; track symptom) {
              <li>{{ symptom }}</li>
            }
          </ul>
        </div>

        <div class="ai-block">
          <h3>Datos relevantes consolidados</h3>
          <ul>
            @for (info of summary().relevantInformation; track info) {
              <li>{{ info }}</li>
            }
          </ul>
        </div>

        <div class="ai-block ai-block-highlight ai-block-full">
          <h3>Aspectos que requieren revisión profesional</h3>
          <ul>
            @for (point of summary().areasForProfessionalReview; track point) {
              <li>{{ point }}</li>
            }
          </ul>
        </div>
      </div>

      <footer class="ai-footer">
        <app-icon name="info" [size]="15" />
        <span>
          {{ summary().disclaimer }} · Generado:
          {{ summary().generatedAt | date: 'dd/MM/yyyy HH:mm' }}
        </span>
      </footer>
    </section>
  `,
  styles: `
    .ai-card {
      border-color: var(--mf-teal-100);
      background: linear-gradient(180deg, #ffffff 0%, #f6fbfb 100%);
    }

    .ai-title-wrap {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.65rem;
    }

    .ai-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      padding: 0.25rem 0.65rem;
      border-radius: 999px;
      background: var(--mf-navy-900);
      color: var(--mf-teal-100);
      font-size: 0.76rem;
      font-weight: 700;
    }

    .ai-source {
      font-size: 0.76rem;
      color: var(--mf-text-muted);
      font-weight: 600;
    }

    .ai-guidance-note {
      margin: 0 0 1rem;
      font-size: 0.85rem;
      color: var(--mf-text-secondary);
    }

    .ai-grid {
      display: grid;
      grid-template-columns: 1fr;
      gap: 0.9rem;
    }

    @media (min-width: 768px) {
      .ai-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
    }

    .ai-block {
      background: #ffffff;
      border: 1px solid var(--mf-border);
      border-radius: var(--mf-radius-md);
      padding: 0.9rem 1rem;
    }

    .ai-block-full {
      grid-column: 1 / -1;
    }

    .ai-block-highlight {
      border-color: var(--mf-teal-500);
      background: var(--mf-teal-50);
    }

    .ai-block h3 {
      font-size: 0.84rem;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      color: var(--mf-navy-800);
      margin-bottom: 0.45rem;
    }

    .ai-block ul {
      margin: 0;
      padding-left: 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.3rem;
      font-size: 0.88rem;
      color: var(--mf-text-primary);
    }

    .ai-footer {
      margin-top: 1rem;
      padding-top: 0.75rem;
      border-top: 1px solid var(--mf-border);
      display: flex;
      align-items: flex-start;
      gap: 0.45rem;
      font-size: 0.78rem;
      color: var(--mf-text-muted);
    }
  `,
})
export class AiSummaryCardComponent {
  readonly summary = input.required<AiStructuredSummary>();
}
