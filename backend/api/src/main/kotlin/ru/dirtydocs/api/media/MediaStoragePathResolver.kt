package ru.dirtydocs.api.media

import jakarta.enterprise.context.ApplicationScoped
import org.jooq.DSLContext
import ru.dirtydocs.api.generated.jooq.tables.references.JOB_MEDIA
import ru.dirtydocs.api.generated.jooq.tables.references.JOB_RESULT
import ru.dirtydocs.api.generated.jooq.tables.references.MEDIA

/** Resolves an opaque Gateway object id to its internal storage location. */
@ApplicationScoped
class MediaStoragePathResolver(
    private val dsl: DSLContext,
) {
    fun resolve(externalId: String): String? =
        dsl.select(MEDIA.STORAGE_PATH)
            .from(JOB_MEDIA)
            .join(MEDIA).on(JOB_MEDIA.MEDIA_ID.eq(MEDIA.ID))
            .where(JOB_MEDIA.PUBLIC_PATH.eq(externalId))
            .fetchOne(MEDIA.STORAGE_PATH)
            ?: dsl.select(MEDIA.STORAGE_PATH)
                .from(JOB_RESULT)
                .join(MEDIA).on(JOB_RESULT.RESULT_MEDIA_ID.eq(MEDIA.ID))
                .where(JOB_RESULT.EXTERNAL_ID.eq(externalId))
                .fetchOne(MEDIA.STORAGE_PATH)
}
