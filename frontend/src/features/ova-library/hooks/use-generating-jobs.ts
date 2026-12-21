import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";

import { useCurrentUser } from "@/core/auth/auth-store";
import { ovaJobsApi } from "@/core/services/ova-jobs-api.service";

import type { JobPollData, OvaJobInfo } from "../lib/job-types";
import { isOwnOva } from "../lib/ova-card-format";
import type { OvaListItem } from "../lib/types";
import { ovaKeys } from "./use-ova-library";

const POLL_MS = 4000;
// Solo un job en cola o en curso puede avanzar. Cualquier otro estado (terminal,
// o "none" cuando el usuario no tiene job para ese OVA) no necesita más sondeo.
const ACTIVE = new Set(["queued", "running"]);
const JOBS_KEY = "ovaJobs";

type JobsByOva = Record<string, JobPollData>;

const isActive = (job: JobPollData | undefined) => ACTIVE.has(job?.status ?? "");

function computeProgress(job: JobPollData | null): { done: number; total: number } | null {
  if (!job?.resources?.length) return null;
  const total = job.resources.length;
  const done = job.resources.filter((r) => r.status === "done").length;
  return { done, total };
}

/**
 * Sondea el progreso de los OVAs propios en "generando" con UNA petición por
 * ciclo para todos ellos (antes, una por OVA cada 4 s).
 */
export function useGeneratingJobs(ovas: OvaListItem[]) {
  const qc = useQueryClient();
  const userId = useCurrentUser()?.id;
  // La consulta solo ve los jobs propios: los OVAs ajenos (alcance "todos" del
  // admin) siempre responderían "none", así que no se sondean.
  const ids = ovas
    .filter((o) => o.status === "generando" && isOwnOva(o, userId))
    .map((o) => o.id)
    .sort((a, b) => a.localeCompare(b));
  const queryKey = [JOBS_KEY, ...ids];

  const { data } = useQuery({
    queryKey,
    enabled: ids.length > 0,
    queryFn: async (): Promise<JobsByOva> => {
      const previous = qc.getQueryData<JobsByOva>(queryKey);
      const { jobs } = await ovaJobsApi.getJobsByOvaIds(ids);
      const byOva: JobsByOva = {};
      for (const job of jobs as JobPollData[]) if (job.ova_id) byOva[job.ova_id] = job;
      // Un job que deja de avanzar saca al OVA de "generando" en el backend: se
      // refresca la lista (una vez por OVA) para que la tarjeta deje de verse ocupada.
      const finished = ids.some((id) => !isActive(byOva[id]) && (!previous || isActive(previous[id])));
      if (finished) void qc.invalidateQueries({ queryKey: ovaKeys.all });
      return byOva;
    },
    staleTime: 0,
    refetchInterval: (query) =>
      Object.values(query.state.data ?? {}).some(isActive) ? POLL_MS : false,
  });

  const jobs: Record<string, OvaJobInfo> = {};
  for (const ovaId of ids) {
    const job = data?.[ovaId];
    // "none": el OVA no tiene job del usuario; no hay progreso que mostrar.
    if (!job || job.status === "none") continue;
    jobs[ovaId] = {
      jobId: job.job_id ?? null,
      status: job.status ?? null,
      progress: computeProgress(job),
      isInterrupted: job.status === "interrupted",
    };
  }

  const resume = useCallback(
    async (ovaId: string) => {
      const jobId = data?.[ovaId]?.job_id;
      if (!jobId) return;
      await ovaJobsApi.resumeJob(jobId, []);
      await qc.invalidateQueries({ queryKey: [JOBS_KEY] });
      await qc.invalidateQueries({ queryKey: ovaKeys.all });
    },
    [qc, data],
  );

  return { jobs, resume, hasActiveJobs: ids.length > 0 };
}
