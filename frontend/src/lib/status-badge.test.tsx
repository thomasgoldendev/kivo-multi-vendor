import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  ORDER_STATUS_BADGE,
  APPLICATION_STATUS_BADGE,
  STORE_STATUS_BADGE,
  badgeToneClass,
  BADGE_TONES,
} from "./status-badge";
import { StatusBadge } from "@/components/StatusBadge";

describe("status-badge helper", () => {
  it("maps order statuses to a label and tone", () => {
    expect(ORDER_STATUS_BADGE.DELIVERED).toEqual({
      label: "Delivered",
      tone: "success",
    });
    expect(ORDER_STATUS_BADGE.PENDING.tone).toBe("warning");
    expect(ORDER_STATUS_BADGE.CANCELLED.tone).toBe("danger");
    expect(ORDER_STATUS_BADGE.REFUNDED.tone).toBe("neutral");
  });

  it("maps seller-application statuses to tones", () => {
    expect(APPLICATION_STATUS_BADGE.APPROVED.tone).toBe("success");
    expect(APPLICATION_STATUS_BADGE.REJECTED.tone).toBe("danger");
    expect(APPLICATION_STATUS_BADGE.MORE_INFO_REQUESTED.tone).toBe("info");
  });

  it("maps store statuses to tones", () => {
    expect(STORE_STATUS_BADGE.ACTIVE.tone).toBe("success");
    expect(STORE_STATUS_BADGE.SUSPENDED.tone).toBe("danger");
    expect(STORE_STATUS_BADGE.PENDING.tone).toBe("warning");
  });

  it("gives every tone both light and dark classes (theme-aware, defined once)", () => {
    for (const tone of BADGE_TONES) {
      const cls = badgeToneClass(tone);
      expect(cls).toMatch(/(^|\s)bg-/); // light background
      expect(cls).toMatch(/dark:bg-/); // dark background
      expect(cls).toMatch(/dark:text-/); // dark foreground
    }
  });

  it("renders a StatusBadge with the label and its tone classes", () => {
    render(<StatusBadge spec={ORDER_STATUS_BADGE.DELIVERED} />);
    const badge = screen.getByText("Delivered");
    expect(badge.className).toMatch(/dark:/);
  });
});
