import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import { DEFAULT_LANGUAGE, detectLanguage, type Language, storeLanguage } from "./languages";

type Bundle = Record<string, unknown>;
type Loader = () => Promise<Bundle>;

const LOCALE_FILE = /\.\/locales\/([^/]+)\/([^/]+)\.json$/;

/**
 * Recursos por idioma, un JSON por namespace: `locales/<idioma>/<namespace>.json`.
 *
 * Solo el idioma por defecto (que es también el de respaldo) viaja con el arranque:
 * pinta sin esperas y garantiza que nunca se vean claves crudas. Los demás se piden
 * al usarlos, así quien navega en español no descarga el inglés (~40 kB gzip).
 * El glob tiene que ser literal: si cambia DEFAULT_LANGUAGE, cambia esta ruta
 * (lo comprueba i18n.spec.ts).
 */
const defaultFiles = import.meta.glob<Bundle>("./locales/es/*.json", {
  eager: true,
  import: "default",
});
const lazyFiles = import.meta.glob<Bundle>(["./locales/*/*.json", "!./locales/es/*.json"], {
  import: "default",
});

/** Idiomas cuyos recursos ya están en i18next (o en camino). */
const loading = new Map<string, Promise<void>>();

function byNamespace<T>(files: Record<string, T>, language: string): [string, T][] {
  return Object.entries(files).flatMap(([path, value]) => {
    const [, fileLanguage, namespace] = LOCALE_FILE.exec(path) ?? [];
    return fileLanguage === language && namespace ? [[namespace, value] as [string, T]] : [];
  });
}

/** Trae y registra los namespaces de un idioma una sola vez. */
export function loadLanguage(language: Language): Promise<void> {
  const cached = loading.get(language);
  if (cached) return cached;
  const pending = Promise.all(
    byNamespace<Loader>(lazyFiles, language).map(async ([namespace, load]) => {
      i18n.addResourceBundle(language, namespace, await load(), true, true);
    }),
  ).then(
    () => undefined,
    (error: unknown) => {
      // Sin red no se queda cacheado el fallo: el siguiente intento vuelve a pedirlo.
      loading.delete(language);
      throw error;
    },
  );
  loading.set(language, pending);
  return pending;
}

void i18n.use(initReactI18next).init({
  resources: { [DEFAULT_LANGUAGE]: Object.fromEntries(byNamespace(defaultFiles, DEFAULT_LANGUAGE)) },
  // Arranca en el idioma por defecto; `i18nReady` cambia al detectado ya con sus textos.
  lng: DEFAULT_LANGUAGE,
  fallbackLng: DEFAULT_LANGUAGE,
  defaultNS: "common",
  // React ya escapa los valores.
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
});
loading.set(DEFAULT_LANGUAGE, Promise.resolve());

/** Cambia el idioma de la interfaz (descargándolo si hace falta) y recuerda la elección. */
export async function setLanguage(language: Language): Promise<void> {
  storeLanguage(language);
  await loadLanguage(language);
  await i18n.changeLanguage(language);
}

async function applyDetectedLanguage(): Promise<void> {
  const language = import.meta.env.MODE === "test" ? DEFAULT_LANGUAGE : detectLanguage();
  if (language === DEFAULT_LANGUAGE) return;
  await loadLanguage(language);
  await i18n.changeLanguage(language);
}

/**
 * Se resuelve cuando el idioma detectado ya tiene sus textos. En español es
 * inmediato; en otro idioma espera un chunk, y el arranque lo aguarda para no
 * pintar primero en español y luego cambiar.
 */
export const i18nReady: Promise<void> = applyDetectedLanguage().catch(() => undefined);

i18n.on("languageChanged", (language) => {
  if (typeof document !== "undefined") document.documentElement.lang = language;
});
if (typeof document !== "undefined") document.documentElement.lang = i18n.language;
