'use client';

import { createContext, useContext, ReactNode } from 'react';
// Données exposées au navigateur : jamais la version de session ni le rôle
export interface ClientUser {
  userId: string;
  name: string;
  email: string;
}

interface AuthContextType {
  user: ClientUser | null;
}

const AuthContext = createContext<AuthContextType>({ user: null });

export function AuthProvider({ user, children }: { user: ClientUser | null; children: ReactNode }) {
  return <AuthContext.Provider value={{ user }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
