import type { ReactNode } from 'react';
import { AuthProvider } from './AuthContext';

export default function AuthShell({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
