# Локальный тестовый стенд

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
