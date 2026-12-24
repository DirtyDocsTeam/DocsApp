# REST API

Что умеет REST-поверхность: ресурсы, операции, параметры, тела запросов и ответы. Кому: внешние клиенты и интеграции.

_Собрано из кода автоматически: `make api-docs` (в CI — шаг workflow `docs → wiki`). Править страницу вручную нет смысла — источник правды это код и [`api-docs.toml`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/api-docs.toml)._

Всего 8 операций: **Main API Plane** — 5 операций, **S3 Gateway Plane** — 3 операции.

## Main API Plane

Основное API приложения: приём и оркестрация задач, стили и темы, задания конвертации.

_Откуда данные: код в `backend/api` — 62 файла._

### Все операции

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/auth/login` | — |
| `POST` | `/auth/logout` | — |
| `POST` | `/auth/refresh` | — |
| `GET` | `/auth/register` | — |
| `GET` | `/hello` | — |

### `AuthResource` — `/auth`

Browser-only façade for the provider-managed OIDC registration and session lifecycle.

#### `GET /auth/login`

- **Отдаёт:** `MediaType.APPLICATION_JSON`
- **Возвращает:** `Response`
- **Ответы:** `200` — Response
- **Обработчик:** [`login`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/auth/AuthResource.kt#L27)

#### `POST /auth/logout`

- **Отдаёт:** `MediaType.APPLICATION_JSON`
- **Возвращает:** `Uni<Response>`
- **Ответы:** `200` — Uni<Response>
- **Обработчик:** [`logout`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/auth/AuthResource.kt#L37)

#### `POST /auth/refresh`

- **Отдаёт:** `MediaType.APPLICATION_JSON`
- **Возвращает:** `Response`
- **Ответы:** `200` — Response
- **Обработчик:** [`refresh`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/auth/AuthResource.kt#L32)

#### `GET /auth/register`

- **Отдаёт:** `MediaType.APPLICATION_JSON`
- **Возвращает:** `Response`
- **Ответы:** `200` — Response
- **Обработчик:** [`register`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/auth/AuthResource.kt#L22)

### `ExampleResource` — `/hello`

#### `GET /hello`

- **Отдаёт:** `MediaType.TEXT_PLAIN`
- **Ответы:** `200` — тип не объявлен в коде
- **Обработчик:** [`hello`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/ExampleResource.kt#L13)

## S3 Gateway Plane

Единая точка доступа клиентов к объектному хранилищу: внешние пути для статики и медиа, проверка токена.

_Откуда данные: декларативный контракт — `backend/s3-gateway/api-contracts.yaml`._

### Все операции

| Метод | Путь | Что делает |
|---|---|---|
| `GET` | `/static/{path}` | Отдает статику для web клиента. |
| `GET` | `/object/{resource_id}` | Загрузка обьектов из S3 по внешнему id ресурса + токену. |
| `PUT` | `/object/{resource_id}` | Загрузка обьектов в S3 по внешнему id ресурса + токену. |

### Эндпоинты

- **Хост:** `storage.dirtydocs.rellomine.top`

#### `GET /static/{path}`

Отдает статику для web клиента.

- **Отдаёт:** `html/js/css`

| Параметр | Где | Тип | Обязательный | По умолчанию | Описание |
|---|---|---|---|---|---|
| `path` | path | `string` | да | — | — |

#### `GET /object/{resource_id}`

Загрузка обьектов из S3 по внешнему id ресурса + токену.

- **Отдаёт:** `S3`

| Параметр | Где | Тип | Обязательный | По умолчанию | Описание |
|---|---|---|---|---|---|
| `S3-Token` | header | `string` | да | — | — |
| `resource_id` | path | `string` | да | — | — |

#### `PUT /object/{resource_id}`

Загрузка обьектов в S3 по внешнему id ресурса + токену.

- **Принимает:** `S3`

| Параметр | Где | Тип | Обязательный | По умолчанию | Описание |
|---|---|---|---|---|---|
| `S3-Token` | header | `string` | да | — | — |
| `resource_id` | path | `string` | да | — | — |
