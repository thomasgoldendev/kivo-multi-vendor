import { useQuery } from "@tanstack/react-query";
import { userApi } from "@/api/user.api";
import { useAuthStore } from "@/stores/auth.store";

export function useIsPremium() {
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ["premium-status", user?.id],
    queryFn: () => userApi.getPremiumStatus(),
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 5,
  });

  return {
    isPremium: data?.isPremium ?? false,
    premiumExpiresAt: data?.premiumExpiresAt ?? null,
    cancelAtPeriodEnd: data?.cancelAtPeriodEnd ?? false,
    manageable: data?.manageable ?? false,
    isLoading,
  };
}
