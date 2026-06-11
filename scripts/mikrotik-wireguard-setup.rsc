# MikroTik RouterOS WireGuard Client Configuration
# For: T Connect Office Router (hAP ax² / hAP ac²)
# RouterOS Version: v7+
# Apply via: WinBox → Terminal, WebFig → Terminal, or SSH
#
# This config makes the MikroTik a WireGuard client connected to
# the VPS (Machache, 10.0.0.1) — required for reliable API communication
# when the router is behind NAT/CGNAT.
#
# Generated: June 9, 2026
# VPS Public Key: mxNnWjGH5C9rgDhMCcO2PLMZVNagbGMWqe7pbRRsZgM=
# Router WireGuard IP: 10.0.0.2/24
# Router Private Key: (stored securely — see notes)

# ──────────────────────────────────────────────
# STEP 1: Enable WireGuard package (if RouterOS < v7.1)
# RouterOS v7+ has WireGuard built-in. No package install needed.
# For RouterOS v6, upgrade to v7 first.

# ──────────────────────────────────────────────
# STEP 2: Add WireGuard interface
#   private-key is read from environment variable WIREGUARD_PRIVATE_KEY
#   Set via: :env WIREGUARD_PRIVATE_KEY "your-key-here"
/interface/wireguard
add name=wg-vps mtu=1420 private-key=\$WIREGUARD_PRIVATE_KEY listen-port=51820

# ──────────────────────────────────────────────
# STEP 3: Assign IP address to WireGuard interface
/ip/address
add address=10.0.0.2/24 interface=wg-vps comment="WireGuard tunnel to VPS"

# ──────────────────────────────────────────────
# STEP 4: Add peer pointing to VPS
/interface/wireguard/peers
add interface=wg-vps \
    public-key="mxNnWjGH5C9rgDhMCcO2PLMZVNagbGMWqe7pbRRsZgM=" \
    endpoint-address=102.211.186.57 \
    endpoint-port=51820 \
    allowed-address=10.0.0.0/24 \
    persistent-keepalive=25s \
    comment="VPS Machache (WireGuard hub)"

# ──────────────────────────────────────────────
# STEP 5: Add firewall rule to allow WireGuard traffic
/ip/firewall/filter
add chain=input protocol=udp dst-port=51820 in-interface=ether1 \
    comment="Allow WireGuard from WAN" disabled=no

# ──────────────────────────────────────────────
# STEP 6: Verify configuration
# Run these commands to check:
# /interface/wireguard/print detail
# /interface/wireguard/peers/print detail
# /ip/address/print where interface=wg-vps
# /ping 10.0.0.1 (should succeed once tunnel is up)

# ──────────────────────────────────────────────
# TROUBLESHOOTING
#
# If firewall blocks WireGuard:
#   /ip/firewall/filter print where comment~"WireGuard"
#
# If peer doesn't handshake:
#   Check endpoint reachability: /ping 102.211.186.57 count=3
#   Check UDP port: /tool/speed-test (can't check UDP directly,
#   but if ping to VPS works, try restarting WireGuard)
#   /interface/wireguard/peers/enable [find comment="VPS Machache"]
#
# If NAT is too aggressive (handshake breaks after idle):
#   Lower persistent-keepalive to 15s instead of 25s
#   /interface/wireguard/peers/set [find comment="VPS Machache"] \
#       persistent-keepalive=15s
#
# If you need to change the router's WireGuard IP (if another
# router already uses 10.0.0.2):
#   1. /ip/address/remove [find address="10.0.0.2/24"]
#   2. /ip/address add address=10.0.0.X/24 interface=wg-vps
#   3. On VPS: sudo wg set wg0 peer <ROUTER_PUBKEY> allowed-ips 10.0.0.X/32
#   4. Save VPS config: sudo wg-quick save wg0
