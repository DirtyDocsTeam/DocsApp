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

Чарты препрода и прода лежат в [`charts/projects/`](charts/projects/), запуск —
через [`scripts/helm-runner.sh`](scripts/helm-runner.sh), скопированный из
`openshift` и адаптированный под этот каталог. Конвенции — в
[`charts/README.md`](charts/README.md).

| Chart | Namespace | Назначение |
|---|---|---|
| `docsapp-preprod` | `docsapp-preprod` | API, S3 Gateway, Frontend, WorkerC, PostgreSQL, Tekton push-пайплайн |
| `docsapp-prod` | `docsapp-prod` | тот же стек + Tekton release-пайплайн по `release.published` |

SeaweedFS и Keycloak в эти чарты не входят: они cluster-wide и управляются в
репозитории `openshift` (`seaweedfs` и `keycloak` namespace). Чарты только
ссылаются на них через значения `s3.*` и `oidc.*`.

Секреты в git не хранятся. Форма — `values-secrets.example.yaml` в каждом
чарте; реальные значения кладутся в `devops/secrets/<release>.yaml` (gitignored)
и `helm-runner.sh` подхватывает их автоматически.

```sh
cd devops
make list
make plan CHART=docsapp-preprod
make render CHART=docsapp-preprod
make apply CHART=docsapp-preprod
make check
```

Пайплайны в чартах: `docsapp-preprod` слушает GitHub `push` в `main`,
`docsapp-prod` — GitHub `release` с `action == "published" &&
release.draft == false`. Webhook-хосты задаются в `pipelines.webhook.host`;
GitHub-секрет (`github-secret.secretToken`) — в `values-secrets.example.yaml`.
