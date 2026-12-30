"""Config flow e Options flow per Nexus Dashboard."""

from __future__ import annotations

import re
from typing import Any

import voluptuous as vol

from homeassistant.config_entries import (
    ConfigEntry,
    ConfigFlow,
    ConfigFlowResult,
    OptionsFlow,
)
from homeassistant.core import callback

from .const import (
    CONF_CREATE_DASHBOARD,
    CONF_REQUIRE_ADMIN,
    CONF_SHOW_IN_SIDEBAR,
    CONF_SIDEBAR_ICON,
    CONF_SIDEBAR_TITLE,
    CONF_URL_PATH,
    DEFAULT_CREATE_DASHBOARD,
    DEFAULT_REQUIRE_ADMIN,
    DEFAULT_SHOW_IN_SIDEBAR,
    DEFAULT_SIDEBAR_ICON,
    DEFAULT_SIDEBAR_TITLE,
    DEFAULT_URL_PATH,
    DOMAIN,
)

URL_PATH_RE = re.compile(r"^[a-z0-9]+-[a-z0-9-]+$")


def _build_schema(defaults: dict[str, Any]) -> vol.Schema:
    return vol.Schema(
        {
            vol.Required(
                CONF_CREATE_DASHBOARD,
                default=defaults.get(CONF_CREATE_DASHBOARD, DEFAULT_CREATE_DASHBOARD),
            ): bool,
            vol.Required(
                CONF_URL_PATH,
                default=defaults.get(CONF_URL_PATH, DEFAULT_URL_PATH),
            ): str,
            vol.Required(
                CONF_SIDEBAR_TITLE,
                default=defaults.get(CONF_SIDEBAR_TITLE, DEFAULT_SIDEBAR_TITLE),
            ): str,
            vol.Required(
                CONF_SIDEBAR_ICON,
                default=defaults.get(CONF_SIDEBAR_ICON, DEFAULT_SIDEBAR_ICON),
            ): str,
            vol.Required(
                CONF_SHOW_IN_SIDEBAR,
                default=defaults.get(CONF_SHOW_IN_SIDEBAR, DEFAULT_SHOW_IN_SIDEBAR),
            ): bool,
            vol.Required(
                CONF_REQUIRE_ADMIN,
                default=defaults.get(CONF_REQUIRE_ADMIN, DEFAULT_REQUIRE_ADMIN),
            ): bool,
        }
    )


def _validate_input(user_input: dict[str, Any]) -> tuple[dict[str, Any], dict[str, str]]:
    cleaned = dict(user_input)
    errors: dict[str, str] = {}

    slug = str(cleaned.get(CONF_URL_PATH, "")).strip().lower()
    cleaned[CONF_URL_PATH] = slug or DEFAULT_URL_PATH
    cleaned[CONF_SIDEBAR_TITLE] = (
        str(cleaned.get(CONF_SIDEBAR_TITLE, "")).strip() or DEFAULT_SIDEBAR_TITLE
    )
    cleaned[CONF_SIDEBAR_ICON] = (
        str(cleaned.get(CONF_SIDEBAR_ICON, "")).strip() or DEFAULT_SIDEBAR_ICON
    )

    if cleaned.get(CONF_CREATE_DASHBOARD, True) and not URL_PATH_RE.match(cleaned[CONF_URL_PATH]):
        errors[CONF_URL_PATH] = "invalid_url_path"

    return cleaned, errors


class NexusDashboardConfigFlow(ConfigFlow, domain=DOMAIN):
    """Gestisce l'installazione da interfaccia grafica di Nexus Dashboard."""

    VERSION = 1

    async def async_step_user(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        """Passaggio unico di configurazione iniziale."""
        await self.async_set_unique_id(DOMAIN)
        self._abort_if_unique_id_configured()

        errors: dict[str, str] = {}
        defaults: dict[str, Any] = user_input or {}

        if user_input is not None:
            cleaned, errors = _validate_input(user_input)
            if not errors:
                return self.async_create_entry(
                    title=cleaned[CONF_SIDEBAR_TITLE],
                    data=cleaned,
                )

        return self.async_show_form(
            step_id="user",
            data_schema=_build_schema(defaults),
            errors=errors,
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        """Restituisce l'OptionsFlow per modificare la plancia da UI."""
        return NexusDashboardOptionsFlow()


class NexusDashboardOptionsFlow(OptionsFlow):
    """Permette di modificare plancia, URL, titolo e visibilità in qualsiasi momento."""

    async def async_step_init(
        self, user_input: dict[str, Any] | None = None
    ) -> ConfigFlowResult:
        errors: dict[str, str] = {}
        current = {**self.config_entry.data, **self.config_entry.options}

        if user_input is not None:
            cleaned, errors = _validate_input(user_input)
            if not errors:
                return self.async_create_entry(title="", data=cleaned)
            current = {**current, **user_input}

        return self.async_show_form(
            step_id="init",
            data_schema=_build_schema(current),
            errors=errors,
        )
