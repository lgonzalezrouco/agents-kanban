export interface LogFields {
  [key: string]: unknown;
}

export interface Logger {
  info(fields: LogFields, msg: string): void;
  warn(fields: LogFields, msg: string): void;
  error(fields: LogFields, msg: string): void;
}

export function createLogger(): Logger {
  return {
    info: (fields, msg) => console.log(JSON.stringify({ level: 'info', ...fields, msg })),
    warn: (fields, msg) => console.warn(JSON.stringify({ level: 'warn', ...fields, msg })),
    error: (fields, msg) => console.error(JSON.stringify({ level: 'error', ...fields, msg })),
  };
}
