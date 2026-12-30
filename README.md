# Nexus Dashboard

[![Apri Nexus Dashboard in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=Ausonius&repository=nexus-dashboard&category=integration)
[![Buy Me a Coffee](https://img.shields.io/badge/Buy%20Me%20a%20Coffee-PayPal-ffdd00?style=for-the-badge&logo=buymeacoffee&logoColor=black)](https://www.paypal.com/donate/?business=vdimauro84%40gmail.com&no_recurring=0&item_name=Buy%20Me%20a%20Coffee&currency_code=EUR)

Integrazione custom per Home Assistant che registra automaticamente la card
Nexus Dashboard, serve la card frontend `nexus-dashboard.js` e crea una plancia
dedicata pronta all'uso.

## Installazione tramite HACS

1. Clicca il badge **Apri Nexus Dashboard in HACS** qui sopra per aggiungere
   direttamente il repository a HACS; in alternativa apri **HACS → Integrazioni**,
   menu **⋮ → Repository personalizzati**, inserisci
   `https://github.com/Ausonius/nexus-dashboard` e seleziona **Integrazione**.
2. Cerca **Nexus Dashboard** e installa.
3. Riavvia Home Assistant.
4. Vai in **Impostazioni → Dispositivi e servizi → Aggiungi integrazione** e
   seleziona **Nexus Dashboard**.
5. Configura il percorso URL della plancia (predefinito `nexus-dashboard`) e il
   titolo nella barra laterale.

## Struttura

- `custom_components/nexus_dashboard/` — integrazione Home Assistant
- `hacs.json` — metadati HACS
- `info.md` — descrizione mostrata in HACS

## Requisiti

- Home Assistant 2024.1.0 o superiore
- HACS per l'installazione come repository personalizzato
