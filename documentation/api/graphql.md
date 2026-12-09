# GraphQL API

Запросы, мутации и типы, на которые они ссылаются. Кому: веб-клиент и клиенты с гибкими выборками.

_Собрано из кода автоматически: `make api-docs` (в CI — шаг workflow `docs → wiki`). Править страницу вручную нет смысла — источник правды это код и [`api-docs.toml`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/api-docs.toml)._

## Main API Plane

Основное API приложения: приём и оркестрация задач, стили и темы, задания конвертации.

_Откуда данные: код в `backend/api` — 62 файла._

### Запросы

_Читают данные и ничего не меняют._

| Поле | Аргументы | Возвращает | Описание |
|---|---|---|---|
| `getTheme` | id: Long | `Theme?` | Get theme by id |
| `getThemeCollection` | id: Long | `ThemeCollection?` | Get theme collection by id |
| `getThemeCollections` | ids: List<Long> | `List<ThemeCollection>` | Get theme collections by ids |
| `getThemes` | ids: List<Long> | `List<Theme>` | Get themes by ids |
| `jobMedia` | id: Long | `Media?` | Get an input media artifact by id |
| `listPersonalThemeCollections` | limit: Int = 10, offset: Int = 0 | `List<ThemeCollection>` | List personal theme collections |
| `listPersonalThemes` | limit: Int = 10, offset: Int = 0 | `List<Theme>` | List personal themes |
| `listThemeCollections` | limit: Int = 10, offset: Int = 0 | `List<ThemeCollection>` | List theme collections |
| `listThemes` | limit: Int = 10, offset: Int = 0 | `List<Theme>` | List themes |
| `me` | — | `User?` | Get current user |
| `myJobs` | limit: Int = 10, offset: Int = 0 | `List<JobRequest>` | List current user jobs |
| `resultMedia` | id: Long | `Media?` | Get an output media artifact by id |
| `searchPersonalThemeCollections` | query: String, limit: Int = 10, offset: Int = 0 | `List<ThemeCollection>` | Search personal theme collections |
| `searchPersonalThemes` | query: String, limit: Int = 10, offset: Int = 0 | `List<Theme>` | Search personal themes |
| `searchThemeCollections` | query: String, limit: Int = 10, offset: Int = 0 | `List<ThemeCollection>` | Search theme collections |
| `searchThemes` | query: String, limit: Int = 10, offset: Int = 0 | `List<Theme>` | Search themes |
| `userResults` | limit: Int = 10, offset: Int = 0 | `List<JobResult>` | List current user results |

#### `getTheme(id: Long): Theme?`

Get theme by id

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |

**Пример запроса:**

```graphql
query GetTheme($id: Long) {
  getTheme(id: $id) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "id": 42
}
```

_Объявлено: [`ThemeQuery.kt:61`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeQuery.kt#L61)_

#### `getThemeCollection(id: Long): ThemeCollection?`

Get theme collection by id

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |

**Пример запроса:**

```graphql
query GetThemeCollection($id: Long) {
  getThemeCollection(id: $id) {
    id
    name
    isPublic
    parameters {
      todo
    }
    themes {
      id
      name
      isPublic
      parameters {
        page {
          border {
            left
            leftMeasure
            right
            rightMeasure
            top
            topMeasure
            bottom
            bottomMeasure
          }
          pageSize {
            width
            widthMeasure
            height
            heightMeasure
          }
          pageOrientation
        }
      }
      styles {
        id
        type
        exampleText
        styleDescription {
          raw
        }
      }
      createdAt
      updatedAt
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "id": 42
}
```

_Объявлено: [`ThemeCollectionQuery.kt:62`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionQuery.kt#L62)_

#### `getThemeCollections(ids: List<Long>): List<ThemeCollection>`

Get theme collections by ids

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `ids` | `List<Long>` | — | — |

**Пример запроса:**

```graphql
query GetThemeCollections($ids: List<Long>) {
  getThemeCollections(ids: $ids) {
    id
    name
    isPublic
    parameters {
      todo
    }
    themes {
      id
      name
      isPublic
      parameters {
        page {
          border {
            left
            leftMeasure
            right
            rightMeasure
            top
            topMeasure
            bottom
            bottomMeasure
          }
          pageSize {
            width
            widthMeasure
            height
            heightMeasure
          }
          pageOrientation
        }
      }
      styles {
        id
        type
        exampleText
        styleDescription {
          raw
        }
      }
      createdAt
      updatedAt
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "ids": 42
}
```

_Объявлено: [`ThemeCollectionQuery.kt:70`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionQuery.kt#L70)_

#### `getThemes(ids: List<Long>): List<Theme>`

Get themes by ids

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `ids` | `List<Long>` | — | — |

**Пример запроса:**

```graphql
query GetThemes($ids: List<Long>) {
  getThemes(ids: $ids) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "ids": 42
}
```

_Объявлено: [`ThemeQuery.kt:69`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeQuery.kt#L69)_

#### `jobMedia(id: Long): Media?`

Get an input media artifact by id

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |

**Пример запроса:**

```graphql
query JobMedia($id: Long) {
  jobMedia(id: $id) {
    isPrivate
    mimeType
    path
  }
}
```

```json
{
  "id": 42
}
```

_Объявлено: [`MediaQuery.kt:21`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/media/MediaQuery.kt#L21)_

#### `listPersonalThemeCollections(limit: Int = 10, offset: Int = 0): List<ThemeCollection>`

List personal theme collections

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query ListPersonalThemeCollections($limit: Int, $offset: Int) {
  listPersonalThemeCollections(limit: $limit, offset: $offset) {
    id
    name
    isPublic
    parameters {
      todo
    }
    themes {
      id
      name
      isPublic
      parameters {
        page {
          border {
            left
            leftMeasure
            right
            rightMeasure
            top
            topMeasure
            bottom
            bottomMeasure
          }
          pageSize {
            width
            widthMeasure
            height
            heightMeasure
          }
          pageOrientation
        }
      }
      styles {
        id
        type
        exampleText
        styleDescription {
          raw
        }
      }
      createdAt
      updatedAt
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`ThemeCollectionQuery.kt:24`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionQuery.kt#L24)_

#### `listPersonalThemes(limit: Int = 10, offset: Int = 0): List<Theme>`

List personal themes

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query ListPersonalThemes($limit: Int, $offset: Int) {
  listPersonalThemes(limit: $limit, offset: $offset) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`ThemeQuery.kt:23`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeQuery.kt#L23)_

#### `listThemeCollections(limit: Int = 10, offset: Int = 0): List<ThemeCollection>`

List theme collections

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query ListThemeCollections($limit: Int, $offset: Int) {
  listThemeCollections(limit: $limit, offset: $offset) {
    id
    name
    isPublic
    parameters {
      todo
    }
    themes {
      id
      name
      isPublic
      parameters {
        page {
          border {
            left
            leftMeasure
            right
            rightMeasure
            top
            topMeasure
            bottom
            bottomMeasure
          }
          pageSize {
            width
            widthMeasure
            height
            heightMeasure
          }
          pageOrientation
        }
      }
      styles {
        id
        type
        exampleText
        styleDescription {
          raw
        }
      }
      createdAt
      updatedAt
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`ThemeCollectionQuery.kt:44`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionQuery.kt#L44)_

#### `listThemes(limit: Int = 10, offset: Int = 0): List<Theme>`

List themes

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query ListThemes($limit: Int, $offset: Int) {
  listThemes(limit: $limit, offset: $offset) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`ThemeQuery.kt:43`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeQuery.kt#L43)_

#### `me(): User?`

Get current user

**Пример запроса:**

```graphql
query Me {
  me {
    id
    email
    roles
    roleData
    createdAt
    updatedAt
    tokens
    lastTokenChangeAt
    apiTokens {
      id
      createdAt
      expiresAt
      access {
        userData {
          read
          edit
          delete
        }
        apiTokens {
          read
          edit
          delete
        }
        jobs {
          read
          edit
          delete
        }
        themes {
          read
          edit
          delete
        }
      }
    }
  }
}
```

_Объявлено: [`UserQuery.kt:21`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/users/UserQuery.kt#L21)_

#### `myJobs(limit: Int = 10, offset: Int = 0): List<JobRequest>`

List current user jobs

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query MyJobs($limit: Int, $offset: Int) {
  myJobs(limit: $limit, offset: $offset) {
    id
    parent {
      id
      parent {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      children {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      processingMedia {
        isPrivate
        mimeType
        path
      }
      media {
        isPrivate
        mimeType
        path
      }
      inputType
      outputType
      type
      status
      theme {
        id
        name
        isPublic
        parameters {
          page {
            border {
              left
              leftMeasure
              right
              rightMeasure
              top
              topMeasure
              bottom
              bottomMeasure
            }
            pageSize {
              width
              widthMeasure
              height
              heightMeasure
            }
            pageOrientation
          }
        }
        styles {
          id
          type
          exampleText
          styleDescription {
            raw
          }
        }
        createdAt
        updatedAt
      }
      results {
        id
        request {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        media {
          isPrivate
          mimeType
          path
        }
        completedAt
      }
      parameters {
        todo
      }
      createdAt
      updatedAt
    }
    children {
      id
      parent {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      children {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      processingMedia {
        isPrivate
        mimeType
        path
      }
      media {
        isPrivate
        mimeType
        path
      }
      inputType
      outputType
      type
      status
      theme {
        id
        name
        isPublic
        parameters {
          page {
            border {
              left
              leftMeasure
              right
              rightMeasure
              top
              topMeasure
              bottom
              bottomMeasure
            }
            pageSize {
              width
              widthMeasure
              height
              heightMeasure
            }
            pageOrientation
          }
        }
        styles {
          id
          type
          exampleText
          styleDescription {
            raw
          }
        }
        createdAt
        updatedAt
      }
      results {
        id
        request {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        media {
          isPrivate
          mimeType
          path
        }
        completedAt
      }
      parameters {
        todo
      }
      createdAt
      updatedAt
    }
    processingMedia {
      isPrivate
      mimeType
      path
    }
    media {
      isPrivate
      mimeType
      path
    }
    inputType
    outputType
    type
    status
    theme {
      id
      name
      isPublic
      parameters {
        page {
          border {
            left
            leftMeasure
            right
            rightMeasure
            top
            topMeasure
            bottom
            bottomMeasure
          }
          pageSize {
            width
            widthMeasure
            height
            heightMeasure
          }
          pageOrientation
        }
      }
      styles {
        id
        type
        exampleText
        styleDescription {
          raw
        }
      }
      createdAt
      updatedAt
    }
    results {
      id
      request {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      media {
        isPrivate
        mimeType
        path
      }
      completedAt
    }
    parameters {
      todo
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`JobQuery.kt:26`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/jobs/JobQuery.kt#L26)_

#### `resultMedia(id: Long): Media?`

Get an output media artifact by id

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |

**Пример запроса:**

```graphql
query ResultMedia($id: Long) {
  resultMedia(id: $id) {
    isPrivate
    mimeType
    path
  }
}
```

```json
{
  "id": 42
}
```

_Объявлено: [`MediaQuery.kt:29`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/media/MediaQuery.kt#L29)_

#### `searchPersonalThemeCollections(query: String, limit: Int = 10, offset: Int = 0): List<ThemeCollection>`

Search personal theme collections

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `query` | `String` | — | — |
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query SearchPersonalThemeCollections($query: String, $limit: Int, $offset: Int) {
  searchPersonalThemeCollections(query: $query, limit: $limit, offset: $offset) {
    id
    name
    isPublic
    parameters {
      todo
    }
    themes {
      id
      name
      isPublic
      parameters {
        page {
          border {
            left
            leftMeasure
            right
            rightMeasure
            top
            topMeasure
            bottom
            bottomMeasure
          }
          pageSize {
            width
            widthMeasure
            height
            heightMeasure
          }
          pageOrientation
        }
      }
      styles {
        id
        type
        exampleText
        styleDescription {
          raw
        }
      }
      createdAt
      updatedAt
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "query": "example",
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`ThemeCollectionQuery.kt:33`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionQuery.kt#L33)_

#### `searchPersonalThemes(query: String, limit: Int = 10, offset: Int = 0): List<Theme>`

Search personal themes

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `query` | `String` | — | — |
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query SearchPersonalThemes($query: String, $limit: Int, $offset: Int) {
  searchPersonalThemes(query: $query, limit: $limit, offset: $offset) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "query": "example",
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`ThemeQuery.kt:32`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeQuery.kt#L32)_

#### `searchThemeCollections(query: String, limit: Int = 10, offset: Int = 0): List<ThemeCollection>`

Search theme collections

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `query` | `String` | — | — |
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query SearchThemeCollections($query: String, $limit: Int, $offset: Int) {
  searchThemeCollections(query: $query, limit: $limit, offset: $offset) {
    id
    name
    isPublic
    parameters {
      todo
    }
    themes {
      id
      name
      isPublic
      parameters {
        page {
          border {
            left
            leftMeasure
            right
            rightMeasure
            top
            topMeasure
            bottom
            bottomMeasure
          }
          pageSize {
            width
            widthMeasure
            height
            heightMeasure
          }
          pageOrientation
        }
      }
      styles {
        id
        type
        exampleText
        styleDescription {
          raw
        }
      }
      createdAt
      updatedAt
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "query": "example",
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`ThemeCollectionQuery.kt:52`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionQuery.kt#L52)_

#### `searchThemes(query: String, limit: Int = 10, offset: Int = 0): List<Theme>`

Search themes

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `query` | `String` | — | — |
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query SearchThemes($query: String, $limit: Int, $offset: Int) {
  searchThemes(query: $query, limit: $limit, offset: $offset) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "query": "example",
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`ThemeQuery.kt:51`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeQuery.kt#L51)_

#### `userResults(limit: Int = 10, offset: Int = 0): List<JobResult>`

List current user results

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `limit` | `Int` | `10` | — |
| `offset` | `Int` | `0` | — |

**Пример запроса:**

```graphql
query UserResults($limit: Int, $offset: Int) {
  userResults(limit: $limit, offset: $offset) {
    id
    request {
      id
      parent {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      children {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      processingMedia {
        isPrivate
        mimeType
        path
      }
      media {
        isPrivate
        mimeType
        path
      }
      inputType
      outputType
      type
      status
      theme {
        id
        name
        isPublic
        parameters {
          page {
            border {
              left
              leftMeasure
              right
              rightMeasure
              top
              topMeasure
              bottom
              bottomMeasure
            }
            pageSize {
              width
              widthMeasure
              height
              heightMeasure
            }
            pageOrientation
          }
        }
        styles {
          id
          type
          exampleText
          styleDescription {
            raw
          }
        }
        createdAt
        updatedAt
      }
      results {
        id
        request {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        media {
          isPrivate
          mimeType
          path
        }
        completedAt
      }
      parameters {
        todo
      }
      createdAt
      updatedAt
    }
    media {
      isPrivate
      mimeType
      path
    }
    completedAt
  }
}
```

```json
{
  "limit": 42,
  "offset": 42
}
```

_Объявлено: [`JobQuery.kt:34`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/jobs/JobQuery.kt#L34)_

### Мутации

_Меняют состояние._

| Поле | Аргументы | Возвращает | Описание |
|---|---|---|---|
| `addThemeToCollection` | collectionId: Long, themeId: Long | `Boolean` | Add a theme when the collection and theme owner both have administrative collection access |
| `createJob` | input: CreateJobInput | `CreateJobResult` | Create a job and report media hashes that the gateway must upload |
| `createStyle` | themeId: Long, type: StyleType, exampleText: String, dataJson: String | `Style` | Create a style in an editable theme |
| `createTheme` | name: String, isPublic: Boolean, parameters: ThemeParameters | `Theme` | Create a theme owned by the current user |
| `createThemeInCollection` | collectionId: Long, name: String, isPublic: Boolean, parameters: ThemeParameters | `Theme` | Create a theme owned by the current user and link it to an administrable collection |
| `deleteJob` | externalId: String | `Boolean` | Logically delete a current user's job and cancel it when it is not terminal |
| `deleteStyle` | id: Long | `Boolean` | Delete a style from an editable theme |
| `deleteTheme` | id: Long | `Boolean` | Logically delete an owned theme |
| `leaveThemeCollection` | collectionId: Long, themeId: Long | `Boolean` | Detach the current owner's theme from a collection without deleting the theme |
| `removeThemeFromCollection` | collectionId: Long, themeId: Long | `Boolean` | Detach a theme as the collection owner or the theme's direct owner |
| `updateStyle` | id: Long, type: StyleType, exampleText: String, dataJson: String | `Style` | Replace a style in an editable theme |
| `updateTheme` | id: Long, expectedUpdatedAt: OffsetDateTime, name: String, isPublic: Boolean, parameters: ThemeParameters | `Theme` | Update an owned theme when its version matches |

#### `addThemeToCollection(collectionId: Long, themeId: Long): Boolean`

Add a theme when the collection and theme owner both have administrative collection access

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `collectionId` | `Long` | — | — |
| `themeId` | `Long` | — | — |

**Пример запроса:**

```graphql
mutation AddThemeToCollection($collectionId: Long, $themeId: Long) {
  addThemeToCollection(collectionId: $collectionId, themeId: $themeId) {
    __typename
  }
}
```

```json
{
  "collectionId": 42,
  "themeId": 42
}
```

_Объявлено: [`ThemeCollectionMutation.kt:38`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionMutation.kt#L38)_

#### `createJob(input: CreateJobInput): CreateJobResult`

Create a job and report media hashes that the gateway must upload

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `input` | `CreateJobInput` | — | — |

**Пример запроса:**

```graphql
mutation CreateJob($input: CreateJobInput) {
  createJob(input: $input) {
    job {
      id
      parent {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      children {
        id
        parent {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        children {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        processingMedia {
          isPrivate
          mimeType
          path
        }
        media {
          isPrivate
          mimeType
          path
        }
        inputType
        outputType
        type
        status
        theme {
          id
          name
          isPublic
          parameters {
            page {
              pageOrientation
            }
          }
          styles {
            id
            type
            exampleText
            styleDescription {
              raw
            }
          }
          createdAt
          updatedAt
        }
        results {
          id
          request {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          media {
            isPrivate
            mimeType
            path
          }
          completedAt
        }
        parameters {
          todo
        }
        createdAt
        updatedAt
      }
      processingMedia {
        isPrivate
        mimeType
        path
      }
      media {
        isPrivate
        mimeType
        path
      }
      inputType
      outputType
      type
      status
      theme {
        id
        name
        isPublic
        parameters {
          page {
            border {
              left
              leftMeasure
              right
              rightMeasure
              top
              topMeasure
              bottom
              bottomMeasure
            }
            pageSize {
              width
              widthMeasure
              height
              heightMeasure
            }
            pageOrientation
          }
        }
        styles {
          id
          type
          exampleText
          styleDescription {
            raw
          }
        }
        createdAt
        updatedAt
      }
      results {
        id
        request {
          id
          parent {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          children {
            id
            parent {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            children {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            processingMedia {
              isPrivate
              mimeType
              path
            }
            media {
              isPrivate
              mimeType
              path
            }
            inputType
            outputType
            type
            status
            theme {
              id
              name
              isPublic
              createdAt
              updatedAt
            }
            results {
              id
              completedAt
            }
            parameters {
              todo
            }
            createdAt
            updatedAt
          }
          processingMedia {
            isPrivate
            mimeType
            path
          }
          media {
            isPrivate
            mimeType
            path
          }
          inputType
          outputType
          type
          status
          theme {
            id
            name
            isPublic
            styles {
              id
              type
              exampleText
            }
            createdAt
            updatedAt
          }
          results {
            id
            request {
              id
              inputType
              outputType
              type
              status
              createdAt
              updatedAt
            }
            media {
              isPrivate
              mimeType
              path
            }
            completedAt
          }
          parameters {
            todo
          }
          createdAt
          updatedAt
        }
        media {
          isPrivate
          mimeType
          path
        }
        completedAt
      }
      parameters {
        todo
      }
      createdAt
      updatedAt
    }
    missingMediaHashes
  }
}
```

```json
{
  "input": "example"
}
```

_Объявлено: [`JobMutation.kt:44`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/jobs/JobMutation.kt#L44)_

#### `createStyle(themeId: Long, type: StyleType, exampleText: String, dataJson: String): Style`

Create a style in an editable theme

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `themeId` | `Long` | — | — |
| `type` | `StyleType` | — | — |
| `exampleText` | `String` | — | — |
| `dataJson` | `String` | — | — |

**Пример запроса:**

```graphql
mutation CreateStyle($themeId: Long, $type: StyleType, $exampleText: String, $dataJson: String) {
  createStyle(themeId: $themeId, type: $type, exampleText: $exampleText, dataJson: $dataJson) {
    id
    type
    exampleText
    styleDescription {
      raw
    }
  }
}
```

```json
{
  "themeId": 42,
  "type": "example",
  "exampleText": "example",
  "dataJson": "example"
}
```

_Объявлено: [`StyleMutation.kt:32`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/styles/StyleMutation.kt#L32)_

#### `createTheme(name: String, isPublic: Boolean, parameters: ThemeParameters): Theme`

Create a theme owned by the current user

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `name` | `String` | — | — |
| `isPublic` | `Boolean` | — | — |
| `parameters` | `ThemeParameters` | — | — |

**Пример запроса:**

```graphql
mutation CreateTheme($name: String, $isPublic: Boolean, $parameters: ThemeParameters) {
  createTheme(name: $name, isPublic: $isPublic, parameters: $parameters) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "name": "example",
  "isPublic": true,
  "parameters": "example"
}
```

_Объявлено: [`ThemeMutation.kt:34`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeMutation.kt#L34)_

#### `createThemeInCollection(collectionId: Long, name: String, isPublic: Boolean, parameters: ThemeParameters): Theme`

Create a theme owned by the current user and link it to an administrable collection

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `collectionId` | `Long` | — | — |
| `name` | `String` | — | — |
| `isPublic` | `Boolean` | — | — |
| `parameters` | `ThemeParameters` | — | — |

**Пример запроса:**

```graphql
mutation CreateThemeInCollection($collectionId: Long, $name: String, $isPublic: Boolean, $parameters: ThemeParameters) {
  createThemeInCollection(collectionId: $collectionId, name: $name, isPublic: $isPublic, parameters: $parameters) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "collectionId": 42,
  "name": "example",
  "isPublic": true,
  "parameters": "example"
}
```

_Объявлено: [`ThemeCollectionMutation.kt:78`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionMutation.kt#L78)_

#### `deleteJob(externalId: String): Boolean`

Logically delete a current user's job and cancel it when it is not terminal

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `externalId` | `String` | — | — |

**Пример запроса:**

```graphql
mutation DeleteJob($externalId: String) {
  deleteJob(externalId: $externalId) {
    __typename
  }
}
```

```json
{
  "externalId": "example"
}
```

_Объявлено: [`JobMutation.kt:130`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/jobs/JobMutation.kt#L130)_

#### `deleteStyle(id: Long): Boolean`

Delete a style from an editable theme

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |

**Пример запроса:**

```graphql
mutation DeleteStyle($id: Long) {
  deleteStyle(id: $id) {
    __typename
  }
}
```

```json
{
  "id": 42
}
```

_Объявлено: [`StyleMutation.kt:75`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/styles/StyleMutation.kt#L75)_

#### `deleteTheme(id: Long): Boolean`

Logically delete an owned theme

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |

**Пример запроса:**

```graphql
mutation DeleteTheme($id: Long) {
  deleteTheme(id: $id) {
    __typename
  }
}
```

```json
{
  "id": 42
}
```

_Объявлено: [`ThemeMutation.kt:85`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeMutation.kt#L85)_

#### `leaveThemeCollection(collectionId: Long, themeId: Long): Boolean`

Detach the current owner's theme from a collection without deleting the theme

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `collectionId` | `Long` | — | — |
| `themeId` | `Long` | — | — |

**Пример запроса:**

```graphql
mutation LeaveThemeCollection($collectionId: Long, $themeId: Long) {
  leaveThemeCollection(collectionId: $collectionId, themeId: $themeId) {
    __typename
  }
}
```

```json
{
  "collectionId": 42,
  "themeId": 42
}
```

_Объявлено: [`ThemeCollectionMutation.kt:66`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionMutation.kt#L66)_

#### `removeThemeFromCollection(collectionId: Long, themeId: Long): Boolean`

Detach a theme as the collection owner or the theme's direct owner

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `collectionId` | `Long` | — | — |
| `themeId` | `Long` | — | — |

**Пример запроса:**

```graphql
mutation RemoveThemeFromCollection($collectionId: Long, $themeId: Long) {
  removeThemeFromCollection(collectionId: $collectionId, themeId: $themeId) {
    __typename
  }
}
```

```json
{
  "collectionId": 42,
  "themeId": 42
}
```

_Объявлено: [`ThemeCollectionMutation.kt:54`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/collections/ThemeCollectionMutation.kt#L54)_

#### `updateStyle(id: Long, type: StyleType, exampleText: String, dataJson: String): Style`

Replace a style in an editable theme

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |
| `type` | `StyleType` | — | — |
| `exampleText` | `String` | — | — |
| `dataJson` | `String` | — | — |

**Пример запроса:**

```graphql
mutation UpdateStyle($id: Long, $type: StyleType, $exampleText: String, $dataJson: String) {
  updateStyle(id: $id, type: $type, exampleText: $exampleText, dataJson: $dataJson) {
    id
    type
    exampleText
    styleDescription {
      raw
    }
  }
}
```

```json
{
  "id": 42,
  "type": "example",
  "exampleText": "example",
  "dataJson": "example"
}
```

_Объявлено: [`StyleMutation.kt:54`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/styles/StyleMutation.kt#L54)_

#### `updateTheme(id: Long, expectedUpdatedAt: OffsetDateTime, name: String, isPublic: Boolean, parameters: ThemeParameters): Theme`

Update an owned theme when its version matches

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |
| `expectedUpdatedAt` | `OffsetDateTime` | — | — |
| `name` | `String` | — | — |
| `isPublic` | `Boolean` | — | — |
| `parameters` | `ThemeParameters` | — | — |

**Пример запроса:**

```graphql
mutation UpdateTheme($id: Long, $expectedUpdatedAt: OffsetDateTime, $name: String, $isPublic: Boolean, $parameters: ThemeParameters) {
  updateTheme(id: $id, expectedUpdatedAt: $expectedUpdatedAt, name: $name, isPublic: $isPublic, parameters: $parameters) {
    id
    name
    isPublic
    parameters {
      page {
        border {
          left
          leftMeasure
          right
          rightMeasure
          top
          topMeasure
          bottom
          bottomMeasure
        }
        pageSize {
          width
          widthMeasure
          height
          heightMeasure
        }
        pageOrientation
      }
    }
    styles {
      id
      type
      exampleText
      styleDescription {
        raw
      }
    }
    createdAt
    updatedAt
  }
}
```

```json
{
  "id": 42,
  "expectedUpdatedAt": "example",
  "name": "example",
  "isPublic": true,
  "parameters": "example"
}
```

_Объявлено: [`ThemeMutation.kt:58`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/themes/ThemeMutation.kt#L58)_

### Подписки

_Отдают поток событий._

| Поле | Аргументы | Возвращает | Описание |
|---|---|---|---|
| `jobStatus` | jobId: String | `Publisher<JobStatusChange>` | Subscribe to a current user's job status changes |
| `themeChanges` | — | `Publisher<ThemeChange>` | Subscribe to changes of visible themes |

#### `jobStatus(jobId: String): Publisher<JobStatusChange>`

Subscribe to a current user's job status changes

| Аргумент | Тип | По умолчанию | Описание |
|---|---|---|---|
| `jobId` | `String` | — | — |

**Пример запроса:**

```graphql
subscription JobStatus($jobId: String) {
  jobStatus(jobId: $jobId) {
    jobId
    status
    updatedAt
  }
}
```

```json
{
  "jobId": "example"
}
```

_Объявлено: [`SubscriptionApi.kt:22`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/subscriptions/SubscriptionApi.kt#L22)_

#### `themeChanges(): Publisher<ThemeChange>`

Subscribe to changes of visible themes

**Пример запроса:**

```graphql
subscription ThemeChanges {
  themeChanges {
    themeId
    action
    updatedAt
  }
}
```

_Объявлено: [`SubscriptionApi.kt:29`](https://github.com/DirtyDocsTeam/DocsApp/blob/main/backend/api/src/main/kotlin/ru/dirtydocs/api/subscriptions/SubscriptionApi.kt#L29)_

### Типы

_Только те, на которые ссылаются запросы и мутации._

| Тип | Вид | Содержимое | Описание |
|---|---|---|---|
| `AccessPermissions` | type | 3 поля | — |
| `CreateJobInput` | type | 8 полей | — |
| `CreateJobResult` | type | 2 поля | — |
| `JobParameters` | type | 1 поле | — |
| `JobRequest` | type | 14 полей | — |
| `JobResult` | type | 4 поля | — |
| `JobStatus` | enum | 12 значений | — |
| `JobStatusChange` | type | 3 поля | — |
| `JobType` | enum | 3 значения | — |
| `Measurement` | enum | 5 значений | — |
| `Media` | type | 3 поля | — |
| `PageBorder` | type | 8 полей | — |
| `PageOrientation` | enum | 2 значения | — |
| `PageParameters` | type | 3 поля | — |
| `PageSize` | type | 4 поля | — |
| `Style` | type | 4 поля | — |
| `StyleDescription` | type | 1 поле | Opaque JSON object retained until each style type receives its typed schema. |
| `StyleType` | enum | 3 значения | — |
| `Theme` | type | 7 полей | — |
| `ThemeChange` | type | 3 поля | — |
| `ThemeChangeAction` | enum | 3 значения | — |
| `ThemeCollection` | type | 7 полей | — |
| `ThemeCollectionParameters` | type | 1 поле | — |
| `ThemeParameters` | type | 1 поле | — |
| `Token` | type | 4 поля | — |
| `TokenAccessRights` | type | 4 поля | — |
| `User` | type | 9 полей | — |
| `UserRole` | enum | 2 значения | — |

#### `AccessPermissions` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `read` | `Boolean` | `false` | — |
| `edit` | `Boolean` | `false` | — |
| `delete` | `Boolean` | `false` | — |

#### `CreateJobInput` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `primaryMediaHash` | `String` | — | — |
| `attachmentMediaHashes` | `List<String>` | `emptyList()` | — |
| `inputType` | `String` | — | — |
| `outputType` | `String` | — | — |
| `type` | `JobType` | — | — |
| `themeId` | `Long` | — | — |
| `parameters` | `JobParameters` | — | — |
| `idempotencyKey` | `String` | — | — |

#### `CreateJobResult` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `job` | `JobRequest` | — | — |
| `missingMediaHashes` | `List<String>` | — | — |

#### `JobParameters` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `todo` | `Long` | — | — |

#### `JobRequest` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `String` | — | — |
| `parent` | `JobRequest?` | — | — |
| `children` | `List<JobRequest>` | — | — |
| `processingMedia` | `Media` | — | — |
| `media` | `List<Media>` | — | — |
| `inputType` | `String` | — | — |
| `outputType` | `String` | — | — |
| `type` | `JobType` | — | — |
| `status` | `JobStatus` | — | — |
| `theme` | `Theme` | — | — |
| `results` | `List<JobResult>` | — | — |
| `parameters` | `JobParameters` | — | — |
| `createdAt` | `OffsetDateTime` | — | — |
| `updatedAt` | `OffsetDateTime` | — | — |

#### `JobResult` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `String` | — | — |
| `request` | `JobRequest` | — | — |
| `media` | `Media` | — | — |
| `completedAt` | `OffsetDateTime` | — | — |

#### `JobStatus` — enum

Значения: `WAITING_FOR_MEDIA`, `QUEUED`, `PROCESSING`, `PARSING`, `RENDERING`, `BUILDING`, `VALIDATION`, `COMPLETED`, `COMPLETED_WITH_WARNINGS`, `FAILED`, `VALIDATION_FAILED`, `CANCELLED`

#### `JobStatusChange` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `jobId` | `String` | — | — |
| `status` | `JobStatus` | — | — |
| `updatedAt` | `OffsetDateTime` | — | — |

#### `JobType` — enum

Значения: `TEMPLATING`, `CONVERSION`, `VALIDATION`

#### `Measurement` — enum

Значения: `MM`, `CM`, `INCH`, `PT`, `PX`

#### `Media` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `isPrivate` | `Boolean` | — | — |
| `mimeType` | `String` | — | — |
| `path` | `String` | — | — |

#### `PageBorder` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `left` | `Float` | `0f` | — |
| `leftMeasure` | `Measurement` | `Measurement.CM` | — |
| `right` | `Float` | `0f` | — |
| `rightMeasure` | `Measurement` | `Measurement.CM` | — |
| `top` | `Float` | `0f` | — |
| `topMeasure` | `Measurement` | `Measurement.CM` | — |
| `bottom` | `Float` | `0f` | — |
| `bottomMeasure` | `Measurement` | `Measurement.CM` | — |

#### `PageOrientation` — enum

Значения: `PORTRAIT`, `LANDSCAPE`

#### `PageParameters` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `border` | `PageBorder` | `PageBorder()` | — |
| `pageSize` | `PageSize` | `PageSize.A4` | — |
| `pageOrientation` | `PageOrientation` | `PageOrientation.PORTRAIT` | — |

#### `PageSize` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `width` | `Float` | — | — |
| `widthMeasure` | `Measurement` | — | — |
| `height` | `Float` | — | — |
| `heightMeasure` | `Measurement` | — | — |

#### `Style` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |
| `type` | `StyleType` | — | — |
| `exampleText` | `String` | — | — |
| `styleDescription` | `StyleDescription` | — | — |

#### `StyleDescription` — type

Opaque JSON object retained until each style type receives its typed schema.

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `raw` | `String` | — | — |

#### `StyleType` — enum

Значения: `TRANSFORM`, `RENDER`, `VALIDATION`

#### `Theme` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |
| `name` | `String` | — | — |
| `isPublic` | `Boolean` | — | — |
| `parameters` | `ThemeParameters` | — | — |
| `styles` | `List<Style>` | — | — |
| `createdAt` | `String` | — | — |
| `updatedAt` | `String` | — | — |

#### `ThemeChange` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `themeId` | `Long` | — | — |
| `action` | `ThemeChangeAction` | — | — |
| `updatedAt` | `OffsetDateTime` | — | — |

#### `ThemeChangeAction` — enum

Значения: `CREATED`, `UPDATED`, `DELETED`

#### `ThemeCollection` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |
| `name` | `String` | — | — |
| `isPublic` | `Boolean` | — | — |
| `parameters` | `ThemeCollectionParameters` | — | — |
| `themes` | `List<Theme>` | — | — |
| `createdAt` | `String` | — | — |
| `updatedAt` | `String` | — | — |

#### `ThemeCollectionParameters` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `todo` | `Long` | — | — |

#### `ThemeParameters` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `page` | `PageParameters` | `PageParameters()` | — |

#### `Token` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |
| `createdAt` | `OffsetDateTime` | — | — |
| `expiresAt` | `OffsetDateTime` | — | — |
| `access` | `TokenAccessRights` | — | — |

#### `TokenAccessRights` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `userData` | `AccessPermissions` | `AccessPermissions()` | — |
| `apiTokens` | `AccessPermissions` | `AccessPermissions()` | — |
| `jobs` | `AccessPermissions` | `AccessPermissions()` | — |
| `themes` | `AccessPermissions` | `AccessPermissions()` | — |

#### `User` — type

| Поле | Тип | По умолчанию | Описание |
|---|---|---|---|
| `id` | `Long` | — | — |
| `email` | `String` | — | — |
| `roles` | `Set<UserRole>` | — | — |
| `roleData` | `List<String?>` | `required("roles")` | — |
| `createdAt` | `OffsetDateTime` | — | — |
| `updatedAt` | `OffsetDateTime` | — | — |
| `tokens` | `Long` | — | — |
| `lastTokenChangeAt` | `OffsetDateTime` | — | — |
| `apiTokens` | `List<Token>` | — | — |

#### `UserRole` — enum

Значения: `ADMIN`, `USER`
