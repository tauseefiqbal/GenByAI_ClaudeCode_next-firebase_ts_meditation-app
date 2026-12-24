"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { clientAuth } from "@/lib/firebase/client";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import { useFavorites } from "@/hooks/use-favorites";

export interface ClientUser {
  uid: string;
  name: string;
  email: string;
  emailVerified: boolean;
  /** For showing the admin link only. The server verifies the claim on every request. */
  isAdmin: boolean;
}

interface AuthState {
  status: "loading" | "signed-in" | "signed-out";
  user: ClientUser | null;
}

const AuthContext = createContext<AuthState>({ status: "loading", user: null });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(
    isFirebaseConfigured ? { status: "loading", user: null } : { status: "signed-out", user: null },
  );

  useEffect(() => {
    if (!isFirebaseConfigured) return;
    return onIdTokenChanged(clientAuth(), async (user) => {
      if (!user) return setState({ status: "signed-out", user: null });
      const token = await user.getIdTokenResult().catch(() => null);
      setState({
        status: "signed-in",
        user: {
          uid: user.uid,
          name: user.displayName ?? "",
          email: user.email ?? "",
          emailVerified: user.emailVerified,
          isAdmin: token?.claims.admin === true,
        },
      });
    });
  }, []);

  const uid = state.user?.uid ?? null;
  useEffect(() => {
    if (state.status !== "loading") void useFavorites.getState().load(uid);
  }, [uid, state.status]);

  return <AuthContext value={useMemo(() => state, [state])}>{children}</AuthContext>;
}

export const useAuth = () => useContext(AuthContext);
