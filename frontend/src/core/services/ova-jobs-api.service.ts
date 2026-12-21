import { apiJson } from "@/core/lib/http";

/**
 * Cliente HTTP de jobs de generación de OVA. Vive en core porque lo consumen
 * ova-workspace (creación/edición) y ova-library (progreso de generación).
 */
export class OvaJobsApiService {
  getJobStatus(jobId: string): Promise<unknown> {
    return apiJson(`/api/jobs/${jobId}`);
  }

  getJobByOvaId(ovaId: string): Promise<unknown> {
    return apiJson(`/api/jobs?ova_id=${ovaId}`);
  }

  /** El último job de cada OVA en una sola petición (máx. 50 OVAs). */
  getJobsByOvaIds(ovaIds: readonly string[]): Promise<{ jobs: unknown[] }> {
    const qs = new URLSearchParams(ovaIds.map((id) => ["ova_ids", id]));
    return apiJson(`/api/jobs/por-ovas?${qs.toString()}`);
  }

  getResourceContent(jobId: string, resourceId: string): Promise<unknown> {
    return apiJson(`/api/jobs/${jobId}/resources/${resourceId}/content`);
  }

  resumeJob(jobId: string, resourceIds?: string[]): Promise<unknown> {
    const body = resourceIds && resourceIds.length > 0 ? { resource_ids: resourceIds } : {};
    return apiJson(`/api/jobs/${jobId}/resume`, { method: "POST", body: JSON.stringify(body) });
  }

  cancelJob(jobId: string): Promise<{ job_id: string; status: string }> {
    return apiJson<{ job_id: string; status: string }>(`/api/jobs/${jobId}/cancel`, {
      method: "POST",
    });
  }
}

export const ovaJobsApi = new OvaJobsApiService();
