import type { WorkspaceDraft } from "../workspace/workspace-draft";
import { graphql, list, numericId, record, string } from "./graphql";
import { jobFields, readJob } from "./workspace";

async function sha256(blob: Blob) {
  const hash = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function requestConversion(draft: WorkspaceDraft, themeId: string, key: string) {
  const primary = await sha256(new Blob([draft.source]));
  const attachments = new Set<string>();
  for (const { file } of draft.attachments) attachments.add(await sha256(file));
  attachments.delete(primary);
  const data = await graphql(`mutation Convert($primary: String!, $attachments: [String!]!, $format: String!, $key: String!) {
    createJob(input: {
      primaryMediaHash: $primary, attachmentMediaHashes: $attachments, inputType: "md", outputType: $format,
      type: CONVERSION, themeId: ${numericId(themeId)}, parameters: { todo: 0 }, idempotencyKey: $key
    }) { job { ${jobFields} } missingMediaHashes }
  }`, { primary, attachments: [...attachments], format: draft.format.toLowerCase(), key });
  const result = record(data.createJob);
  const job = readJob(result.job);
  const missing = list(result.missingMediaHashes).map(string);
  return { ...job, sourceName: draft.sourceName, server: { results: job.server?.results ?? 0, missing: missing.length } };
}

export async function deleteJob(id: string) {
  const data = await graphql("mutation Delete($id: String!) { deleteJob(externalId: $id) }", { id });
  if (data.deleteJob !== true) throw new Error("Job unavailable");
}
