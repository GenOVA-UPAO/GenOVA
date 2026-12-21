/**
 * Color de cada fase 5E. Usa los tokens `--phase-*` de styles.css.
 * El color nunca va solo: acompáñalo siempre del nombre de la fase.
 */
export const PHASE_COLOR_VAR: Record<string, string> = {
  engage: "var(--phase-engage)",
  explore: "var(--phase-explore)",
  explain: "var(--phase-explain)",
  elaborate: "var(--phase-elaborate)",
  evaluate: "var(--phase-evaluate)",
};

/** Color de la fase, o el de texto atenuado si el tipo no es una fase 5E conocida. */
export function phaseColor(phaseType: string): string {
  return PHASE_COLOR_VAR[phaseType] ?? "var(--muted-foreground)";
}
