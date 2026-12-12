import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import {
  EmergencyCase,
  OPERATIONAL_STATUS_OPTIONS,
  OperationalStatus,
} from '../../core/models';
import { AuthService, CaseDataGateway, calculateAgeFromBirthDate } from '../../core/services';
import {
  AlertBannerComponent,
  IconComponent,
  StatusBadgeComponent,
} from '../../shared/components';

@Component({
  selector: 'app-nursing-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, IconComponent, StatusBadgeComponent, AlertBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nursing-dashboard.component.html',
  styleUrl: './nursing-dashboard.component.scss',
})
export class NursingDashboardComponent {
  private readonly caseGateway = inject(CaseDataGateway);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly statusOptions = OPERATIONAL_STATUS_OPTIONS;
  protected readonly stats = this.caseGateway.stats;

  protected readonly searchTerm = signal('');
  protected readonly selectedStatus = signal<OperationalStatus | 'Todos'>('Todos');

  protected readonly filteredCases = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const statusFilter = this.selectedStatus();
    const allCases = this.caseGateway.cases();

    return allCases.filter((item) => {
      const matchesStatus =
        statusFilter === 'Todos' || item.operationalStatus === statusFilter;

      if (!matchesStatus) {
        return false;
      }

      if (!query) {
        return true;
      }

      const fullName = `${item.patient.firstName} ${item.patient.lastName}`.toLowerCase();
      return (
        item.caseNumber.toLowerCase().includes(query) ||
        fullName.includes(query) ||
        item.patient.documentNumber.toLowerCase().includes(query)
      );
    });
  });

  protected updateSearch(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.searchTerm.set(input.value);
  }

  protected updateStatusFilter(event: Event): void {
    const select = event.target as HTMLSelectElement;
    this.selectedStatus.set(select.value as OperationalStatus | 'Todos');
  }

  protected selectStatusFromCard(status: OperationalStatus | 'Todos'): void {
    this.selectedStatus.set(status);
  }

  protected resetFilters(): void {
    this.searchTerm.set('');
    this.selectedStatus.set('Todos');
  }

  protected startReviewAndOpen(item: EmergencyCase): void {
    const actor = this.authService.currentUserEmail() ?? 'Personal de Enfermería';
    this.caseGateway.startNursingReview(item.id, actor);
    void this.router.navigate(['/caso', item.id]);
  }

  protected needsNursingReview(item: EmergencyCase): boolean {
    return (
      item.operationalStatus === 'PENDING_NURSING_REVIEW' ||
      item.operationalStatus === 'RECIBIDO'
    );
  }

  protected getPatientAge(birthDate: string): number {
    return calculateAgeFromBirthDate(birthDate);
  }

  protected hasImmediateReviewAlert(emergencyCase: EmergencyCase): boolean {
    return emergencyCase.alertSignals.some((signal) => signal.severity === 'immediate_review');
  }
}
