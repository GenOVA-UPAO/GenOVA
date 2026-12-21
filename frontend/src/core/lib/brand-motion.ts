// Cuándo se reproducen las animaciones de marca que tapan la pantalla (la intro del
// acceso y la bienvenida tras iniciar sesión). Nunca si la persona pidió reducir el
// movimiento, ni en tests ni bajo automatización (Playwright/axe): ahí solo
// retrasarían cada escenario y taparían lo que se está probando.

const INTRO_SEEN_KEY = "genova.intro-vista";

export function fullScreenMotionAllowed(): boolean {
  if (import.meta.env.MODE === "test") return false;
  if (typeof window === "undefined" || navigator.webdriver) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** La intro sale una vez por sesión del navegador (pestaña), en la primera pantalla de acceso. */
export function shouldPlayIntro(): boolean {
  if (!fullScreenMotionAllowed()) return false;
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === null;
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, "1");
  } catch {
    // Sin sessionStorage (modo privado estricto) la intro puede repetirse: no es grave.
  }
}

// En memoria a propósito: la bienvenida sale al entrar desde el login, no al recargar.
let welcomePending = false;

/** El login la pide justo antes de navegar a la app. */
export function requestWelcome(): void {
  welcomePending = fullScreenMotionAllowed();
}

export function isWelcomePending(): boolean {
  return welcomePending;
}

export function clearWelcome(): void {
  welcomePending = false;
}
