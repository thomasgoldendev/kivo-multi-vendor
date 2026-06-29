import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import ChatMessage from "./ChatMessage";

const TABLE_MD = ["| City | Orders |", "| --- | --- |", "| Tunis | 12 |"].join(
  "\n",
);

describe("ChatMessage", () => {
  it("renders an assistant markdown table as a real table element", () => {
    render(<ChatMessage role="assistant" content={TABLE_MD} />);
    const table = screen.getByRole("table");
    expect(table).toBeInTheDocument();
    expect(screen.getByText("Tunis")).toBeInTheDocument();
  });

  it("wraps an assistant table in a horizontally scrollable container", () => {
    render(<ChatMessage role="assistant" content={TABLE_MD} />);
    const table = screen.getByRole("table");
    expect(table.closest(".overflow-x-auto")).not.toBeNull();
  });

  it("renders assistant markdown formatting (headings, links)", () => {
    render(
      <ChatMessage
        role="assistant"
        content={"## Summary\n\nSee [the docs](https://example.com)."}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Summary" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "the docs" })).toHaveAttribute(
      "href",
      "https://example.com",
    );
  });

  it("keeps user messages as verbatim plain text (no markdown parsing)", () => {
    const { container } = render(
      <ChatMessage role="user" content={TABLE_MD} />,
    );
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(container.textContent).toContain("| City | Orders |");
  });
});
