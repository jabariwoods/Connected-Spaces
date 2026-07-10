# ──────────────────────────────────────────────────────
# Connected Spaces — Hotspot Walled Garden + Splash
# Run after hotspot-go-live.rsc
# ──────────────────────────────────────────────────────

# 1. Hotspot profile — redirect to web app login
/ip hotspot profile set [find] \
  login-by=https \
  http-proxy=0.0.0.0 \
  ssl-certificate=none \
  hotspot-address=0.0.0.0 \
  redirect-url=https://connectedspaces.africa/login

# 2. Walled garden — let splash/login through before auth
/ip hotspot walled-garden add \
  dst-host=connectedspaces.africa \
  action=accept \
  comment="Web app splash + login"

/ip hotspot walled-garden add \
  dst-host=*.africa \
  action=accept \
  comment="DNS lookups"

/ip hotspot walled-garden add \
  dst-host=8.8.8.8 \
  port=53 \
  protocol=tcp \
  action=accept \
  comment="Google DNS TCP"

/ip hotspot walled-garden add \
  dst-host=8.8.8.8 \
  port=53 \
  protocol=udp \
  action=accept \
  comment="Google DNS UDP"

# 3. Reapply hotspot to pick up new config
/ip hotspot set [find] disabled=yes
/ip hotspot set [find] disabled=no

# 4. Verify
/ip hotspot profile print
/ip hotspot walled-garden print
