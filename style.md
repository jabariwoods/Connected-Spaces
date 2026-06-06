# Connected Spaces — Design Approach

> Based on the [Anthropic Frontend Design Skill](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md)
> Bold, distinctive, production-grade. No generic AI aesthetics.

## Product Context

WiFi hotspot platform for venues in Lesotho. Mobile-first access flow: phone → OTP → package → M-Pesa → connected. Plus admin dashboard for venue management.

Two modes:
- **Customer flow**: public, mobile-first, conversion-focused
- **Admin flow**: operational, data-focused, restrained

## Aesthetic Direction: "Warm Midnight"

Dark mode-first, premium warmth. Think of a golden-hour sunset over a deep indigo sky — warm light cutting through darkness. Connects to "internet as essential infrastructure" and "African premium".

**What makes this unforgettable**: Dark, warm, intentional. Not another white captive portal with blue buttons. Feels like a premium brand, not a utility.

### Tone
Confident, warm, premium. Not playful, not cold. The warmth of a Lesotho sunset. The confidence of reliable infrastructure.

### Differentiation
- Dark mode-first (unusual for captive portals — memorable)
- Warm amber/orange glow on deep midnight backgrounds
- Distinctive typography with character
- Generous whitespace and careful composition
- Glass-morphism cards with subtle backdrop blur
- Ambient glow orbs for atmosphere

## Typography

| Role | Font | Weight | Details |
|------|------|--------|---------|
| Display / Headlines | **Sora** | 700–800 | Distinctive geometric sans with sharp terminals |
| Body / UI text | **Outfit** | 400–500 | Clean, warm, readable at small sizes |
| Mono (OTP, timers, IPs) | **JetBrains Mono** | 500 | Tabular figures for alignment |

Sora is a modern, slightly quirky geometric sans that feels premium without being stuffy. Its distinctive "a" and "t" glyphs give it character at large sizes. Outfit is a warm, rounded sans that pairs naturally with Sora.

Load via: `@import url('https://fonts.googleapis.com/css2?family=Outfit:wght@100..900&family=Sora:wght@100..800&family=JetBrains+Mono:wght@400..700&display=swap');`

## Color System

Dark mode-first, warm accents:

### Core palette

```
--color-midnight-900: #0a0d14     // Deepest background
--color-midnight-800: #111622     // Card/surface bg
--color-midnight-700: #1a2033     // Elevated surfaces
--color-midnight-600: #242b41     // Borders / subtle dividers

--color-warm-amber:  #f59e0b      // Primary accent — CTAs, highlights
--color-warm-gold:   #d97706      // Darker amber — hover states
--color-warm-glow:   #fbbf24      // Bright amber — glows, highlights
--color-warm-light:  #fef3c7      // Light amber — badges, backgrounds

--color-brand-blue:  #3b82f6      // Secondary accent — verification, info
--color-success:     #22c55e      // Connected, paid, active
--color-error:       #ef4444      // Errors, failures
--color-warning:     #f59e0b      // Warnings, coming soon

--color-text-primary:   #f1f5f9   // Main text on dark
--color-text-secondary: #94a3b8   // Supporting text
--color-text-muted:     #475569   // Disabled, placeholders

--color-glass:          rgba(255,255,255,0.04)  // Glass card bg
--color-glass-border:   rgba(255,255,255,0.08)  // Glass card border
--color-glass-hover:    rgba(255,255,255,0.08)  // Glass hover
```

### Usage rules

- Warm amber is the hero accent. CTAs, selected states, active indicators, premium badges.
- Blue leans secondary — used for verifications, info, admin actions.
- Success green is functional only: connected, paid, active session.
- Glass cards (`backdrop-blur-xl`) for customer-facing surfaces.
- Solid midnight cards for admin panels.

## Design Details

### Ambient glow
Large radial gradients placed off-screen create atmosphere. `radial-gradient(circle at 30% 20%, rgba(245,158,11,0.15), transparent 60%)` in backgrounds.

### Cards
- **Customer**: Glass-morphism — `bg-white/5 backdrop-blur-xl border border-white/10 shadow-2xl`
- **Admin**: Solid — `bg-midnight-800 border-midnight-600 shadow-lg`

### Buttons
- **Primary (customer)**: Solid `bg-warm-amber hover:bg-warm-gold text-midnight-900 font-bold` — contrast is important, dark text on amber
- **Primary (admin)**: Solid `bg-brand-blue hover:bg-blue-600 text-white`
- **Secondary**: Glass `bg-white/5 hover:bg-white/10 border border-white/10`

### Inputs
- Dark field `bg-midnight-800 border-midnight-600 focus:border-warm-amber focus:ring-2 focus:ring-warm-amber/30`
- Light text, dark backgrounds

### Progress bars
- Track: `bg-midnight-700`
- Fill: `bg-warm-amber` for active sessions, `bg-success` for connected states

### Motion
- Page load staggered reveals (cards slide up with animation-delay)
- Smooth hover/active transitions (150ms ease-out)
- Pulse effect on active status dots
- No bouncy success animations for payment
- Subtle glow pulse on hover for CTAs

## Layout

### Customer flow
- **Landing**: Full-viewport dark hero with asymmetric composition. Headline left, visual right. Ambient glow. Big bold headline with warm accent.
- **Login/OTP/Packages/Payment**: Dark gradient header with warm glow orb → glass card pulled up with negative margin
- **Success**: Full dark bg with amber glow, center-aligned success state
- **Active session**: Dark bg, glass card with countdown

### Admin flow
- Clean, operational. Solid midnight surfaces.
- White/light top bar (for contrast from customer mode)
- Compact stats cards, tables, straightforward layout

## Copy Voice

Short, outcome-led, locally relevant.

Good patterns:
- "Get connected across Lesotho"
- "Your internet, your income"
- "Choose your access"
- "Pay with M-Pesa"
- "You're online"
- "Extend your session"

Avoid: generic telecom language, long explanations, technical jargon on customer screens.

## What NOT to do

- Don't use white backgrounds for customer flow (dark mode is the differentiator)
- Don't use Inter, Roboto, Arial, or system fonts
- Don't use standard purple gradients (cliché AI aesthetic)
- Don't make symmetrical, centered layouts for the landing
- Don't use generic WiFi-wave imagery
- Don't add decorative animation that delays login/payment
- Don't make admin screens feel like marketing pages
