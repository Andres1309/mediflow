import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { EmergencyCase, OPERATIONAL_STATUS_OPTIONS, OperationalStatus } from '../../core/models';
import { AuthService, CaseDataGateway, calculateAgeFromBirthDate } from '../../core/services';
import { AlertBannerComponent, IconComponent, StatusBadgeComponent } from '../../shared/components';

@Component({
  selector: 'app-nursing-dashboard',
  standalone: true,
  imports: [RouterLink, DatePipe, IconComponent, StatusBadgeComponent, AlertBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './nursing-dashboard.component.html',
  styleUrl: './nursing-dashboard.component.scss',
})
export class NursingDashboardComponent implements OnInit {
  private readonly caseGateway = inject(CaseDataGateway);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly statusOptions = OPERATIONAL_STATUS_OPTIONS;
  protected readonly stats = this.caseGateway.stats;

  protected readonly searchTerm = signal('');
  protected readonly selectedStatus = signal<OperationalStatus | 'Todos'>('Todos');

  protected readonly isLoading = signal(true);
  protected readonly dashboardError = signal<string | null>(null);
  protected readonly actionError = signal<string | null>(null);
  protected readonly processingCaseId = signal<string | null>(null);

  protected readonly filteredCases = computed(() => {
    const query = this.searchTerm().trim().toLowerCase();
    const statusFilter = this.selectedStatus();
    const allCases = this.caseGateway.cases();

    return allCases.filter((item) => {
      const matchesStatus = statusFilter === 'Todos' || item.operationalStatus === statusFilter;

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

  protected async startReviewAndOpen(item: EmergencyCase): Promise<void> {
    if (this.processingCaseId()) {
      return;
    }

    this.actionError.set(null);
    this.processingCaseId.set(item.id);

    const actor = this.authService.currentUserEmail() ?? 'Personal de Enfermería';

    try {
      const updatedCase = await this.caseGateway.startNursingReview(item.id, actor);

      if (!updatedCase) {
        throw new Error('No se pudo recuperar el caso actualizado.');
      }

      await this.router.navigate(['/caso', item.id]);
    } catch (error: unknown) {
      console.error('Error al iniciar la revisión:', error);
      this.actionError.set(
        `No fue posible iniciar la revisión del caso ${item.caseNumber}. Inténtalo nuevamente.`,
      );
    } finally {
      this.processingCaseId.set(null);
    }
  }

  protected needsNursingReview(item: EmergencyCase): boolean {
    return (
      item.operationalStatus === 'PENDING_NURSING_REVIEW' || item.operationalStatus === 'RECIBIDO'
    );
  }

  protected getPatientAge(birthDate: string): number {
    return calculateAgeFromBirthDate(birthDate);
  }

  protected hasImmediateReviewAlert(emergencyCase: EmergencyCase): boolean {
    return emergencyCase.alertSignals.some((signal) => signal.severity === 'immediate_review');
  }

  ngOnInit(): void {
    void this.loadDashboard();
  }

  protected async loadDashboard(): Promise<void> {
    this.isLoading.set(true);
    this.dashboardError.set(null);

    try {
      await this.caseGateway.loadDashboard();
    } catch (error: unknown) {
      console.error('Error al cargar el dashboard:', error);
      this.dashboardError.set(
        'No fue posible cargar los casos. Verifica la conexión con el servidor e inténtalo nuevamente.',
      );
    } finally {
      this.isLoading.set(false);
    }
  }
}
