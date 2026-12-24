import type { Metadata } from "next";
import { Suspense } from "react";
import { JobDetails } from "@/features/jobs/JobDetails";

export const metadata: Metadata = { title: "Задание" };

async function SelectedJob({ params }: Pick<PageProps<"/jobs/[id]">, "params">) {
  const { id } = await params;
  return <JobDetails id={id} />;
}

export default function JobPage({ params }: PageProps<"/jobs/[id]">) {
  return (
    <Suspense fallback={<p role="status">Открываем задание…</p>}>
      <SelectedJob params={params} />
    </Suspense>
  );
}
