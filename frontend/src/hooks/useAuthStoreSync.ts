import { useEffect } from "react";
import { useSession } from "@/lib/auth-client";
import { useAuthStore } from "@/stores/auth.store";
import type { UserRole } from "@/types";

type SessionUser = {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: UserRole;
  isPremium?: boolean;
  premiumExpiresAt?: string;
};

export function useAuthStoreSync() {
  const { data: session, isPending } = useSession();
  const setUser = useAuthStore((state) => state.setUser);
  const clearUser = useAuthStore((state) => state.clearUser);

  useEffect(() => {
    if (isPending) {
      return;
    }

    const user = session?.user as SessionUser | undefined;

    if (user?.id && user?.email) {
      setUser({
        id: user.id,
        name: user.name,
        email: user.email,
        image: user.image ?? undefined,
        role: user.role,
        isPremium: user.isPremium ?? false,
        premiumExpiresAt: user.premiumExpiresAt ?? undefined,
      });
      return;
    }

    clearUser();
  }, [session, isPending, setUser, clearUser]);

  return {
    session,
    isPending,
  };
}
