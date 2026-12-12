import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { OPERATIONAL_STATUS_LABELS, OperationalStatus } from '../../core/models';
import { CaseDataGateway } from '../../core/services';
import { AlertBannerComponent, IconComponent } from '../../shared/components';

@Component({
  selector: 'app-registration-confirmation',
  standalone: true,
  imports: [RouterLink, DatePipe, IconComponent, AlertBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './registration-confirmation.component.html',
  styleUrl: './registration-confirmation.component.scss',
})
export class RegistrationConfirmationComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly caseGateway = inject(CaseDataGateway);

  private readonly caseParam = toSignal(
    this.route.queryParamMap.pipe(map((params) => params.get('caso'))),
    { initialValue: null }
  );

  protected readonly registeredCase = computed(() => {
    const paramCode = this.caseParam();
    if (paramCode) {
      const found = this.caseGateway.getCaseById(paramCode);
      if (found) {
        return found;
      }
    }
    return this.caseGateway.lastCreatedCase();
  });

  protected getStatusLabel(status: OperationalStatus): string {
    return OPERATIONAL_STATUS_LABELS[status];
  }
}
