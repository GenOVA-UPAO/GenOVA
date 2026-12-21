// Las cinco fases del modelo 5E con los mismos iconos que usa la app al crear y
// editar un OVA (PHASE_ICON_BY_KEY en core/lib/resource-icons.ts). Las claves son
// las de los textos `auth:brand.phases.*`.

import { CheckSquareIcon, HammerIcon, type Icon, LightbulbIcon, MagnifyingGlassIcon, TargetIcon } from "@phosphor-icons/react";

export interface BrandPhase {
  key: "hook" | "exploration" | "explanation" | "elaboration" | "evaluation";
  Icon: Icon;
}

export const BRAND_PHASES: readonly BrandPhase[] = [
  { key: "hook", Icon: TargetIcon },
  { key: "exploration", Icon: MagnifyingGlassIcon },
  { key: "explanation", Icon: LightbulbIcon },
  { key: "elaboration", Icon: HammerIcon },
  { key: "evaluation", Icon: CheckSquareIcon },
];
