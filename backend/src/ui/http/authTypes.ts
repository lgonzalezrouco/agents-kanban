export type AuthSession = {
  session: {
    id: string;
    createdAt: Date;
    updatedAt: Date;
    userId: string;
    expiresAt: Date;
    token: string;
  };
  user: {
    id: string;
    createdAt: Date;
    updatedAt: Date;
    email: string;
    emailVerified: boolean;
    name: string;
    githubLogin?: string | null | undefined;
  };
};

export type SessionReader = {
  api: {
    getSession: (input: { headers: Headers }) => Promise<AuthSession | null>;
  };
};
