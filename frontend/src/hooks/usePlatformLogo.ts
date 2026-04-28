import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { settingsApi } from "@/api/settings.api";

export function usePlatformSettings() {
  const { data, isLoading } = useQuery({
    queryKey: ["platform-settings"],
    queryFn: () => settingsApi.getSettings(),
    staleTime: 1000 * 60 * 10,
  });

  return {
    logoUrl: data?.logoUrl ?? null,
    platformName: data?.platformName ?? "Cheebo",
    isLoading,
  };
}

/** @deprecated use usePlatformSettings */
export function usePlatformLogo() {
  return usePlatformSettings();
}

export function useUploadPlatformLogo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => settingsApi.uploadLogo(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-settings"] });
    },
  });
}

export function useSetPlatformName() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => settingsApi.setPlatformName(name),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["platform-settings"] });
    },
  });
}
