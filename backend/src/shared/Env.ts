export type Env = {
  NODE_ENV: 'development' | 'test' | 'production';
  PORT: number;
  DASHBOARD_SECRET: string;
  CORS_ORIGIN: string;
};
