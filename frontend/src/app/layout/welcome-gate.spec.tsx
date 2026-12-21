import { render, screen } from "@testing-library/react";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import * as brandMotion from "@/core/lib/brand-motion";

vi.mock("@/core/auth/auth-store", () => ({
  useCurrentUser: () => ({ full_name: "Ana María Quispe" }),
}));

import { WelcomeGate } from "./welcome-gate";

describe("WelcomeGate", () => {
  // La bienvenida se carga en diferido: se precarga para que la prueba no dependa
  // de lo que tarde la transformación del módulo con la suite en paralelo.
  beforeAll(async () => {
    await import("./welcome-transition");
  });

  beforeEach(() => {
    brandMotion.clearWelcome();
    vi.restoreAllMocks();
  });

  it("no muestra nada si el login no pidió la bienvenida", () => {
    const { container } = render(<WelcomeGate />);
    expect(container).toBeEmptyDOMElement();
  });

  it("saluda por el nombre y consume la petición", async () => {
    vi.spyOn(brandMotion, "isWelcomePending").mockReturnValue(true);
    const clear = vi.spyOn(brandMotion, "clearWelcome");
    render(<WelcomeGate />);
    expect(await screen.findByRole("status", {}, { timeout: 5000 })).toHaveTextContent("Hola, Ana");
    expect(screen.getByRole("status")).toHaveTextContent("Tu espacio de OVAs está listo");
    expect(clear).toHaveBeenCalled();
  });
});
