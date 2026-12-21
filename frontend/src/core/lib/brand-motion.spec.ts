import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearWelcome,
  fullScreenMotionAllowed,
  isWelcomePending,
  markIntroSeen,
  requestWelcome,
  shouldPlayIntro,
} from "./brand-motion";

function stubBrowser({ reduced = false, webdriver = false } = {}) {
  vi.stubEnv("MODE", "production");
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: reduced && query.includes("reduce") }));
  Object.defineProperty(navigator, "webdriver", { value: webdriver, configurable: true });
}

describe("brand-motion", () => {
  beforeEach(() => {
    sessionStorage.clear();
    clearWelcome();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    Object.defineProperty(navigator, "webdriver", { value: false, configurable: true });
  });

  it("no anima a pantalla completa en tests", () => {
    expect(fullScreenMotionAllowed()).toBe(false);
    expect(shouldPlayIntro()).toBe(false);
  });

  it("anima en un navegador sin preferencias de movimiento", () => {
    stubBrowser();
    expect(fullScreenMotionAllowed()).toBe(true);
  });

  it("respeta prefers-reduced-motion", () => {
    stubBrowser({ reduced: true });
    expect(fullScreenMotionAllowed()).toBe(false);
  });

  it("no anima bajo automatización (Playwright, axe)", () => {
    stubBrowser({ webdriver: true });
    expect(fullScreenMotionAllowed()).toBe(false);
  });

  it("la intro sale una sola vez por sesión", () => {
    stubBrowser();
    expect(shouldPlayIntro()).toBe(true);
    markIntroSeen();
    expect(shouldPlayIntro()).toBe(false);
  });

  it("la bienvenida se pide al entrar y se consume una vez", () => {
    stubBrowser();
    expect(isWelcomePending()).toBe(false);
    requestWelcome();
    expect(isWelcomePending()).toBe(true);
    clearWelcome();
    expect(isWelcomePending()).toBe(false);
  });

  it("no pide la bienvenida si no se puede animar", () => {
    stubBrowser({ reduced: true });
    requestWelcome();
    expect(isWelcomePending()).toBe(false);
  });
});
