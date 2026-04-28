import { api } from "@/lib/axios";

export type PlatformSettings = {
  logoUrl: string | null;
  platformName: string;
};

export const settingsApi = {
  getSettings: (): Promise<PlatformSettings> =>
    api.get("/settings").then((r) => r.data),

  uploadLogo: (file: File): Promise<{ logoUrl: string }> => {
    const form = new FormData();
    form.append("file", file);
    return api
      .post("/settings/logo", form, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      .then((r) => r.data);
  },

  setPlatformName: (name: string): Promise<{ platformName: string }> =>
    api.put("/settings/name", { name }).then((r) => r.data),
};
