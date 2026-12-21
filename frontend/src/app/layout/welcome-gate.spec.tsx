import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as brandMotion from "@/core/lib/brand-motion";

vi.mock("@/core/auth/auth-store", () => ({
  useCurrentUser: () => ({ full_name: "Ana María Quispe" }),
}));

import { WelcomeGate } from "./welcome-gate";

describe("WelcomeGate", () => {
  beforeEach(() => {
    brandMotion.clearWelcome();
    vi.restoreAllMocks();
  });

  it("no muestra nada si el login no pidió la bienvenida", () => {
    const { container } = render(<WelcomeGate />);
    expect(container).toBeEmptyDOMElement();
  });

  it("saluda por el nombre y consume la petición", () => {
    vi.spyOn(brandMotion, "isWelcomePending").mockReturnValue(true);
    const clear = vi.spyOn(brandMotion, "clearWelcome");
    render(<WelcomeGate />);
    expect(screen.getByRole("status")).toHaveTextContent("Hola, Ana");
    expect(clear).toHaveBeenCalled();
  });
});
