import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { OPERATIONAL_STATUS_LABELS, OperationalStatus } from '../../../core/models';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="status-badge" [class]="statusClass()">
      <span class="status-dot" aria-hidden="true"></span>
      <span>{{ statusLabel() }}</span>
    </span>
  `,
  styles: `
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.42rem;
      padding: 0.28rem 0.7rem;
      border-radius: 999px;
      font-size: 0.78rem;
      font-weight: 600;
      white-space: nowrap;
      border: 1px solid transparent;
    }

    .status-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: currentColor;
      flex-shrink: 0;
    }

    .status-received {
      background: var(--mf-info-50);
      color: var(--mf-info-700);
      border-color: var(--mf-info-border);
    }

    .status-pending-nursing {
      background: var(--mf-warning-50);
      color: var(--mf-warning-700);
      border-color: var(--mf-warning-border);
    }

    .status-nursing-progress {
      background: var(--mf-teal-50);
      color: var(--mf-teal-700);
      border-color: var(--mf-teal-100);
    }

    .status-pending-medical {
      background: var(--mf-navy-50);
      color: var(--mf-navy-800);
      border-color: var(--mf-navy-100);
    }

    .status-medical-progress {
      background: #eef2ff;
      color: #3730a3;
      border-color: #c7d2fe;
    }

    .status-completed {
      background: var(--mf-success-50);
      color: var(--mf-success-700);
      border-color: var(--mf-success-border);
    }
  `,
})
export class StatusBadgeComponent {
  readonly status = input.required<OperationalStatus>();

  protected readonly statusLabel = computed(() => OPERATIONAL_STATUS_LABELS[this.status()]);

  protected readonly statusClass = computed(() => {
    switch (this.status()) {
      case 'RECIBIDO':
        return 'status-received';
      case 'PENDING_NURSING_REVIEW':
        return 'status-pending-nursing';
      case 'NURSING_REVIEW_IN_PROGRESS':
        return 'status-nursing-progress';
      case 'PENDING_MEDICAL_ATTENTION':
        return 'status-pending-medical';
      case 'MEDICAL_ATTENTION_IN_PROGRESS':
        return 'status-medical-progress';
      case 'COMPLETED':
        return 'status-completed';
    }
  });
}
