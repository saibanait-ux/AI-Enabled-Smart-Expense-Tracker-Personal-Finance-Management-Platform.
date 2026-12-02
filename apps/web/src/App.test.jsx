import { describe, it, expect, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App";

describe("Smart Expense Tracker", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("shows the login screen when no token exists", () => {
    render(<App />);

    expect(
      screen.getByText("Smart Expense Tracker")
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", { name: "Sign In" })
    ).toBeInTheDocument();
  });
});
