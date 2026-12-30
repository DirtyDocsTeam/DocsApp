# devops/charts — Helm conventions

The charts deploy DocsApp components and Tekton pipelines to OKD. They follow
the `openshift` repository conventions: one chart per component, one shared
helper library, `.helm-runner.yaml` metadata, and secrets never committed.

## Layout

```text
devops/
├── Makefile                         make help — entry point
├── scripts/
│   ├── helm-runner.sh               pick one release, show diff, apply on confirm
│   └── sync-helpers.sh              vendor okd-common into every chart
├── charts/
│   ├── README.md                    this file
│   ├── _shared/                     library chart okd-common
│   ├── _skeleton/                   scaffold copied by `helm-runner.sh new`
│   ├── components/
│   │   ├── postgresql/              docsapp-db + PVC + docsapp-db-credentials
│   │   ├── api/                     docsapp-api (HTTP/gRPC), Routes, docsapp-app-secrets
│   │   ├── worker-c/                docsapp-worker-c
│   │   ├── s3-gateway/              docsapp-s3-gateway + storage Route
│   │   └── frontend/                docsapp-frontend + UI Route
│   └── pipelines/
│       └── docsapp-pipelines/       per-component Tekton build-test-deploy pipelines + EventListener/webhook + github-secret
├── secrets/                         gitignored; real values per release
└── docker-compose.yaml              local dev stand
```

SeaweedFS (`seaweedfs` namespace) and Keycloak (`keycloak` namespace) are
cluster-wide and managed in the `openshift` repository. Their charts are not
here; component values only point at their endpoints (`s3.*`, `oidc.*`).

## Releases: preprod / prod

Each chart is deployed once per environment by choosing a **release** from its
`.helm-runner.yaml`. The choice selects the Helm release name, namespace and
values file `<chart>/releases/<choice>.yaml`:

```yaml
# charts/components/api/.helm-runner.yaml
summary: "DocsApp Main API Plane"
notes:
  - "Apply postgresql first in the same environment"
releases:
  preprod:
    release: docsapp-api-preprod
    namespace: docsapp-preprod
  prod:
    release: docsapp-api-prod
    namespace: docsapp-prod
```

```text
charts/components/api/releases/preprod.yaml   # image namespace, routes, replicas, ...
charts/components/api/releases/prod.yaml
```

`helm-runner.sh` reads the map, expands each choice into its inventory, passes
`-f <chart>/releases/<choice>.yaml` to helm diff/apply/template, and takes the
secret file from `secrets/<release>.yaml`.

```bash
cd devops
./scripts/helm-runner.sh                              # pick a release from all choices
./scripts/helm-runner.sh --chart api --release preprod --dry-run
./scripts/helm-runner.sh --chart docsapp-api-prod --dry-run
./scripts/helm-runner.sh --list
```

`--chart api` without `--release` asks which release in an interactive terminal
(or fails listing `preprod, prod` when non-interactive). `--chart
docsapp-api-prod` selects the release directly. A chart without a `releases`
map (the scaffold / old single-release charts) keeps the old `release: name` /
`namespace: name` shape.

The runner creates the target namespace on apply (`--create-namespace`); the
component charts render no Namespace object because several releases share
`docsapp-preprod` / `docsapp-prod`.

## The rule: knobs in values, everything else verbatim

A template contains Go actions only for values people actually change; labels,
ports, env, probes, volumes and Tekton definitions are the manifests as the
cluster should run them. Object names are literal (`docsapp-api`,
`docsapp-db`, ...), not `{{ .Release.Name }}-...`, because Services, Routes,
the Tekton update task and the other component charts refer to them by name.

`.helm-runner.yaml` fields:

| Field | Meaning |
|---|---|
| `summary` | one line in the picker/banner |
| `notes` | prerequisites/traps printed before the diff |
| `releases.<choice>.release` | Helm release name for that environment |
| `releases.<choice>.namespace` | target namespace for that environment |
| `release` / `namespace` | legacy single-release shape when no `releases` map |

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

## Secrets

No chart contains credentials. Charts that own Secrets ship:

- `values-secrets.example.yaml` — the shape, every value `REPLACE_ME`;
- `templates/secrets.yaml` — renders the Secrets only when
  `secrets.enabled: true`.

| Chart | Secret it owns | Release secret file |
|---|---|---|
| `postgresql` | `docsapp-db-credentials` | `secrets/docsapp-db-preprod.yaml` / `docsapp-db-prod.yaml` |
| `api` | `docsapp-app-secrets` | `secrets/docsapp-api-preprod.yaml` / `docsapp-api-prod.yaml` |
| `docsapp-pipelines` | `github-secret` | `secrets/docsapp-pipelines-preprod.yaml` / `docsapp-pipelines-prod.yaml` |

`worker-c` reads `docsapp-app-secrets` from the `api` release and renders no
Secret of its own. Real values live in `devops/secrets/` (gitignored);
`helm-runner.sh` attaches the matching file with `-f` automatically. See
[`../docs/secrets.md`](../docs/secrets.md).

## Suggested apply order per environment

1. `postgresql` — creates `docsapp-db`, PVC and `docsapp-db-credentials`;
2. `api` — creates `docsapp-api`, Routes and `docsapp-app-secrets`;
3. `worker-c`, `s3-gateway`, `frontend` — share the namespace and DNS names;
4. `docsapp-pipelines` — per-component Tekton pipelines, EventListener and webhook Route.

`docsapp-pipelines` renders one independent Tekton `Pipeline` per buildable
component:

- `docsapp-api-build-test-deploy`
- `docsapp-s3-gateway-build-test-deploy`
- `docsapp-worker-c-build-test-deploy`
- `docsapp-frontend-build-test-deploy`

Each pipeline is `git-clone → test (component stack) → build (buildah from the
component Dockerfile) → helm-release`. The last step runs
`helm upgrade --install --reuse-values` for the corresponding component chart
with `--set images.<component>.tag=<revision>` and the environment values file
`releases/<environment>.yaml`; no secrets values file is passed, existing
release values (including Secret data) are reused. The TriggerTemplate creates
one `PipelineRun` per component for every matching GitHub event. `postgresql` is
a stock-image chart and has no build pipeline.

Preprod and prod pipelines both trigger on GitHub `release` with
`action == "published" && release.draft == false` (same release flow; draft
edits and other release actions are ignored).
Sub-issue #44 (`build-and-put-static-s3`) is not part of these container
pipelines yet: the frontend currently runs as a Next.js server, not as a static
export uploaded to S3.

## Day to day

```bash
cd devops
make list
make plan CHART=api RELEASE=preprod
make render CHART=api RELEASE=preprod
make apply CHART=api RELEASE=preprod
make check
```

The runner needs `helm` (>= 3.17 for `--take-ownership`), `oc`, `jq`, `yq`
(v4), and optionally `gum` (pickable UI) and the `helm-diff` plugin.

## Adding a chart

```bash
./scripts/helm-runner.sh new --domain components --name my-app --description "…"
```

`new` copies `charts/_skeleton`, substitutes the name, rewrites the `file://`
dependency path to `../../_shared`, vendors the helpers, and prints next steps.
It installs nothing. Prefer copying an existing component chart when the new
chart is another DocsApp component.
