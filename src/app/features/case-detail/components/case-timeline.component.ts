import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { CaseHistory } from '../../../core/models';
import { IconComponent } from '../../../shared/components';

@Component({
  selector: 'app-case-timeline',
  standalone: true,
  imports: [DatePipe, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="mf-card" aria-labelledby="history-heading">
      <div class="mf-card-header">
        <h2 id="history-heading" class="mf-card-title">
          <app-icon name="history" [size]="19" />
          <span>Historial del caso ({{ history().length }})</span>
        </h2>
      </div>

      <ol class="timeline">
        @for (entry of history(); track entry.id) {
          <li class="timeline-item" [class]="'type-' + entry.actionType">
            <span class="timeline-marker" aria-hidden="true"></span>
            <div class="timeline-content">
              <div class="timeline-head">
                <strong>{{ entry.title }}</strong>
                <time [attr.datetime]="entry.timestamp">
                  {{ entry.timestamp | date: 'dd/MM/yyyy HH:mm' }}
                </time>
              </div>
              <p>{{ entry.description }}</p>
              <span class="timeline-actor">Responsable: {{ entry.actor }}</span>
            </div>
          </li>
        }
      </ol>
    </section>
  `,
  styles: `
    .timeline {
      list-style: none;
      margin: 0;
      padding: 0 0 0 0.75rem;
      border-left: 2px solid var(--mf-border);
      display: flex;
      flex-direction: column;
      gap: 1.05rem;
    }

    .timeline-item {
      position: relative;
      padding-left: 1rem;
    }

    .timeline-marker {
      position: absolute;
      left: -1.19rem;
      top: 0.3rem;
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: var(--mf-teal-600);
      border: 2px solid #ffffff;
      box-shadow: 0 0 0 2px var(--mf-teal-100);
    }

    .type-NURSING_REVIEW_STARTED .timeline-marker {
      background: var(--mf-warning-600);
      box-shadow: 0 0 0 2px var(--mf-warning-100);
    }

    .type-NURSING_ASSESSMENT_RECORDED .timeline-marker,
    .type-TRIAGE_ASSIGNED .timeline-marker {
      background: var(--mf-navy-900);
      box-shadow: 0 0 0 2px var(--mf-navy-100);
    }

    .type-MEDICAL_ATTENTION_STARTED .timeline-marker {
      background: #4338ca;
      box-shadow: 0 0 0 2px #e0e7ff;
    }

    .type-MEDICAL_ATTENTION_COMPLETED .timeline-marker {
      background: var(--mf-success-600);
      box-shadow: 0 0 0 2px var(--mf-success-100);
    }

    .timeline-head {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      justify-content: space-between;
      gap: 0.5rem;
    }

    .timeline-head strong {
      font-size: 0.9rem;
      color: var(--mf-navy-900);
    }

    .timeline-head time {
      font-size: 0.76rem;
      color: var(--mf-text-muted);
      font-weight: 600;
    }

    .timeline-content p {
      margin: 0.2rem 0 0.25rem;
      font-size: 0.85rem;
      color: var(--mf-text-secondary);
    }

    .timeline-actor {
      font-size: 0.75rem;
      font-weight: 600;
      color: var(--mf-teal-700);
    }
  `,
})
export class CaseTimelineComponent {
  readonly history = input.required<CaseHistory[]>();
}
