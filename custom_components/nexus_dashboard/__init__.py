"""Integrazione Nexus Dashboard per Home Assistant."""

from __future__ import annotations

import asyncio
import json
import logging
import re
from pathlib import Path
from typing import Any

import voluptuous as vol

from homeassistant.components import frontend, websocket_api
from homeassistant.components.lovelace.dashboard import LovelaceYAML
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers.storage import Store
from homeassistant.helpers.typing import ConfigType

try:
    from homeassistant.components.http import StaticPathConfig
except ImportError:  # pragma: no cover - fallback HA < 2024.7
    StaticPathConfig = None

from .const import (
    CONF_CREATE_DASHBOARD,
    CONF_REQUIRE_ADMIN,
    CONF_SHOW_IN_SIDEBAR,
    CONF_SIDEBAR_ICON,
    CONF_SIDEBAR_TITLE,
    CONF_URL_PATH,
    DASHBOARD_YAML,
    DEFAULT_CREATE_DASHBOARD,
    DEFAULT_REQUIRE_ADMIN,
    DEFAULT_SHOW_IN_SIDEBAR,
    DEFAULT_SIDEBAR_ICON,
    DEFAULT_SIDEBAR_TITLE,
    DEFAULT_URL_PATH,
    DOMAIN,
    JS_FILENAME,
    URL_BASE,
)

_LOGGER = logging.getLogger(__name__)
CONFIG_SCHEMA = cv.config_entry_only_config_schema(DOMAIN)

SNAPSHOT_STORE_VERSION = 1
SNAPSHOT_STORE_KEY = f"{DOMAIN}_snapshots"
SNAPSHOT_MAX_ITEMS = 100
SNAPSHOT_EVENT = f"{DOMAIN}_snapshots_updated"
_SNAPSHOT_ID_RE = re.compile(r"^[A-Za-z0-9_-]{3,80}$")

SETTINGS_STORE_VERSION = 1
SETTINGS_STORE_KEY = f"{DOMAIN}_settings"
SETTINGS_EVENT = f"{DOMAIN}_settings_updated"


def _settings_store(hass: HomeAssistant) -> Store:
    """Restituisce lo storage persistente delle impostazioni globali."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    store = domain_data.get("settings_store")
    if store is None:
        store = Store(hass, SETTINGS_STORE_VERSION, SETTINGS_STORE_KEY)
        domain_data["settings_store"] = store
    return store


def _clean_kiosk(raw: Any) -> dict[str, Any]:
    """Valida e normalizza la configurazione Kiosk Mode globale."""
    if not isinstance(raw, dict):
        return {"enabled": False, "mode": "all"}
    mode = raw.get("mode") if raw.get("mode") in ("all", "non_admin") else "all"
    return {"enabled": raw.get("enabled") is True, "mode": mode}


def _clean_user_ids(raw: Any) -> list[str]:
    """Valida e normalizza l'elenco degli ID utente selezionati."""
    if not isinstance(raw, list):
        return []
    out: list[str] = []
    seen: set[str] = set()
    for value in raw:
        if not isinstance(value, str):
            continue
        user_id = value.strip()
        if not re.fullmatch(r"[A-Za-z0-9_-]{1,64}", user_id) or user_id in seen:
            continue
        seen.add(user_id)
        out.append(user_id)
        if len(out) >= 500:
            break
    return out


def _clean_effects(raw: Any) -> dict[str, Any]:
    """Valida e normalizza effetti e gesture globali."""
    if not isinstance(raw, dict):
        raw = {}
    effects = ("none", "fade", "slide", "slide-fade", "zoom", "fade-zoom", "slide-zoom", "rotate-fade", "push-back")

    def _b(key: str, default: bool) -> bool:
        value = raw.get(key)
        return value if isinstance(value, bool) else default

    def _int(key: str, default: int, lo: int, hi: int) -> int:
        value = raw.get(key)
        if isinstance(value, bool) or value is None or value == "":
            return default
        try:
            number = round(float(value))
        except (TypeError, ValueError):
            return default
        return max(lo, min(hi, number))

    effect = raw.get("effect")
    if effect not in effects:
        effect = "slide"
    effect_in = raw.get("effectIn")
    if effect_in not in effects:
        effect_in = effect
    effect_out = raw.get("effectOut")
    if effect_out not in effects:
        effect_out = effect
    return {
        "transitionEnabled": _b("transitionEnabled", True),
        "effect": effect_in,
        "effectIn": effect_in,
        "effectOut": effect_out,
        "duration": _int("duration", 300, 150, 3000),
        "gestureEnabled": _b("gestureEnabled", True),
        "gestureHorizontal": _b("gestureHorizontal", True),
        "gestureVertical": _b("gestureVertical", False),
        "gestureMouse": _b("gestureMouse", False),
        "gestureThreshold": _int("gestureThreshold", 80, 70, 500),
        "overrideReducedMotion": _b("overrideReducedMotion", False),
    }


def _clean_settings(data: Any) -> dict[str, Any]:
    """Valida e normalizza le impostazioni globali salvate."""
    if not isinstance(data, dict):
        data = {}
    return {
        "kiosk": _clean_kiosk(data.get("kiosk")),
        "effects": _clean_effects(data.get("effects")),
        "default_dashboard_users": _clean_user_ids(data.get("default_dashboard_users")),
        "default_dashboard_all": data.get("default_dashboard_all") is True,
    }


def _dashboard_path(hass: HomeAssistant) -> str:
    """Restituisce il percorso della plancia Nexus Dashboard configurata."""
    try:
        for entry in hass.config_entries.async_entries(DOMAIN):
            cfg = {**entry.data, **entry.options}
            raw = str(cfg.get(CONF_URL_PATH) or DEFAULT_URL_PATH).strip().strip("/").lower()
            if raw:
                return "/" + raw
    except Exception:  # noqa: BLE001
        pass
    return "/" + DEFAULT_URL_PATH


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_settings"}
)
@websocket_api.async_response
async def _ws_get_settings(
    hass: HomeAssistant, connection: Any, msg: dict[str, Any]
) -> None:
    """Legge le impostazioni globali (accessibile a tutti gli utenti)."""
    try:
        data = await _settings_store(hass).async_load()
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Nexus Dashboard: lettura impostazioni non riuscita")
        connection.send_error(msg["id"], "load_failed", "Lettura impostazioni non riuscita.")
        return
    result = _clean_settings(data)
    result["dashboard_path"] = _dashboard_path(hass)
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_kiosk",
        vol.Required("kiosk"): dict,
    }
)
@websocket_api.async_response
async def _ws_set_kiosk(
    hass: HomeAssistant, connection: Any, msg: dict[str, Any]
) -> None:
    """Salva la configurazione Kiosk Mode globale (solo amministratori)."""
    if not getattr(connection, "user", None) or not connection.user.is_admin:
        connection.send_error(
            msg["id"], "unauthorized", "Solo gli amministratori possono modificare Kiosk Mode."
        )
        return
    kiosk = _clean_kiosk(msg["kiosk"])
    try:
        async with _snapshot_lock(hass):
            store = _settings_store(hass)
            current = _clean_settings(await store.async_load())
            current["kiosk"] = kiosk
            await store.async_save(current)
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Nexus Dashboard: salvataggio impostazioni non riuscito")
        connection.send_error(msg["id"], "save_failed", "Salvataggio impostazioni non riuscito.")
        return
    result = _clean_settings(current)
    result["dashboard_path"] = _dashboard_path(hass)
    hass.bus.async_fire(SETTINGS_EVENT, result)
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_effects",
        vol.Required("effects"): dict,
    }
)
@websocket_api.async_response
async def _ws_set_effects(
    hass: HomeAssistant, connection: Any, msg: dict[str, Any]
) -> None:
    """Salva effetti e gesture globali (solo amministratori)."""
    if not getattr(connection, "user", None) or not connection.user.is_admin:
        connection.send_error(
            msg["id"], "unauthorized", "Solo gli amministratori possono modificare Effetti & Gesture."
        )
        return
    effects = _clean_effects(msg["effects"])
    try:
        async with _snapshot_lock(hass):
            store = _settings_store(hass)
            current = _clean_settings(await store.async_load())
            current["effects"] = effects
            await store.async_save(current)
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Nexus Dashboard: salvataggio impostazioni non riuscito")
        connection.send_error(msg["id"], "save_failed", "Salvataggio impostazioni non riuscito.")
        return
    result = _clean_settings(current)
    result["dashboard_path"] = _dashboard_path(hass)
    hass.bus.async_fire(SETTINGS_EVENT, result)
    connection.send_result(msg["id"], result)


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/set_default_dashboard_users",
        vol.Required("users"): list,
        vol.Optional("all", default=False): bool,
    }
)
@websocket_api.async_response
async def _ws_set_default_dashboard_users(
    hass: HomeAssistant, connection: Any, msg: dict[str, Any]
) -> None:
    """Salva gli utenti che devono aprire di default Nexus Dashboard."""
    if not getattr(connection, "user", None) or not connection.user.is_admin:
        connection.send_error(
            msg["id"],
            "unauthorized",
            "Solo gli amministratori possono modificare gli utenti predefiniti.",
        )
        return
    users = _clean_user_ids(msg["users"])
    all_users = msg.get("all") is True
    try:
        async with _snapshot_lock(hass):
            store = _settings_store(hass)
            current = _clean_settings(await store.async_load())
            current["default_dashboard_users"] = users
            current["default_dashboard_all"] = all_users
            await store.async_save(current)
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Nexus Dashboard: salvataggio impostazioni non riuscito")
        connection.send_error(msg["id"], "save_failed", "Salvataggio impostazioni non riuscito.")
        return
    result = _clean_settings(current)
    result["dashboard_path"] = _dashboard_path(hass)
    hass.bus.async_fire(SETTINGS_EVENT, result)
    connection.send_result(msg["id"], result)


def _snapshot_store(hass: HomeAssistant) -> Store:
    """Restituisce lo storage persistente degli snapshot condivisi."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    store = domain_data.get("snapshot_store")
    if store is None:
        store = Store(hass, SNAPSHOT_STORE_VERSION, SNAPSHOT_STORE_KEY)
        domain_data["snapshot_store"] = store
    return store


def _clean_snapshot_item(value: Any) -> dict[str, Any] | None:
    """Valida e normalizza un singolo snapshot."""
    if not isinstance(value, dict):
        return None
    snapshot_id = value.get("id")
    if not isinstance(snapshot_id, str) or not _SNAPSHOT_ID_RE.match(snapshot_id):
        return None
    name = value.get("name")
    if not isinstance(name, str) or not name.strip():
        name = "Snapshot"
    item = dict(value)
    item["id"] = snapshot_id
    item["name"] = name.strip()[:80]
    try:
        version = int(value.get("snapshotVersion", 1))
    except (TypeError, ValueError):
        version = 1
    item["snapshotVersion"] = max(1, min(1000000, version))
    return item


def _clean_snapshots(data: Any) -> list[dict[str, Any]]:
    """Valida la lista snapshot salvata nello storage."""
    if not isinstance(data, dict):
        return []
    raw = data.get("snapshots")
    if not isinstance(raw, list):
        return []
    out: list[dict[str, Any]] = []
    seen: set[str] = set()
    for value in raw:
        item = _clean_snapshot_item(value)
        if item is None or item["id"] in seen:
            continue
        seen.add(item["id"])
        out.append(item)
        if len(out) >= SNAPSHOT_MAX_ITEMS:
            break
    return out


def _snapshot_lock(hass: HomeAssistant) -> asyncio.Lock:
    """Lock per serializzare le scritture dello storage snapshot."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    lock = domain_data.get("snapshot_lock")
    if lock is None:
        lock = asyncio.Lock()
        domain_data["snapshot_lock"] = lock
    return lock


@websocket_api.websocket_command(
    {vol.Required("type"): f"{DOMAIN}/get_snapshots"}
)
@websocket_api.async_response
async def _ws_get_snapshots(
    hass: HomeAssistant, connection: Any, msg: dict[str, Any]
) -> None:
    """Legge l'elenco degli snapshot condivisi."""
    try:
        data = await _snapshot_store(hass).async_load()
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Nexus Dashboard: lettura snapshot non riuscita")
        connection.send_error(msg["id"], "load_failed", "Lettura snapshot non riuscita.")
        return
    connection.send_result(msg["id"], {"snapshots": _clean_snapshots(data)})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/save_snapshot",
        vol.Required("snapshot"): dict,
    }
)
@websocket_api.async_response
async def _ws_save_snapshot(
    hass: HomeAssistant, connection: Any, msg: dict[str, Any]
) -> None:
    """Salva o aggiorna uno snapshot condiviso (solo amministratori)."""
    if not getattr(connection, "user", None) or not connection.user.is_admin:
        connection.send_error(
            msg["id"], "unauthorized", "Solo gli amministratori possono salvare snapshot."
        )
        return
    snapshot = _clean_snapshot_item(msg["snapshot"])
    if snapshot is None:
        connection.send_error(msg["id"], "invalid_format", "Snapshot non valido.")
        return
    try:
        async with _snapshot_lock(hass):
            store = _snapshot_store(hass)
            snapshots = _clean_snapshots(await store.async_load())
            replaced = False
            for index, existing in enumerate(snapshots):
                if existing.get("id") == snapshot["id"]:
                    requested_version = int(snapshot.get("snapshotVersion") or 1)
                    previous_version = int(existing.get("snapshotVersion") or 1)
                    snapshot["snapshotVersion"] = min(
                        1000000, max(requested_version, previous_version + 1)
                    )
                    snapshots[index] = snapshot
                    replaced = True
                    break
            if not replaced:
                snapshot["snapshotVersion"] = 1
                snapshots.insert(0, snapshot)
            snapshots = snapshots[:SNAPSHOT_MAX_ITEMS]
            await store.async_save({"snapshots": snapshots})
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Nexus Dashboard: salvataggio snapshot non riuscito")
        connection.send_error(msg["id"], "save_failed", "Salvataggio snapshot non riuscito.")
        return
    hass.bus.async_fire(SNAPSHOT_EVENT, {"action": "save", "id": snapshot["id"]})
    connection.send_result(msg["id"], {"snapshot": snapshot, "snapshots": snapshots})


@websocket_api.websocket_command(
    {
        vol.Required("type"): f"{DOMAIN}/delete_snapshot",
        vol.Required("snapshot_id"): str,
    }
)
@websocket_api.async_response
async def _ws_delete_snapshot(
    hass: HomeAssistant, connection: Any, msg: dict[str, Any]
) -> None:
    """Elimina uno snapshot condiviso (solo amministratori)."""
    if not getattr(connection, "user", None) or not connection.user.is_admin:
        connection.send_error(
            msg["id"], "unauthorized", "Solo gli amministratori possono eliminare snapshot."
        )
        return
    snapshot_id = msg["snapshot_id"]
    if not isinstance(snapshot_id, str) or not _SNAPSHOT_ID_RE.match(snapshot_id):
        connection.send_error(msg["id"], "invalid_format", "Snapshot non valido.")
        return
    try:
        async with _snapshot_lock(hass):
            store = _snapshot_store(hass)
            snapshots = _clean_snapshots(await store.async_load())
            filtered = [item for item in snapshots if item.get("id") != snapshot_id]
            removed = len(filtered) != len(snapshots)
            if removed:
                await store.async_save({"snapshots": filtered})
    except Exception:  # noqa: BLE001
        _LOGGER.exception("Nexus Dashboard: eliminazione snapshot non riuscita")
        connection.send_error(msg["id"], "delete_failed", "Eliminazione snapshot non riuscita.")
        return
    if removed:
        hass.bus.async_fire(SNAPSHOT_EVENT, {"action": "delete", "id": snapshot_id})
    connection.send_result(
        msg["id"], {"removed": removed, "snapshots": filtered if removed else snapshots}
    )


def _manifest_version() -> str:
    """Legge la versione dal manifest per il cache-busting della risorsa JS."""
    try:
        data = json.loads((Path(__file__).parent / "manifest.json").read_text(encoding="utf-8"))
        version = str(data.get("version") or "").strip()
        return version if re.match(r"^\d+\.\d+\.\d+$", version) else "1"
    except Exception:  # noqa: BLE001
        return "1"


def _get_lovelace_dashboards(hass: HomeAssistant) -> dict[str, Any] | None:
    """Restituisce il dizionario delle plance Lovelace (compatibile HA 2024–2026)."""
    lovelace_data = hass.data.get("lovelace")
    if lovelace_data is None:
        return None
    dashboards = getattr(lovelace_data, "dashboards", None)
    if isinstance(dashboards, dict):
        return dashboards
    if isinstance(lovelace_data, dict):
        dashboards = lovelace_data.get("dashboards")
        if isinstance(dashboards, dict):
            return dashboards
    return None


async def _async_register_static(
    hass: HomeAssistant, url_path: str, file_path: Path
) -> None:
    """Registra una sola volta il percorso statico del file JS."""
    domain_data = hass.data.setdefault(DOMAIN, {})
    if domain_data.get("static_registered"):
        return

    if StaticPathConfig is not None and hasattr(hass.http, "async_register_static_paths"):
        await hass.http.async_register_static_paths(
            [StaticPathConfig(url_path, str(file_path), cache_headers=False)]
        )
    else:  # pragma: no cover - fallback HA < 2024.7
        hass.http.register_static_path(url_path, str(file_path), cache_headers=False)

    domain_data["static_registered"] = True


def _register_dashboard(hass: HomeAssistant, cfg: dict[str, Any]) -> None:
    """Registra la plancia Lovelace dedicata se abilitata nelle opzioni."""
    if not cfg.get(CONF_CREATE_DASHBOARD, DEFAULT_CREATE_DASHBOARD):
        return

    yaml_path = (Path(__file__).parent / DASHBOARD_YAML).resolve()
    if not yaml_path.is_file():
        _LOGGER.error("Nexus Dashboard: file YAML plancia mancante in %s", yaml_path)
        return

    dashboards = _get_lovelace_dashboards(hass)
    if dashboards is None:
        _LOGGER.warning(
            "Nexus Dashboard: sottosistema Lovelace non pronto, plancia non registrata."
        )
        return

    url_path = str(cfg.get(CONF_URL_PATH, DEFAULT_URL_PATH)).strip().lower()
    sidebar_title = str(cfg.get(CONF_SIDEBAR_TITLE, DEFAULT_SIDEBAR_TITLE)).strip() or DEFAULT_SIDEBAR_TITLE
    sidebar_icon = str(cfg.get(CONF_SIDEBAR_ICON, DEFAULT_SIDEBAR_ICON)).strip() or DEFAULT_SIDEBAR_ICON
    show_in_sidebar = bool(cfg.get(CONF_SHOW_IN_SIDEBAR, DEFAULT_SHOW_IN_SIDEBAR))
    require_admin = bool(cfg.get(CONF_REQUIRE_ADMIN, DEFAULT_REQUIRE_ADMIN))

    domain_data = hass.data.setdefault(DOMAIN, {})
    if url_path in dashboards and domain_data.get("panel_url_path") != url_path:
        _LOGGER.warning(
            "Nexus Dashboard: esiste già una plancia con URL '/%s'. "
            "Cambia l'URL nelle opzioni dell'integrazione oppure rimuovi la vecchia plancia manuale.",
            url_path,
        )
        return

    dashboard_config = {
        "mode": "yaml",
        "icon": sidebar_icon,
        "title": sidebar_title,
        "filename": str(yaml_path),
        "show_in_sidebar": show_in_sidebar,
        "require_admin": require_admin,
    }

    dashboards[url_path] = LovelaceYAML(hass, url_path, dashboard_config)
    frontend.async_register_built_in_panel(
        hass,
        "lovelace",
        frontend_url_path=url_path,
        require_admin=require_admin,
        config={"mode": "yaml"},
        sidebar_title=sidebar_title if show_in_sidebar else None,
        sidebar_icon=sidebar_icon if show_in_sidebar else None,
        update=True,
    )
    domain_data["panel_url_path"] = url_path
    _LOGGER.info("Nexus Dashboard: plancia dedicata registrata su /%s", url_path)


def _unregister_dashboard(hass: HomeAssistant) -> None:
    """Rimuove la plancia dedicata se era stata registrata da questa integrazione."""
    domain_data = hass.data.get(DOMAIN, {})
    panel_url = domain_data.pop("panel_url_path", None)
    if not panel_url:
        return

    dashboards = _get_lovelace_dashboards(hass)
    if dashboards is not None:
        dashboards.pop(panel_url, None)

    try:
        frontend.async_remove_panel(hass, panel_url)
    except KeyError:
        pass


async def _async_update_listener(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Ricarica l'integrazione quando vengono salvate nuove opzioni."""
    await hass.config_entries.async_reload(entry.entry_id)


async def async_setup(hass: HomeAssistant, config: ConfigType) -> bool:
    """Setup iniziale del dominio."""
    hass.data.setdefault(DOMAIN, {})
    return True


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Configura Nexus Dashboard: registra JS versionato e plancia dedicata."""
    js_path = Path(__file__).parent / "www" / JS_FILENAME
    if not js_path.is_file():
        _LOGGER.error("Nexus Dashboard: file frontend mancante in %s", js_path)
        return False

    url_path = f"{URL_BASE}/{JS_FILENAME}"
    await _async_register_static(hass, url_path, js_path)

    version = await hass.async_add_executor_job(_manifest_version)
    versioned_url = f"{url_path}?v={version}"

    domain_data = hass.data.setdefault(DOMAIN, {})
    if not domain_data.get("ws_registered"):
        websocket_api.async_register_command(hass, _ws_get_snapshots)
        websocket_api.async_register_command(hass, _ws_save_snapshot)
        websocket_api.async_register_command(hass, _ws_delete_snapshot)
        websocket_api.async_register_command(hass, _ws_get_settings)
        websocket_api.async_register_command(hass, _ws_set_kiosk)
        websocket_api.async_register_command(hass, _ws_set_effects)
        websocket_api.async_register_command(hass, _ws_set_default_dashboard_users)
        domain_data["ws_registered"] = True
    old_url = domain_data.get("js_url")
    remove_fn = getattr(frontend, "remove_extra_js_url", None)
    if old_url and old_url != versioned_url and callable(remove_fn):
        remove_fn(hass, old_url)

    frontend.add_extra_js_url(hass, versioned_url)
    domain_data["js_url"] = versioned_url
    _LOGGER.info("Nexus Dashboard registrato su %s", versioned_url)

    cfg = {**entry.data, **entry.options}
    _register_dashboard(hass, cfg)

    entry.async_on_unload(entry.add_update_listener(_async_update_listener))
    return True


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    """Rimuove risorsa JS e plancia dedicata durante unload o reload."""
    _unregister_dashboard(hass)

    domain_data = hass.data.get(DOMAIN, {})
    old_url = domain_data.pop("js_url", None)
    remove_fn = getattr(frontend, "remove_extra_js_url", None)
    if old_url and callable(remove_fn):
        remove_fn(hass, old_url)
    return True
