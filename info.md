# Nexus Dashboard

Integrazione custom per Home Assistant che registra automaticamente la dashboard
Nexus Dashboard, serve la card frontend `nexus-dashboard.js` e gestisce plancia,
sidebar, temi, layout e configurazione dei widget tramite l'interfaccia web.

## Installazione tramite HACS

1. Apri **HACS → Integrazioni**.
2. Apri il menu **⋮ → Repository personalizzati**.
3. Incolla l'URL del repository GitHub e seleziona la categoria **Integrazione**.
4. Cerca **Nexus Dashboard** e installa.
5. Riavvia Home Assistant.
6. Vai in **Impostazioni → Dispositivi e servizi → Aggiungi integrazione** e seleziona
   **Nexus Dashboard**.

Nota: HACS deve poter accedere al repository. Se il repository è privato, HACS
richiede che sia reso pubblico oppure configurato con un accesso GitHub valido;
in alternativa copia manualmente `custom_components/nexus_dashboard/` nella
cartella di configurazione di Home Assistant.
