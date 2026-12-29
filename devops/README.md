# Devops: локальный стенд и окружения OKD

## Локальный тестовый стенд

Из корня репозитория запусти:

```sh
docker compose -f devops/docker-compose.yaml up --build --wait
```

Compose собирает API с JDK 21, генерирует jOOQ-классы во временной базе
на этапе сборки и запускает API, PostgreSQL, SeaweedFS и Keycloak. API применяет
Liquibase к базе стенда при старте. Данные сервисов хранятся в именованных
томах. SeaweedFS доступен в сети Compose по адресу `http://seaweedfs:8333`
через S3 API. Загрузка файлов через DocsApp требует реализации S3 Gateway.

Готовность API проверяется по <http://localhost:8080/q/health/ready>.
Для проверки OIDC открой <http://localhost:8080/auth/register> и создай
тестового пользователя. Для повторного входа открой
<http://localhost:8080/auth/login>. Keycloak импортирует realm `docsapp`
с клиентом `docsapp-api` при первом запуске. Для редиректов используй
`localhost`, как в зарегистрированных URL клиента.

Фронтенд и S3 Gateway вынесены в отдельные профили `frontend` и `s3-gateway`.
Их можно включать флагом `--profile`, когда появятся исходники фронтенда
и серверная реализация шлюза.

Чтобы остановить стенд с сохранением данных:

```sh
docker compose -f devops/docker-compose.yaml down
```

## Окружения OKD (Helm)

Компоненты и пайплайны — отдельные чарты в `charts/components/*` и
`charts/pipelines/docsapp-pipelines`. Запуск — через
[`scripts/helm-runner.sh`](scripts/helm-runner.sh), скопированный из
`openshift` и адаптированный под этот каталог. Конвенции — в
[`charts/README.md`](charts/README.md).

| Chart | Назначение |
|---|---|
| `postgresql` | PostgreSQL (`docsapp-db`, PVC, `docsapp-db-credentials`) |
| `api` | Main API Plane, HTTP/gRPC, Routes `/graphql` и `/auth`, `docsapp-app-secrets` |
| `worker-c` | WorkerC conversion worker |
| `s3-gateway` | S3 Gateway Plane + storage Route |
| `frontend` | Next.js frontend + UI Route |
| `docsapp-pipelines` | отдельные Tekton-пайплайны `build-test-deploy` на каждый компонент (`api`, `s3-gateway`, `worker-c`, `frontend`), EventListener, GitHub webhook Route, `github-secret` |

Каждый чарт объявляет выбор релиза в `.helm-runner.yaml` (`releases.preprod` /
`releases.prod`), а значения окружения лежат в
`charts/<domain>/<chart>/releases/preprod.yaml` и `releases/prod.yaml`.
`helm-runner.sh --chart <chart> --release preprod` берёт release name,
namespace и values-файл из этого выбора.

SeaweedFS и Keycloak в чарты не входят: они cluster-wide и управляются в
репозитории `openshift` (`seaweedfs` и `keycloak` namespace). Чарты только
ссылаются на них через значения `s3.*` и `oidc.*`.

Секреты в git не хранятся. Форма — `values-secrets.example.yaml` в чарте;
реальные значения кладутся в `devops/secrets/<release>.yaml` (gitignored), и
`helm-runner.sh` подхватывает их автоматически. Подробнее —
[`docs/secrets.md`](docs/secrets.md).

```sh
cd devops
make list
make plan CHART=api RELEASE=preprod
make render CHART=api RELEASE=preprod
make apply CHART=api RELEASE=preprod
make check
```

Пайплайны: `docsapp-pipelines` рендерит по одному пайплайну на компонент
(`docsapp-api-build-test-deploy`, `docsapp-s3-gateway-build-test-deploy`,
`docsapp-worker-c-build-test-deploy`, `docsapp-frontend-build-test-deploy`) со
стадиями `git-clone → test → buildah (Dockerfile) → helm-release` (Helm upgrade
соответствующего чарта с `--set images.<component>.tag=<revision>`, без файла
секретов; `--reuse-values` сохраняет существующие значения релиза/Secret). С выбором `preprod` чарт слушает GitHub `push` в `main`, с выбором
`prod` — GitHub `release` с `action == "published" && release.draft == false`.
Webhook-хосты задаются в `releases/<env>.yaml` (`webhook.host`);
GitHub-секрет (`github-secret.secretToken`) — в секретах
`docsapp-pipelines-<env>`.
