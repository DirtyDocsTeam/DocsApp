import assert from "node:assert/strict";
import test from "node:test";
import { graphql, numericId, SessionExpired } from "../src/features/api/graphql.ts";
import { canCancelJob, jobStatusLabels } from "../src/features/demo/demo-jobs.ts";

test("only positive integer IDs can be embedded as GraphQL Long literals", () => {
  assert.equal(numericId(5), "5");
  assert.equal(numericId("9007199254740993"), "9007199254740993");
  for (const id of [1.1, null, "01", "5) { id }", -1, 0, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => numericId(id));
  }
});

test("GraphQL uses the same-origin session and returns only data", async (t) => {
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/graphql");
    assert.equal(options.credentials, "same-origin");
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");
    assert.deepEqual(JSON.parse(options.body), { query: "query { me { id } }", variables: {} });
    return Response.json({ data: { me: null } });
  });
  assert.deepEqual(await graphql("query { me { id } }"), { me: null });
});

test("partial GraphQL responses and expired sessions cannot populate the workspace", async (t) => {
  const request = t.mock.method(globalThis, "fetch", async () =>
    Response.json({ data: { me: { id: 1 } }, errors: [{ message: "private details" }] }));
  await assert.rejects(graphql("query"), { message: "GraphQL operation failed" });
  request.mock.mockImplementation(async () => new Response(null, { status: 401 }));
  await assert.rejects(graphql("query"), SessionExpired);
});

test("server processing and pending uploads are active, terminal jobs are not", () => {
  const terminal = ["COMPLETED", "COMPLETED_WITH_WARNINGS", "CANCELLED", "FAILED", "VALIDATION_FAILED"];
  assert.ok(jobStatusLabels.PROCESSING);
  assert.ok(jobStatusLabels.WAITING_FOR_MEDIA);
  for (const status of Object.keys(jobStatusLabels)) {
    assert.equal(canCancelJob(status), !terminal.includes(status), status);
  }
});
