# Infrastructure

## VPS — Machache (PaaS.Africa)

| Field | Value |
|-------|-------|
| IP | `102.211.186.57` |
| Hostname | `260605103608.PaaS.Africa` |
| Provider | Zeecom / PaaS.Africa |
| SSH | `paasafr7@102.211.186.57` (password: Zeecom provisioning email) |
| OS | Ubuntu 24.04 LTS |
| Domain | `connectedspaces.africa` (Caddy reverse proxy → :3000) |

## Docker

3 containers, all host networking:

| Container | Image | Port |
|-----------|-------|------|
| `connected-spaces-web` | Next.js standalone | 3000 |
| `connected-spaces-db` | postgres:16 | 5432 |
| `connected-spaces-redis` | redis:7-alpine | 6379 |

Deploy: `bash deploy.sh` from project root.

Env vars on VPS: `MIKROTIK_MOCK=false`, `MOPAY_API_KEY` set (different from local `.env`).

## WireGuard Tunnel

| Field | Value |
|-------|-------|
| Interface | `wg0` |
| VPS IP | `10.0.0.1/24` |
| VPS listen port | `51820/udp` |
| VPS public key | `mxNnWjGH5C9rgDhMCcO2PLMZVNagbGMWqe7pbRRsZgM=` |

### Peers

| Peer | Allowed IP | Endpoint | Purpose |
|------|-----------|----------|---------|
| `Xc+PVNpd...` | `10.0.0.2/32` | router public IP:13231 | T Connect Office (MikroTik) |
| `6KrQe4b+...` | `10.0.0.3/32` | (none — never connected) | Future venue |

Config: `/etc/wireguard/wg0.conf` (saveConfig=true).

## Venues & Routers

Add new venues below. WG peer IP comes from `/etc/wireguard/wg0.conf`, block out the next unused IP.

| # | Venue | WG Peer IP | Router (public) | Router Login | Model | Status |
|---|-------|-----------|-----------------|-------------|-------|--------|
| 1 | T Connect Office | `10.0.0.2` | `74.244.80.136:13231` | `admin`:`TC00nected@#123` | hAP ax³ | **Offline since Jun 23** |
| 2 | Makoanyane Square | `10.0.0.3` | — | — | — | Not onboarded |
| 3 | — | `10.0.0.4` | — | — | — | — |

Router REST API: `http://<wg-ip>:80/rest/ip/hotspot/active` (basic auth).

Router scripts in `scripts/`:
- `hotspot-go-live.rsc` — initial hotspot setup
- `mikrotik-wireguard-setup.rsc` — WG client config
- `sync-router-creds.sh` — push router password to production DB

## Connectivity Map

```
User phone → WiFi → MikroTik hotspot (captive portal)
                        │
                        ├─ Captive portal redirect → https://connectedspaces.africa/login
                        │                              │
                        │                              ├─ Caddy (:443) → connected-spaces-web (:3000)
                        │                              │                     │
                        │                              │                     └─ Postgres / Redis
                        │                              │
                        │                              └─ After session: create hotspot user
                        │                                 on MikroTik via REST API (10.0.0.2)
                        │
                        └─ WG tunnel (10.0.0.2 ←→ 10.0.0.1) ← → VPS
                                                                    │
                                                                    └─ 74.244.80.136 (router public IP)
```

When WG is down: web app creates DB sessions but MikroTik never receives hotspot user — user gets no internet despite "success" page.

## Quick Checks

```bash
# Router reachable?
curl -su admin:TC00nected@#123 http://10.0.0.2/rest/ip/hotspot/active

# WG alive?
sudo wg show
ping -c 2 10.0.0.2

# Web app health
curl -s https://connectedspaces.africa/api/admin/venues
```

## MoPay

| Field | Value |
|-------|-------|
| Status | Sandbox working, awaiting production |
| Onboarding | R500 fee + business registration docs |
| Rate | 2.5% per transaction |
| Settlement | Real-time dashboard, manual withdrawal (EcoCash, Equity) |
| Merchant account | Not needed unless volume exceeds R6,000 |
| Docs | https://mopay.co.ls/docs |
| Contact | Follow-up meeting Friday |
| Granola transcript | https://notes.granola.ai/t/cf0635a8-5a03-4316-9568-861d216067c6 |
