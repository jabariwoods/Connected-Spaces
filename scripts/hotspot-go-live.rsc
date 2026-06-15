# ──────────────────────────────────────────────────────
# Connected Spaces — Office Go-Live Script
# Run this when the router is at Makoanyane Square
# with Starlink connected to ether1
# ──────────────────────────────────────────────────────

# 1. WAN — Starlink internet (ethernet in ether1)
/ip dhcp-client add interface=ether1 disabled=no

# 2. DHCP Server for clients connected to hotspot
/ip dhcp-server add name=dhcp-hotspot interface=bridgeLocal address-pool=dhcp-hotspot lease-time=10m disabled=no
/ip dhcp-server network add address=192.168.89.0/24 gateway=192.168.89.1 dns-server=8.8.8.8,8.8.4.4
/ip address add address=192.168.89.1/24 interface=bridgeLocal comment="Hotspot gateway"

# 3. Enable Hotspot on the LAN bridge
/ip hotspot add name=hotspot1 interface=bridgeLocal address-pool=dhcp-hotspot profile=hsprof1 disabled=no

# 4. WiFi — "Connected Spaces" SSID
/interface/wireless/security-profiles add name=cs-wifi mode=dynamic-keys authentication-types=wpa2-psk wpa2-pre-shared-key=Connected2026
/interface/wireless set wlan1 ssid="Connected Spaces" security-profile=cs-wifi band=2ghz-onlyn country=south-africa disabled=no

# 5. Verify
/ip dhcp-client print
/ip hotspot print
/interface wireless print
/ping 8.8.8.8
