import { describe, it, expect, beforeEach, vi, type Mock } from "vitest";
import type { ReactNode } from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { settingsApi } from "@/api/settings.api";
import { usePlatformSettings } from "./usePlatformLogo";

vi.mock("@/api/settings.api", () => ({
  settingsApi: { getSettings: vi.fn() },
}));

const getSettings = settingsApi.getSettings as unknown as Mock;

const wrapper = ({ children }: { children: ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};

describe("usePlatformSettings", () => {
  beforeEach(() => getSettings.mockReset());

  it('falls back to the "Cheebo" name and a null logo before data loads', () => {
    getSettings.mockResolvedValue({ logoUrl: "/x.png", platformName: "MyShop" });
    const { result } = renderHook(() => usePlatformSettings(), { wrapper });
    // Assert the synchronous first render, before the query resolves.
    expect(result.current.platformName).toBe("Cheebo");
    expect(result.current.logoUrl).toBeNull();
  });

  it("surfaces the configured platform name and logo url", async () => {
    getSettings.mockResolvedValue({
      logoUrl: "/uploads/logo.png",
      platformName: "MyShop",
    });
    const { result } = renderHook(() => usePlatformSettings(), { wrapper });
    await waitFor(() => expect(result.current.platformName).toBe("MyShop"));
    expect(result.current.logoUrl).toBe("/uploads/logo.png");
  });

  it("surfaces a null logo while passing the configured name through", async () => {
    getSettings.mockResolvedValue({ logoUrl: null, platformName: "MyShop" });
    const { result } = renderHook(() => usePlatformSettings(), { wrapper });
    await waitFor(() => expect(result.current.platformName).toBe("MyShop"));
    expect(result.current.logoUrl).toBeNull();
  });
});
