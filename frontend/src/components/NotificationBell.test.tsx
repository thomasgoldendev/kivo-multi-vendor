import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { AppNotification } from "@/api/notification.api";
import NotificationBell from "./NotificationBell";

// State the mocked notification hooks read from. vi.hoisted keeps it available
// inside the (hoisted) vi.mock factories.
const h = vi.hoisted(() => ({
  unread: 0,
  notifs: [] as AppNotification[],
  isLoading: false,
  markRead: vi.fn(),
  markAllRead: vi.fn(),
}));

vi.mock("@/hooks/useNotifications", () => ({
  useUnreadCount: () => ({ data: { count: h.unread } }),
  useNotifications: () => ({ data: { data: h.notifs }, isLoading: h.isLoading }),
  useMarkRead: () => ({ mutate: h.markRead }),
  useMarkAllRead: () => ({ mutate: h.markAllRead, isPending: false }),
}));

// Render the popover/scroll content inline so the assertions target the
// component's branching, not Radix's portal/open mechanics.
vi.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PopoverContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/ui/scroll-area", () => ({
  ScrollArea: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const notif = (overrides: Partial<AppNotification> = {}): AppNotification => ({
  id: 1,
  userId: "u1",
  type: "ORDER",
  title: "Order shipped",
  message: "Your order is on its way",
  read: false,
  metadata: null,
  createdAt: "2026-06-01T00:00:00.000Z",
  ...overrides,
});

describe("NotificationBell", () => {
  beforeEach(() => {
    h.unread = 0;
    h.notifs = [];
    h.isLoading = false;
    h.markRead.mockReset();
    h.markAllRead.mockReset();
  });

  describe("unread badge", () => {
    it("hides the badge when there are no unread notifications", () => {
      h.unread = 0;
      render(<NotificationBell />);
      expect(screen.queryByText("0")).not.toBeInTheDocument();
    });

    it("shows the exact count when there are unread notifications", () => {
      h.unread = 5;
      render(<NotificationBell />);
      expect(screen.getByText("5")).toBeInTheDocument();
    });

    it('caps the badge at "99+" past 99', () => {
      h.unread = 150;
      render(<NotificationBell />);
      expect(screen.getByText("99+")).toBeInTheDocument();
    });
  });

  describe("list states", () => {
    it("shows a loading indicator while notifications load", () => {
      h.isLoading = true;
      render(<NotificationBell />);
      expect(screen.getByText("Loading…")).toBeInTheDocument();
    });

    it('shows an "All caught up!" empty state when there are none', () => {
      h.notifs = [];
      render(<NotificationBell />);
      expect(screen.getByText("All caught up!")).toBeInTheDocument();
    });

    it("renders each notification's title and message", () => {
      h.notifs = [notif({ title: "Order shipped", message: "On its way" })];
      render(<NotificationBell />);
      expect(screen.getByText("Order shipped")).toBeInTheDocument();
      expect(screen.getByText("On its way")).toBeInTheDocument();
    });
  });

  describe("interactions", () => {
    it("marks an unread notification read when clicked", () => {
      h.notifs = [notif({ id: 42, read: false })];
      render(<NotificationBell />);
      fireEvent.click(screen.getByText("Order shipped"));
      expect(h.markRead).toHaveBeenCalledWith(42);
    });

    it("does not re-mark an already-read notification", () => {
      h.notifs = [notif({ id: 42, read: true })];
      render(<NotificationBell />);
      fireEvent.click(screen.getByText("Order shipped"));
      expect(h.markRead).not.toHaveBeenCalled();
    });

    it('"Mark all read" triggers the bulk mutation', () => {
      h.unread = 3;
      render(<NotificationBell />);
      fireEvent.click(screen.getByRole("button", { name: /mark all read/i }));
      expect(h.markAllRead).toHaveBeenCalledTimes(1);
    });

    it("hides the bulk action when nothing is unread", () => {
      h.unread = 0;
      render(<NotificationBell />);
      expect(
        screen.queryByRole("button", { name: /mark all read/i }),
      ).not.toBeInTheDocument();
    });
  });
});
