export type JobId = string & { readonly __brand: 'JobId' };

export function jobId(value: string): JobId {
  if (!value) throw new Error('JobId cannot be empty');
  return value as JobId;
}
