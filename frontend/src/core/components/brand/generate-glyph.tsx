import { SparkleIcon } from "@phosphor-icons/react";

/** Icono de «generar» (la chispa de la marca), decorativo. */
export function GenerateGlyph({ size = 20 }: Readonly<{ size?: number }>) {
  return <SparkleIcon size={size} weight="fill" aria-hidden="true" />;
}
