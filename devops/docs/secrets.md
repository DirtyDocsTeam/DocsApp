# Секреты окружений

В git не хранится ни одно значение секрета. В чартах лежит только **форма**:

| Файл | Что это |
|---|---|
| `charts/<domain>/<chart>/values-secrets.example.yaml` | форма секретов, везде `REPLACE_ME` |
| `charts/<domain>/<chart>/templates/secrets.yaml` | рендерит Secret только при `secrets.enabled: true` |

Реальные значения — в `devops/secrets/<release>.yaml` (gitignored).
`scripts/helm-runner.sh` подхватывает файл автоматически (`--secrets <file>`
переопределяет, `--no-secrets` игнорирует):

```bash
cd devops
cp charts/components/api/values-secrets.example.yaml secrets/docsapp-api-preprod.yaml
$EDITOR secrets/docsapp-api-preprod.yaml
./scripts/helm-runner.sh --chart api --release preprod
```

Без файла `secrets.enabled: false`, Secret не рендерится вообще — под не
сможет стартовать из-за `secretKeyRef`, и это честнее, чем применить
заглушку `REPLACE_ME` и владеть ею в Helm.

## Кто владеет каким Secret

| Chart | Release (preprod/prod) | Secret | Ключи |
|---|---|---|---|
| `postgresql` | `docsapp-db-preprod` / `docsapp-db-prod` | `docsapp-db-credentials` | `POSTGRESQL_USER`, `POSTGRESQL_PASSWORD` |
| `api` | `docsapp-api-preprod` / `docsapp-api-prod` | `docsapp-app-secrets` | `DOCSAPP_WORKERS_ENROLLMENT_TOKEN`, `DOCSAPP_WORKERS_DISPATCH_TOKEN` |
| `docsapp-pipelines` | `docsapp-pipelines-preprod` / `docsapp-pipelines-prod` | `github-secret` | `secretToken` |

`worker-c` читает `docsapp-app-secrets` из релиза `api` и свой Secret не
рендерит. Поэтому порядок выкатки в окружении: `postgresql` → `api` →
`worker-c` / `s3-gateway` / `frontend` → `docsapp-pipelines`.

Файлы секретов для каждого окружения:

```text
devops/secrets/docsapp-db-preprod.yaml
devops/secrets/docsapp-db-prod.yaml
devops/secrets/docsapp-api-preprod.yaml
devops/secrets/docsapp-api-prod.yaml
devops/secrets/docsapp-pipelines-preprod.yaml
devops/secrets/docsapp-pipelines-prod.yaml
```

## Что не входит в эти секреты

- **Keycloak** — cluster-wide, управляется в репозитории `openshift`
  (`charts/cluster-system/keycloak`, namespace `keycloak`). Клиент
  `docsapp-api` (public PKCE) и его redirect URI добавляются туда же; в чарте
  `api` только `oidc.authServerUrl` и `oidc.clientId`.
- **SeaweedFS** — cluster-wide, управляется в `openshift`
  (`charts/cluster-storage/seaweedfs`, namespace `seaweedfs`). Чарт
  `s3-gateway` ссылается только на `s3.master` и `s3.endpoint`.
- **TLS-сертификаты Routes** — создаёт `cert-manager-openshift-routes` из
  аннотаций `common.route`, руками их не создают.
