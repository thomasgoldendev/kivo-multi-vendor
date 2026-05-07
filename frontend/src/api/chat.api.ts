import { api } from "@/lib/axios";

export const chatApi = {
  send: (message: string, sessionId: string) =>
    api
      .post<{ textResponse: string; sources: unknown[] }>("/chat", {
        message,
        sessionId,
      })
      .then((r) => r.data),
};
