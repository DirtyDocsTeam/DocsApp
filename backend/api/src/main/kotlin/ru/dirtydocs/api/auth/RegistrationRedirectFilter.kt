package ru.dirtydocs.api.auth

import io.quarkus.oidc.OidcRedirectFilter
import io.quarkus.oidc.Redirect
import jakarta.enterprise.context.ApplicationScoped

/** Adds Keycloak's registration action only when the browser explicitly requests registration. */
@ApplicationScoped
@Redirect(Redirect.Location.OIDC_AUTHORIZATION)
class RegistrationRedirectFilter : OidcRedirectFilter {
    override fun filter(context: OidcRedirectFilter.OidcRedirectContext) {
        if (context.routingContext().request().path() == "/auth/register") {
            context.additionalQueryParams().add("prompt", "create")
        }
    }
}
