import { AiStructuredSummary, AlertSignal, CreateCasePayload } from '../models';

export interface AiAnalysisOutput {
  summary: AiStructuredSummary;
  alertSignals: AlertSignal[];
}

/**
 * Contract for consuming the AI clinical intake analysis.
 * Angular only presents the structured analysis output returned by this gateway.
 * Future AWS integration can replace the simulator provider with an HTTP REST API client.
 */
export abstract class AiAnalysisGateway {
  abstract analyzeCaseIntake(
    payload: CreateCasePayload,
    registeredAt: string,
    caseSeed: string
  ): AiAnalysisOutput;
}
