export type ProviderAuthResult = {
  status: 'unavailable';
  message: string;
};

const unavailable: ProviderAuthResult = {
  status: 'unavailable',
  message: 'Parent accounts are not connected yet. Choose demo mode to continue on this device.',
};

export const authService = {
  async signInWithEmail(email: string, password: string): Promise<ProviderAuthResult> {
    void email;
    void password;
    return unavailable;
  },

  async createAccount(email: string, password: string): Promise<ProviderAuthResult> {
    void email;
    void password;
    return unavailable;
  },

  async signInWithGoogle(): Promise<ProviderAuthResult> {
    return unavailable;
  },

  async requestPasswordReset(email: string): Promise<ProviderAuthResult> {
    void email;
    return unavailable;
  },
};
