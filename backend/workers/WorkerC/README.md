# WorkerC — референсный каркас воркера конвертации

## 1. Назначение и статус

`WorkerC` — референсный каркас воркера конвертации для протокола `WorkerExecution` / `WorkerControl`.

Текущая реализация покрывает:

- регистрацию воркера и heartbeat;
- аутентификацию control-вызовов;
- приём `AssignJob` и `CancelJob`;
- очередь заданий с ограничением ёмкости;
- отправку progress-статусов;
- завершение задания результатом или ошибкой;
- кооперативную отмену.

Конвертация Markdown в DOCX **не реализована**. `StubJobConverter` создаёт валидный DOCX с тестовым содержимым и нужен только для проверки протокола и lifecycle.

Каркас **не является production-ready**. Ограничения перечислены в разделе 12.

## 2. Архитектурная позиция

В C4 воркер участвует в двух связях:

```text
Main API Plane  ── gRPC [Job assign] ──▶  Worker Pool
Worker Pool     ── gRPC [Announce]   ──▶  Main API Plane
```

WorkerC реализует обе стороны:

1. **gRPC-сервер** `WorkerExecution`:
   - `AssignJob` — API выдаёт задание;
   - `CancelJob` — API отменяет задание.

2. **gRPC-клиент** `WorkerControl`:
   - `RegisterWorker`;
   - `Heartbeat`;
   - `ReportStatus`;
   - `CompleteJob`;
   - `FailJob`.

Это два независимых контракта с разными направлениями вызова. API не выполняет конвертацию, воркер не читает PostgreSQL и не управляет состоянием задания.

## 3. Границы ответственности

WorkerC отвечает за:

- выполнение одного задания в рамках выданной попытки доставки;
- сообщение о ходе выполнения;
- возврат результата или ошибки;
- корректную остановку по запросу API.

WorkerC не отвечает за:

- создание задания;
- проверку прав пользователя;
- хранение состояния задания;
- выдачу ссылок клиенту;
- проверку стилевого соответствия документа (это зона WorkerV).

## 4. Контрактные инварианты

1. `AssignJob` не выполняет конвертацию. Он валидирует payload, ставит задание в очередь и быстро возвращает `accepted = true`.
2. Терминальное состояние задания выставляется только через `CompleteJob` или `FailJob`.
3. Progress-статусы передаются только через `ReportStatus`.
4. Отмена относится к конкретной попытке доставки, а не только к `job_id`.
5. Воркер не обращается к базе данных и не принимает решений о видимости задания.
6. Содержимое документов, токены и секреты не пишутся в логи.
7. Повторная доставка не должна приводить к повторному выполнению уже завершённой попытки.

## 5. Lifecycle

```text
WorkerC start
   │
   ├─ RegisterWorker (enrollment token)
   │      └─ API → session token
   │
   ├─ Heartbeat (session token) ──────────────┐
   │                                          │ каждые N секунд
   │                                          │
   ├─ AssignJob ◀── API                       │
   │      ├─ валидация                        │
   │      ├─ enqueue                           │
   │      └─ accepted = true                   │
   │                                          │
   ├─ ReportStatus(PARSING) ─────────────────▶ API
   ├─ ReportStatus(BUILDING) ────────────────▶ API
   ├─ CompleteJob(result) ───────────────────▶ API
   │                                          │
   └─ CancelJob ◀── API                       │
          └─ отмена активной попытки          │
```

Статусы:

| Статус | Источник |
|---|---|
| `PARSING` | воркер, `ReportStatus` |
| `BUILDING` | воркер, `ReportStatus` |
| `COMPLETED` | воркер, `CompleteJob` без warnings |
| `COMPLETED_WITH_WARNINGS` | воркер, `CompleteJob` с warnings |
| `FAILED` | воркер, `FailJob` |
| `CANCELLED` | API |

`ReportStatus` не может завершить задание. Это исключает терминальный статус без результата или ошибки.

## 6. Аутентификация

Используются два независимых секрета.

### Enrollment token

Общий секрет развёртывания. Передаётся только в `RegisterWorker`:

```text
authorization: Bearer <enrollment-token>
```

Если токен не настроен или не совпал, регистрация отклоняется.

### Session token

Выдаётся API после успешной регистрации. Передаётся в metadata всех последующих control-вызовов:

```text
authorization: Bearer <session-token>
```

Session token хранится только в памяти процесса. После рестарта воркер регистрируется повторно.

### Dispatch token

Секрет, которым API аутентифицируется перед воркером. Проверяется в `DispatchTokenInterceptor` для `AssignJob` и `CancelJob`. При пустом или неверном токене вызов отклоняется с `UNAUTHENTICATED`.

Токены не логируются.

## 7. Обработка задания

`GrpcWorkerExecutionService.AssignJob`:

1. проверяет `job_id`, `delivery_key` и наличие primary-артефакта;
2. пытается поставить задание в bounded-очередь;
3. при переполнении возвращает `accepted = false`, `retry_after_seconds`;
4. при успехе возвращает `accepted = true`.

`JobExecutionLoop`:

1. игнорирует уже завершённые пары `(job_id, delivery_key)`;
2. регистрирует `CancellationToken` для попытки;
3. отправляет `PARSING`;
4. вызывает `IJobConverter`;
5. отправляет `BUILDING`;
6. отправляет `CompleteJob` с результатом;
7. при ошибке отправляет `FailJob`;
8. при отмене не отправляет `FAILED`, так как API уже перевёл задание в `CANCELLED`.

`IJobConverter` — единственная точка замены при переходе к реальной конвертации.

## 8. Идемпотентность и retry

Доставка заданий имеет семантику at-least-once.

В каркасе:

- `JobExecutionLoop` хранит завершённые `(job_id, delivery_key)` и игнорирует повторную доставку;
- `JobCancellationRegistry` не допускает параллельного выполнения одной и той же попытки;
- `CancelJob` принимается только для активной попытки с совпадающим `delivery_key`;
- `RegisterWorker` передаёт `instance_id`, поэтому после рестарта новый процесс не наследует активные слоты старого;
- `AssignJobRequest.deadline` ограничивает время выполнения: по его истечении локальный `CancellationToken` отменяет работу;
- `CompleteJob` на стороне API идемпотентен по `delivery_key` и hash/storage key.

Ограничение: состояние хранится в памяти процесса. После рестарта идемпотентность обеспечивается только детерминированным результатом или внешним state store. В текущем каркасе этого нет.

## 9. Очередь и backpressure

`JobQueue` — bounded `Channel<AssignJobRequest>`.

Свойства:

- ёмкость задаётся `Worker:Capacity`;
- при заполнении `AssignJob` возвращает отказ, а не принимает задание бесконечно;
- очередь ограничивает потребление памяти.

В текущем каркасе один consumer (`JobExecutionLoop`). Поэтому фактическая параллельность равна 1 независимо от `Capacity`. Если требуется несколько одновременных заданий, нужно добавить несколько consumer'ов и согласовать `Capacity` с реальной конкурентностью.

## 10. Хостинг и DI

`Program.cs`:

- Kestrel слушает HTTP/2 на `Worker:Port`;
- `AddGrpc` регистрирует gRPC-сервис и `DispatchTokenInterceptor`;
- `WorkerLifecycleService` и `JobExecutionLoop` зарегистрированы как hosted services;
- `WorkerIdentity`, `JobQueue`, `ApiControlClient`, `JobCancellationRegistry` — singleton'ы;
- `IJobConverter` — singleton-заглушка; реальный конвертер может потребовать scoped-зависимости на задание.

## 11. Структура проекта

```text
backend/workers/WorkerC/
  src/WorkerC.Host/
    Program.cs                         # composition root
    WorkerOptions.cs                   # конфигурация
    WorkerIdentity.cs                  # worker_id и session token
    JobKey.cs                          # (job_id, delivery_key)
    JobQueue.cs                        # bounded channel
    JobCancellationRegistry.cs         # отмена активных попыток
    WorkerLifecycleService.cs          # register + heartbeat
    JobExecutionLoop.cs                # обработка очереди
    ApiControlClient.cs                # клиент WorkerControl
    DispatchTokenInterceptor.cs        # проверка dispatch-токена
    Grpc/
      GrpcWorkerExecutionService.cs    # сервер WorkerExecution
    Conversion/
      IJobConverter.cs
      ConversionResult.cs
      StubJobConverter.cs              # заглушка, создаёт DOCX
    appsettings.json
    WorkerC.Host.csproj
  Dockerfile
  README.md
```

## 12. Конфигурация

`appsettings.json` содержит только несекретные значения и рассчитан на локальный запуск. Секреты и адреса окружения задаются через переменные окружения. Ключи `Worker__*` переопределяют поля секции `Worker`.

### Автоматические значения

| Параметр | Пустое значение означает |
|---|---|
| `WorkerId` | `<hostname>-<port>`. В контейнере hostname — имя контейнера/pod'а, поэтому несколько реплик получают разные ID |
| `Host` | `127.0.0.1` вне контейнера, `HOSTNAME` внутри контейнера |
| `ApiAddress` | `DOCSAPP_API_GRPC_ADDRESS`, затем `http://localhost:9000` |
| `WorkDirectory` | временный каталог `.../dirtydocs-worker-c/<worker-id>` |

Автоматический `Host` — разумное значение по умолчанию, но не гарантия сетевой достижимости. В Kubernetes, Docker Compose с общей сетью и на нескольких машинах задавайте `Worker__Host` явно: это должен быть DNS-адрес или IP, по которому API действительно может подключиться к воркеру.

### Обязательные значения

Без этих параметров WorkerC завершится на старте с понятной ошибкой:

```bash
export Worker__EnrollmentToken='...'
export Worker__DispatchToken='...'
```

Это fail-closed поведение: воркер не должен работать без аутентификации.

### Пример: локальный запуск

```bash
export Worker__EnrollmentToken='...'
export Worker__DispatchToken='...'
# ApiAddress по умолчанию: http://localhost:9000
dotnet run --project backend/workers/WorkerC/src/WorkerC.Host/WorkerC.Host.csproj
```

### Пример: контейнер в общей сети

```bash
export Worker__ApiAddress='http://api:9000'
export Worker__Host='worker-c-1'
export Worker__Port='9090'
export Worker__WorkerId='worker-c-1'
export Worker__EnrollmentToken='...'
export Worker__DispatchToken='...'
```

`Worker__ApiAddress` — адрес **gRPC-порта API**, а не REST/GraphQL. Обычно Quarkus gRPC слушает 9000, REST/GraphQL — 8080.

### Несколько экземпляров

- Оставьте `WorkerId` пустым, чтобы получить уникальный ID из hostname и порта.
- Либо задайте уникальный `Worker__WorkerId` каждой реплике.
- `Worker__Port` делайте уникальным только если несколько экземпляров работают на одном хосте.
- `Worker__Host` задавайте явно, если автоматический hostname не резолвится из API.

Одинаковый `WorkerId` у двух живых реплик недопустим: API заменит endpoint одной реплики другой.

## 13. Сборка и запуск

Требуется .NET 10 SDK:

```bash
dotnet --version
```

Сборка из корня репозитория:

```bash
dotnet build backend/workers/WorkerC/src/WorkerC.Host/WorkerC.Host.csproj
```

Release-сборка:

```bash
dotnet build backend/workers/WorkerC/src/WorkerC.Host/WorkerC.Host.csproj -c Release
```

Локальный запуск:

```bash
cd backend/workers/WorkerC/src/WorkerC.Host
dotnet run
```

### Docker

Сборка с контекстом `backend`, потому что проект использует общий `worker.proto` из `backend/api`:

```bash
docker build -f backend/workers/WorkerC/Dockerfile -t dirtydocs-worker-c backend
```

Запуск:

```bash
docker run --rm \
  -p 9090:9090 \
  -e Worker__ApiAddress='http://host.docker.internal:9000' \
  -e Worker__Host='host.docker.internal' \
  -e Worker__EnrollmentToken='...' \
  -e Worker__DispatchToken='...' \
  dirtydocs-worker-c
```

`host.docker.internal` доступен не на всех платформах. В Docker Compose используйте имя сервиса API, в Kubernetes — DNS-имя сервиса API.

`worker.proto` подключается из `backend/api/src/main/proto/worker.proto`. При сборке генерируются C#-типы и gRPC-стабы.

## 14. Ограничения текущей реализации

Не реализовано:

- Markdown → DOCX;
- вложения, изображения, таблицы, LaTeX, Mermaid, PlantUML;
- S3: чтение входа и загрузка результата (сейчас `storage_key` — локальный путь);
- TLS/mTLS;
- сохранение состояния между рестартами;
- метрики и трейсинг;
- несколько конкурентных consumer'ов;
- worker drain/unregister;
- проверка `storage_key` на принадлежность job-префиксу на стороне API;
- интеграционный тест `API ↔ WorkerC`;
- Dockerfile добавлен, но не проверялся локально: Docker в текущем окружении недоступен.

Отдельно: полная сборка API (`gradlew build`) пока блокируется существующей проблемой GraphQL-схемы, поэтому сквозной запуск API и WorkerC не проверен.

## 15. Критерии готовности к следующему этапу

Каркас можно считать готовым к замене конвертера, когда:

1. `dotnet build` проходит без предупреждений и ошибок.
2. WorkerC регистрируется в запущенном API и получает session token.
3. `AssignJob` принимается и переводит задание в `PARSING`.
4. `CompleteJob` создаёт `job_result` в API.
5. Повторная доставка не создаёт второй результат.
6. `CancelJob` с корректным `delivery_key` останавливает активную попытку.
7. `CancelJob` с неверным `delivery_key` не затрагивает другую попытку.

## 16. Дальнейшие шаги

1. Заменить `StubJobConverter` на Markdig + OpenXML.
2. Добавить `IArtifactStore`: локальная реализация, затем S3.
3. Реализовать диагностики и warnings.
4. Сделать состояние задания устойчивым или детерминированным.
5. Добавить интеграционный тест `API ↔ WorkerC`.
6. Добавить mTLS и проверку job-scoped префикса результата.
