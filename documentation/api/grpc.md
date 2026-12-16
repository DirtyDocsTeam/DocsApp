# gRPC API

Сервисы, RPC-методы и сообщения из `.proto`-файлов. Кому: воркеры и внутренние сервисы.

_Собрано из кода автоматически: `make api-docs` (в CI — шаг workflow `docs → wiki`). Править страницу вручную нет смысла — источник правды это код и [`api-docs.toml`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/api-docs.toml)._

## Main API Plane

Основное API приложения: приём и оркестрация задач, стили и темы, задания конвертации.

_Откуда данные: `.proto` в `backend/api` — 2 файла._

### Файл `backend/api/src/main/proto/media.proto`

- **Пакет:** `media`
- **Синтаксис:** `proto3`

#### Сервис `MediaService`

| Метод | Тип вызова | Запрос | Ответ | Описание |
|---|---|---|---|---|
| `ExpectMedia` | один запрос → один ответ | `ExpectMediaRequest` | `ExpectMediaResponse` | TODO: Implement when Main API <-> S3 Gateway mTLS connectivity is deployed. |
| `ConfirmMediaReceipt` | один запрос → один ответ | `ConfirmMediaReceiptRequest` | `ConfirmMediaReceiptResponse` | — |
| `EvictMedia` | один запрос → один ответ | `EvictMediaRequest` | `EvictMediaResponse` | — |
| `GetMediaPath` | один запрос → один ответ | `GetMediaPathRequest` | `GetMediaPathResponse` | — |

#### Сообщения

| Сообщение | Полей | Описание |
|---|---|---|
| `ExpectMediaRequest` | 6 | — |
| `ExpectMediaResponse` | 1 | — |
| `ConfirmMediaReceiptRequest` | 7 | — |
| `ConfirmMediaReceiptResponse` | 1 | — |
| `EvictMediaRequest` | 2 | — |
| `EvictMediaResponse` | 1 | — |
| `GetMediaPathRequest` | 1 | — |
| `GetMediaPathResponse` | 1 | — |

##### `ExpectMediaRequest`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `expectation_id` | `string` | — | — |
| 2 | `user_id` | `int64` | — | — |
| 3 | `job_id` | `int64` | — | — |
| 4 | `file_hash` | `string` | — | — |
| 5 | `expires_at` | `string` | — | — |
| 6 | `idempotency_key` | `string` | — | — |

##### `ExpectMediaResponse`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `accepted` | `bool` | — | — |

##### `ConfirmMediaReceiptRequest`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `expectation_id` | `string` | — | — |
| 2 | `user_id` | `int64` | — | — |
| 3 | `file_hash` | `string` | — | — |
| 4 | `mime_type` | `string` | — | — |
| 5 | `storage_path` | `string` | — | — |
| 6 | `public_path` | `string` | — | — |
| 7 | `receipt_key` | `string` | — | — |

##### `ConfirmMediaReceiptResponse`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `accepted` | `bool` | — | — |

##### `EvictMediaRequest`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `media_id` | `int64` | — | — |
| 2 | `storage_path` | `string` | — | — |

##### `EvictMediaResponse`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `deleted` | `bool` | — | — |

##### `GetMediaPathRequest`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `external_id` | `string` | — | — |

##### `GetMediaPathResponse`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `storage_path` | `string` | — | — |

### Файл `backend/api/src/main/proto/worker.proto`

- **Пакет:** `worker`
- **Синтаксис:** `proto3`

#### Сервис `WorkerService`

| Метод | Тип вызова | Запрос | Ответ | Описание |
|---|---|---|---|---|
| `AssignJob` | один запрос → один ответ | `AssignJobRequest` | `AssignJobResponse` | — |
| `AnnounceJobStatus` | один запрос → один ответ | `AnnounceJobStatusRequest` | `AnnounceJobStatusResponse` | — |

#### Сообщения

| Сообщение | Полей | Описание |
|---|---|---|
| `AssignJobRequest` | 2 | — |
| `AssignJobResponse` | 1 | — |
| `AnnounceJobStatusRequest` | 3 | — |
| `AnnounceJobStatusResponse` | 1 | — |

##### `AssignJobRequest`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `job_id` | `int64` | — | — |
| 2 | `delivery_key` | `string` | — | — |

##### `AssignJobResponse`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `accepted` | `bool` | — | — |

##### `AnnounceJobStatusRequest`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `job_id` | `int64` | — | — |
| 2 | `status` | `string` | — | — |
| 3 | `delivery_key` | `string` | — | — |

##### `AnnounceJobStatusResponse`

| # | Поле | Тип | Модификатор | Описание |
|---|---|---|---|---|
| 1 | `accepted` | `bool` | — | — |
