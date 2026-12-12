import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AlertBannerComponent, IconComponent, IconName } from '../../shared/components';

interface ProcessStep {
  stepNumber: number;
  title: string;
  description: string;
  icon: IconName;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, IconComponent, AlertBannerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
})
export class HomeComponent {
  protected readonly steps: readonly ProcessStep[] = [
    {
      stepNumber: 1,
      title: 'Registra tus datos',
      description:
        'Ingresa tu identificación, datos de contacto y entidad de salud de forma rápida y segura.',
      icon: 'user',
    },
    {
      stepNumber: 2,
      title: 'Describe tus síntomas',
      description:
        'Cuéntanos el motivo de consulta, inicio de síntomas, antecedentes y medicamentos actuales.',
      icon: 'clipboard',
    },
    {
      stepNumber: 3,
      title: 'El personal sanitario revisará tu información',
      description:
        'El equipo de enfermería recibe tu caso estructurado y realiza la valoración clínica presencial.',
      icon: 'stethoscope',
    },
  ];
}
