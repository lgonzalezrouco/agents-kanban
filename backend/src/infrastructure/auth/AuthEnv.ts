export interface AuthEnv {
  NODE_ENV: 'development' | 'test' | 'production';
  CORS_ORIGIN: string;
  DATABASE_URL: string;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  AUTH_ALLOWED_GITHUB_LOGINS: readonly string[];
}
