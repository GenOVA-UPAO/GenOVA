import { apiJson } from "@/core/lib/http";

import type { MetadataInput } from "../lib/metadata-schema";
import type { OvaListItem } from "../lib/types";

export interface OvaListParams {
  page: number;
  search?: string;
  status?: string;
  /** Solo el administrador: «all» trae los OVAs de todos los usuarios. */
  scope?: "mine" | "all";
}

export interface OvaListPage {
  ovas?: OvaListItem[];
  total_pages?: number;
  total_items?: number;
  /** Solo en la papelera: días tras los que se vacía sola (null = nunca). */
  retention_days?: number | null;
}

/** Respuesta de las acciones por lote: los procesados y los omitidos (sin permiso o en otro estado). */
export type BatchResult<K extends string> = Record<K, string[]> & { skipped: string[] };

// 12 llena filas completas de 1, 2, 3 o 4 tarjetas.
const PAGE_SIZE = "12";
const json = (body: unknown) => JSON.stringify(body);

export const ovaLibraryApi = {
  list: ({ page, search = "", status = "", scope = "mine" }: OvaListParams): Promise<OvaListPage> => {
    const qs = new URLSearchParams({ page: String(page), limit: PAGE_SIZE });
    if (search.trim()) qs.set("search", search.trim());
    if (status.trim()) qs.set("status", status.trim());
    if (scope === "all") qs.set("scope", "all");
    return apiJson(`/api/ovas?${qs.toString()}`);
  },
  trash: (page: number): Promise<OvaListPage> => {
    const qs = new URLSearchParams({ page: String(page), limit: PAGE_SIZE });
    return apiJson(`/api/ovas/papelera?${qs.toString()}`);
  },
  trashCount: (): Promise<{ count: number }> => apiJson("/api/ovas/papelera/count"),
  /** Ids de todos los OVAs de la papelera (recorre las páginas de 100 en 100). */
  async trashIds(): Promise<string[]> {
    const ids: string[] = [];
    for (let page = 1; ; page++) {
      const qs = new URLSearchParams({ page: String(page), limit: "100" });
      const data = await apiJson<OvaListPage>(`/api/ovas/papelera?${qs.toString()}`);
      ids.push(...(data.ovas ?? []).map((o) => o.id));
      if (page >= (data.total_pages ?? 1)) return ids;
    }
  },
  moveToTrash: (id: string) => apiJson(`/api/ovas/${id}`, { method: "DELETE" }),
  restore: (id: string) => apiJson(`/api/ovas/${id}/restaurar`, { method: "PATCH" }),
  deleteForever: (id: string) => apiJson(`/api/ovas/${id}/permanente`, { method: "DELETE" }),
  batchMoveToTrash: (ids: string[]) =>
    apiJson<BatchResult<"moved">>("/api/ovas/lote/papelera", {
      method: "POST",
      body: json({ ova_ids: ids }),
    }),
  batchRestore: (ids: string[]) =>
    apiJson<BatchResult<"restored">>("/api/ovas/lote/restaurar", {
      method: "POST",
      body: json({ ova_ids: ids }),
    }),
  batchDeleteForever: (ids: string[]) =>
    apiJson<BatchResult<"deleted">>("/api/ovas/lote/permanente", {
      method: "DELETE",
      body: json({ ova_ids: ids }),
    }),
  duplicate: (id: string) =>
    apiJson<{ message?: string; edit_url: string }>(`/api/ovas/${id}/duplicar`, {
      method: "POST",
    }),
  updateMetadata: (id: string, payload: MetadataInput) =>
    apiJson(`/api/ovas/${id}/metadata`, { method: "PATCH", body: json(payload) }),
};
