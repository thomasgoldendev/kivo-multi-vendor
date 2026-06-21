import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { userApi } from "@/api/user.api";

export const myProfileKeys = {
  detail: ["my-profile"] as const,
};

/** The authenticated user's full profile (the auth store omits `phone`). */
export function useMyProfile() {
  return useQuery({
    queryKey: myProfileKeys.detail,
    queryFn: () => userApi.getMe(),
    staleTime: 1000 * 60,
  });
}

export function useUpdateMyProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name?: string; phone?: string }) =>
      userApi.updateMe(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: myProfileKeys.detail });
    },
  });
}

export function useUploadMyAvatar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => userApi.uploadMyAvatar(file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: myProfileKeys.detail });
    },
  });
}
