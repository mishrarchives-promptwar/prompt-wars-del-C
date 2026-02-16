
import React, { createContext, useContext, ReactNode } from 'react';
import { useGoogleAuth } from '../hooks/useGoogleAuth';
import { UserProfile } from '../types';

interface AuthContextType {
  token: string | null;
  user: UserProfile | null;
  login: () => void;
  requestDriveAccess: () => void;
  error: string | null;
  isLoading: boolean;
  needsDrivePermission: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const auth = useGoogleAuth();

  return (
    <AuthContext.Provider value={auth}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
