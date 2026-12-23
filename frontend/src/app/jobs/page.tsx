import type { Metadata } from "next";
import { JobHistory } from "@/features/jobs/JobHistory";

export const metadata: Metadata = { title: "Задания" };

export default function JobsPage() {
  return <JobHistory />;
}
