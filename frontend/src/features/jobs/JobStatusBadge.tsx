import { canCancelJob, jobStatusLabels } from "../demo/demo-jobs";
import type { JobStatus } from "../demo/demo-jobs";

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const tone = canCancelJob(status) ? "pending" :
    status === "COMPLETED" ? "success" :
    status === "COMPLETED_WITH_WARNINGS" ? "warning" :
    status === "FAILED" || status === "VALIDATION_FAILED" ? "error" : "neutral";

  return <span className="job-status" data-tone={tone}>{jobStatusLabels[status]}</span>;
}
