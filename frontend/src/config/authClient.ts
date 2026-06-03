import { createAuthClient } from 'better-auth/react';

const baseURL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? '';

if (!baseURL) {
  throw new Error('VITE_API_URL must be set');
}

const authClient = createAuthClient({
  baseURL,
  fetchOptions: {
    credentials: 'include',
  },
});
export const { signIn, signOut, useSession } = authClient;
