import { createAuthClient } from 'better-auth/react';

const baseURL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? '';

if (!baseURL) {
  throw new Error('VITE_API_URL must be set');
}

export const authClient = createAuthClient({ baseURL });
export const { signIn, signOut, useSession } = authClient;
