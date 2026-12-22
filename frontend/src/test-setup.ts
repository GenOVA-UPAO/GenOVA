/**
 * Setup global para las unitarias (Vitest + jsdom).
 *
 * Bajo Node 25 + jsdom 28 + el builder `@angular/build:unit-test`, el
 * `localStorage` que llega al test es un objeto plano sin métodos
 * (`clear`/`getItem`/`setItem`…) o una instancia de `Storage` cuyo backend
 * (`--localstorage-file`) no está configurado y lanza al usarse. Eso rompe
 * cualquier servicio que persista preferencias (ThemeService,
 * CrearOvaTourService, etc.).
 *
 * Aquí instalamos una implementación en memoria conforme a la Web Storage API,
 * con los métodos en `Storage.prototype`, de modo que:
 *
 *  - el código de producción funciona igual que en el navegador, y
 *  - los specs que hacen `vi.spyOn(Storage.prototype, "getItem")` siguen
 *    interceptando las llamadas reales de `localStorage`.
 */

class MemoryStorage {
  private readonly map = new Map<string, string>();

  get length(): number {
    return this.map.size;
  }

  clear(): void {
    this.map.clear();
  }

  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.map.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.map.delete(key);
  }

  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

function define(target: object, name: string, value: unknown): void {
  Object.defineProperty(target, name, { value, configurable: true, writable: true });
}

// `Storage` global unificado: su prototype es el que espían los specs.
define(globalThis, "Storage", MemoryStorage);
if (typeof window !== "undefined" && window !== (globalThis as unknown)) {
  define(window, "Storage", MemoryStorage);
}

for (const name of ["localStorage", "sessionStorage"] as const) {
  const instance = new MemoryStorage();
  define(globalThis, name, instance);
  if (typeof window !== "undefined" && window !== (globalThis as unknown)) {
    define(window, name, instance);
  }
}

import "@testing-library/jest-dom/vitest";
import "@/core/i18n/config";

import { cleanup } from "@testing-library/react";
import i18n from "i18next";
import { afterEach, beforeAll, beforeEach } from "vitest";

import { loadLanguage } from "@/core/i18n/config";
import { SUPPORTED_LANGUAGES } from "@/core/i18n/languages";

// En la app los idiomas se descargan al elegirlos; los tests cambian de idioma
// con i18n.changeLanguage directamente, así que se dejan todos cargados.
beforeAll(async () => {
  await Promise.all(SUPPORTED_LANGUAGES.map(loadLanguage));
});

// Los asserts existentes están en español: cada test arranca en español.
beforeEach(async () => {
  await i18n.changeLanguage("es");
});

afterEach(() => {
  cleanup();
});

// jsdom has no ResizeObserver; Radix primitives (checkbox, select, tooltip) measure with it.
class ResizeObserverStub {
  observe(): void {
    // no-op in tests
  }
  unobserve(): void {
    // no-op in tests
  }
  disconnect(): void {
    // no-op in tests
  }
}
if (!("ResizeObserver" in globalThis)) {
  Object.defineProperty(globalThis, "ResizeObserver", { value: ResizeObserverStub, writable: true });
}
