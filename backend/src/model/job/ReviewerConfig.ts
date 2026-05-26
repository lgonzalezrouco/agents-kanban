export type ReviewerModel = 'opus-4.7' | 'sonnet-4.6' | 'haiku-4.5';

export interface ReviewerConfig {
  readonly model: ReviewerModel;
}
