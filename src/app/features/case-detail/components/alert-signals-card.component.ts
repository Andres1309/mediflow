import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { AlertSignal } from '../../../core/models';
import { AlertBannerComponent, IconComponent } from '../../../shared/components';

@Component({
  selector: 'app-alert-signals-card',
  standalone: true,
  imports: [IconComponent, AlertBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mf-card" aria-labelledby="signals-heading">
      <div class="mf-card-header">
        <h2 id="signals-heading" class="mf-card-title">
          <app-icon name="alert" [size]="19" />
          <span>Señales de alerta identificadas para revisión profesional ({{ signals().length }})</span>
        </h2>
        <span class="mf-pill mf-pill-navy">Orientación clínica</span>
      </div>

      @if (hasPrioritySignals()) {
        <div class="priority-notice">
          <app-alert-banner
            variant="danger"
            title="Atención presencial prioritaria"
            message="Se identificaron señales de alarma orientativas que requieren evaluación presencial prioritaria por personal sanitario. Nunca se debe retrasar la atención del paciente por completar formularios."
          />
        </div>
      }

      @if (signals().length > 0) {
        <div class="signals-list">
          @for (signal of signals(); track signal.id) {
            <article class="signal-item" [class]="'severity-' + signal.severity">
              <div class="signal-top">
                <strong>{{ signal.title }}</strong>
                <span class="signal-tag">
                  @switch (signal.severity) {
                    @case ('immediate_review') { Evaluación presencial prioritaria }
                    @case ('attention') { Requiere revisión profesional }
                    @case ('info') { Dato relevante }
                  }
                </span>
              </div>
              <p class="signal-desc">{{ signal.description }}</p>
              <p class="signal-disclaimer">
                {{ signal.clinicalDisclaimer }}
              </p>
            </article>
          }
        </div>
      } @else {
        <p class="no-signals">
          No se identificaron señales de alerta prioritarias en el reporte inicial. Realizar la
          valoración clínica habitual de enfermería.
        </p>
      }
    </section>
  `,
  styles: `
    .priority-notice {
      margin-bottom: 0.9rem;
    }

    .signals-list {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .signal-item {
      padding: 0.9rem 1rem;
      border-radius: var(--mf-radius-md);
      border: 1px solid var(--mf-border);
      border-left-width: 4px;
    }

    .severity-immediate_review {
      background: var(--mf-danger-50);
      border-color: var(--mf-danger-border);
      border-left-color: var(--mf-danger-600);
    }

    .severity-attention {
      background: var(--mf-warning-50);
      border-color: var(--mf-warning-border);
      border-left-color: var(--mf-warning-600);
    }

    .severity-info {
      background: var(--mf-info-50);
      border-color: var(--mf-info-border);
      border-left-color: var(--mf-info-600);
    }

    .signal-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      margin-bottom: 0.35rem;
    }

    .signal-top strong {
      font-size: 0.94rem;
      color: var(--mf-navy-900);
    }

    .signal-tag {
      font-size: 0.73rem;
      font-weight: 700;
      padding: 0.18rem 0.55rem;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.85);
      color: var(--mf-text-primary);
    }

    .signal-desc {
      margin: 0 0 0.4rem;
      font-size: 0.88rem;
      color: var(--mf-text-primary);
    }

    .signal-disclaimer {
      margin: 0;
      font-size: 0.78rem;
      color: var(--mf-text-secondary);
      font-style: italic;
    }

    .no-signals {
      margin: 0;
      font-size: 0.9rem;
      color: var(--mf-text-secondary);
    }
  `,
})
export class AlertSignalsCardComponent {
  readonly signals = input.required<AlertSignal[]>();

  protected readonly hasPrioritySignals = computed(() =>
    this.signals().some(
      (signal) => signal.severity === 'immediate_review' || signal.severity === 'attention'
    )
  );
}
