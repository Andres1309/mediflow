import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { OPERATIONAL_STATUS_LABELS, OperationalStatus } from '../../core/models';
import { CaseApiService } from '../../core/services';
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
  private readonly caseApi = inject(CaseApiService);

  protected readonly confirmationState = toSignal(
    this.route.queryParamMap.pipe(
      switchMap((params) => {
        const caseId = params.get('caso');

        if (!caseId) {
          return of({ status: 'not-found' as const });
        }

        return this.caseApi.getCaseById(caseId).pipe(
          map((registeredCase) => ({
            status: 'loaded' as const,
            registeredCase,
          })),
          startWith({ status: 'loading' as const }),
          catchError((error: unknown) => {
            if (error instanceof HttpErrorResponse && error.status === 404) {
              return of({ status: 'not-found' as const });
            }

            return of({ status: 'error' as const });
          }),
        );
      }),
    ),
    { initialValue: { status: 'loading' as const } },
  );

  protected readonly registeredCase = computed(() => {
    const state = this.confirmationState();
    return state.status === 'loaded' ? state.registeredCase : null;
  });

  protected reloadPage(): void {
    window.location.reload();
  }

  protected getStatusLabel(status: OperationalStatus): string {
    return OPERATIONAL_STATUS_LABELS[status];
  }
}
