import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IconComponent, IconName } from '../icon/icon.component';

export type AlertBannerVariant = 'danger' | 'warning' | 'info' | 'success';

@Component({
  selector: 'app-alert-banner',
  standalone: true,
  imports: [IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="alert-banner" [class]="'alert-' + variant()" role="note">
      <span class="alert-icon">
        <app-icon [name]="iconName()" [size]="20" />
      </span>
      <div class="alert-body">
        @if (title()) {
          <strong class="alert-title">{{ title() }}</strong>
        }
        <p class="alert-message">{{ message() }}</p>
      </div>
    </div>
  `,
  styles: `
    .alert-banner {
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      padding: 0.95rem 1.1rem;
      border-radius: var(--mf-radius-md);
      border: 1px solid transparent;
      border-left-width: 4px;
    }

    .alert-icon {
      margin-top: 0.1rem;
      flex-shrink: 0;
    }

    .alert-body {
      display: flex;
      flex-direction: column;
      gap: 0.2rem;
    }

    .alert-title {
      font-size: 0.92rem;
      font-weight: 700;
    }

    .alert-message {
      margin: 0;
      font-size: 0.88rem;
      line-height: 1.48;
    }

    .alert-danger {
      background: var(--mf-danger-50);
      border-color: var(--mf-danger-border);
      border-left-color: var(--mf-danger-600);
      color: var(--mf-danger-700);
    }

    .alert-warning {
      background: var(--mf-warning-50);
      border-color: var(--mf-warning-border);
      border-left-color: var(--mf-warning-600);
      color: var(--mf-warning-700);
    }

    .alert-info {
      background: var(--mf-info-50);
      border-color: var(--mf-info-border);
      border-left-color: var(--mf-info-600);
      color: var(--mf-info-700);
    }

    .alert-success {
      background: var(--mf-success-50);
      border-color: var(--mf-success-border);
      border-left-color: var(--mf-success-600);
      color: var(--mf-success-700);
    }
  `,
})
export class AlertBannerComponent {
  readonly variant = input<AlertBannerVariant>('warning');
  readonly title = input<string>('');
  readonly message = input.required<string>();

  protected readonly iconName = computed<IconName>(() => {
    switch (this.variant()) {
      case 'danger':
      case 'warning':
        return 'alert';
      case 'success':
        return 'check-circle';
      case 'info':
        return 'info';
    }
  });
}
