# devops/charts — Helm conventions

The charts in this directory deploy DocsApp environments to OKD. They follow the
same conventions as the `openshift` repository: one chart per namespace,
`.helm-runner.yaml` next to every `Chart.yaml`, shared helpers in
`charts/_shared`, and secrets never committed.

## Layout

```text
devops/
├── Makefile                         make help — entry point
├── scripts/
│   ├── helm-runner.sh               pick one chart, show diff, apply on confirm
│   └── sync-helpers.sh              vendor okd-common into every chart
├── charts/
│   ├── README.md                    this file
│   ├── _shared/                     library chart okd-common (common.image/route/service/pvc/...)
│   ├── _skeleton/                   scaffold copied by `helm-runner.sh new`
│   └── projects/
│       ├── docsapp-preprod/         preprod env + Tekton push webhook pipeline
│       └── docsapp-prod/            prod env + Tekton release.published pipeline
├── secrets/                         gitignored; real values per release
└── docker-compose.yaml              local dev stand
```

## The rule: knobs in values, everything else verbatim

A template contains Go actions only for values people actually change; labels,
ports, env, probes, volumes and Tekton definitions are the manifests as the
cluster should run them. Object names are literal (`docsapp-api`,
`docsapp-db`, ...), not `{{ .Release.Name }}-...`, because Services, Routes,
the Tekton update task and the chart values refer to them by name.

`.helm-runner.yaml` is the only chart-specific metadata the runner reads:

```yaml
release: docsapp-preprod       # Helm release name (default: directory name)
namespace: docsapp-preprod     # target namespace (default: directory name)
summary: "…"                   # one-line description in the picker/banner
notes:                         # prerequisites/traps printed before the diff
  - "…"
```

Charts under `_`-prefixed directories (`_shared`, `_skeleton`) are not
installable and are skipped by the runner.

## Shared helpers

`charts/_shared` is the `okd-common` Helm library chart. Every installable chart
declares it as a `file://../../_shared` dependency and vendors it with
`helm dependency build`, which writes `charts/okd-common-0.1.0.tgz` and
`Chart.lock`. Never edit the `.tgz` by hand:

```bash
./scripts/sync-helpers.sh          # rebuild every vendored dependency
./scripts/sync-helpers.sh --check  # fail when a vendored .tgz is stale
```

The helpers used by the DocsApp charts: `common.image`, `common.route`,
`common.namespace`, `common.service`, `common.pvc`, `common.secret`,
`common.labels`, `common.annotations`, `common.scc`.

## Secrets

No chart contains credentials. Each chart with credentials ships:

- `values-secrets.example.yaml` — the shape, every value `REPLACE_ME`;
- `templates/secrets.yaml` — renders the Secrets only when
  `secrets.enabled: true`.

Real values live in `devops/secrets/<release>.yaml` (gitignored). `helm-runner.sh`
attaches it with `-f` automatically when it exists; otherwise it renders no
Secrets at all, which fails as a pod that cannot resolve a Secret instead of a
manifest that pretends to be complete.

## Drafts of the environments

Both environment charts deploy:

- `docsapp-api` — Quarkus Main API Plane, HTTP `8080` + gRPC `9000`;
- `docsapp-s3-gateway` — Go S3 Gateway, HTTP `8080`;
- `docsapp-worker-c` — WorkerC conversion worker, gRPC `9090`;
- `docsapp-frontend` — Next.js web UI, Service HTTP `80` → container `3000`;
- `docsapp-db` — per-environment PostgreSQL 15 with a PVC;
- Routes for the UI, `/graphql`, `/auth`, and the storage host;
- optional `pipelines.enabled` — Tekton `EventListener`/`Trigger`/`Pipeline`/
  `TriggerTemplate`/`TriggerBinding` and the webhook Route.

SeaweedFS (`seaweedfs` namespace) and Keycloak (`keycloak` namespace) are
cluster-wide and managed in the `openshift` repository; these charts only point
at them (`s3.*`, `oidc.*`) and contain no workloads for them.

Preprod is triggered by GitHub `push` to `main`; prod is triggered by GitHub
`release` with `action == "published"` and `release.draft == false` — draft
updates from the release flow do not deploy prod.

## Day to day

```bash
cd devops
make list
make plan CHART=docsapp-preprod
make render CHART=docsapp-preprod
make apply CHART=docsapp-preprod
make check
```

The runner needs `helm` (>= 3.17 for `--take-ownership`), `oc`, `jq`, `yq`
(v4), and optionally `gum` (pickable UI) and the `helm-diff` plugin.

## Adding a chart

```bash
./scripts/helm-runner.sh new --domain projects --name my-app --description "…"
```

`new` copies `charts/_skeleton`, substitutes the name, rewrites the `file://`
dependency path to `../../_shared`, vendors the helpers, and prints next steps.
It installs nothing. Prefer copying an existing environment chart when the new
chart is another DocsApp environment.
