# Секреты окружений

В git не хранится ни одно значение секрета. В чартах лежит только **форма**:

| Файл | Что это |
|---|---|
| `charts/projects/<release>/values-secrets.example.yaml` | форма секретов, везде `REPLACE_ME` |
| `charts/projects/<release>/templates/secrets.yaml` | рендерит Secret только при `secrets.enabled: true` |

Реальные значения — в `devops/secrets/<release>.yaml` (gitignored).
`scripts/helm-runner.sh` подхватывает файл автоматически (`--secrets <file>`
переопределяет, `--no-secrets` игнорирует):

```bash
cd devops
cp charts/projects/docsapp-preprod/values-secrets.example.yaml secrets/docsapp-preprod.yaml
$EDITOR secrets/docsapp-preprod.yaml
./scripts/helm-runner.sh --chart docsapp-preprod
```

Без файла `secrets.enabled: false`, Secret не рендерится вообще — под не
сможет стартовать из-за `secretKeyRef`, и это честнее, чем применить
заглушку `REPLACE_ME` и владеть ею в Helm.

## Что нужно заполнить

Одинаковый набор ключей у `docsapp-preprod` и `docsapp-prod`
(значения разные для окружений):

| Secret | Ключи | Откуда / куда |
|---|---|---|
| `docsapp-db-credentials` | `POSTGRESQL_USER`, `POSTGRESQL_PASSWORD` | Пользователь PostgreSQL для `docsapp-db`; API читает те же ключи как `DB_USER`/`DB_PASSWORD` |
| `docsapp-app-secrets` | `DOCSAPP_WORKERS_ENROLLMENT_TOKEN`, `DOCSAPP_WORKERS_DISPATCH_TOKEN` | Общие токены API ↔ WorkerC (API: `DOCSAPP_WORKERS_*`, WorkerC: `Worker__EnrollmentToken`/`Worker__DispatchToken`) |
| `github-secret` | `secretToken` | Секрет GitHub-webhook, который проверяет Tekton `github` interceptor |

## Что не входит в эти секреты

- **Keycloak** — cluster-wide, управляется в репозитории `openshift`
  (`charts/cluster-system/keycloak`, namespace `keycloak`). Клиент
  `docsapp-api` (public PKCE) и его redirect URI добавляются туда же; в чарте
  только `oidc.authServerUrl` и `oidc.clientId`.
- **SeaweedFS** — cluster-wide, управляется в `openshift`
  (`charts/cluster-storage/seaweedfs`, namespace `seaweedfs`). Чарт ссылается
  только на `s3.master` и `s3.endpoint`.
- **TLS-сертификаты Routes** — создаёт `cert-manager-openshift-routes` из
  аннотаций `common.route`, руками их не создают.
