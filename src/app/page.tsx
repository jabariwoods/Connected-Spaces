import Link from 'next/link'

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-warm-50 relative overflow-hidden">
      {/* Ambient glow orbs */}
      <div className="ambient-glow w-[600px] h-[600px] bg-warm-amber -top-48 -right-32" />
      <div className="ambient-glow w-[400px] h-[400px] bg-brand-blue bottom-0 -left-32" />

      {/* Hero */}
      <section className="relative z-10 flex-1 flex flex-col">
        <div className="flex-1 flex flex-col justify-center px-6 pt-20 pb-12">
          <div className="max-w-lg mx-auto w-full">
            {/* Brand mark */}
            <div className="animate-fade-up animate-fade-up-1 mb-8">
              <div className="inline-flex items-center gap-3 bg-white/80 backdrop-blur-xl border border-warm-200 rounded-2xl px-4 py-2 shadow-sm">
                <div className="w-9 h-9 bg-warm-amber rounded-xl flex items-center justify-center shadow-sm shadow-warm-amber/20">
                  <span className="text-white font-bold text-sm" style={{ fontFamily: 'var(--font-display)' }}>
                    TC
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-text-primary" style={{ fontFamily: 'var(--font-display)' }}>
                    T Connect
                  </p>
                  <p className="text-[10px] text-text-muted -mt-0.5">Connected Spaces</p>
                </div>
              </div>
            </div>

            {/* Headline */}
            <h1
              className="animate-fade-up animate-fade-up-2 text-5xl md:text-6xl font-bold leading-[1.05] mb-5 text-navy-900"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Your internet
              <br />
              <span className="text-warm-amber">is your income</span>
            </h1>

            <p className="animate-fade-up animate-fade-up-3 text-text-secondary text-lg leading-relaxed mb-10 max-w-md">
              Connect at hotspots across Lesotho. Work, trade, study, and earn — no contracts, just your phone.
            </p>

            {/* CTA */}
            <div className="animate-fade-up animate-fade-up-4 space-y-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2.5 px-8 py-4 bg-warm-amber text-white font-bold rounded-xl hover:bg-amber-600 active:scale-[0.98] transition-all shadow-lg shadow-warm-amber/25 hover:shadow-warm-amber/40"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Get Connected
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>

              <p className="text-xs text-text-muted pt-1">
                Free to check. Pay only if you connect.
              </p>
            </div>
          </div>
        </div>

        {/* Stats row */}
        <div className="relative z-10 px-6 pb-8">
          <div className="max-w-lg mx-auto w-full">
            <div className="bg-white/80 backdrop-blur-xl border border-warm-200 rounded-2xl p-5 shadow-sm animate-fade-up animate-fade-up-5">
              <div className="grid grid-cols-3 divide-x divide-warm-200">
                {[
                  { value: '50+', label: 'Venues' },
                  { value: '2K+', label: 'Daily Users' },
                  { value: '99%', label: 'Uptime' },
                ].map((stat, i) => (
                  <div key={i} className="text-center">
                    <p className="text-lg font-bold text-warm-amber" style={{ fontFamily: 'var(--font-display)' }}>
                      {stat.value}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="relative z-10 px-6 pb-16">
        <div className="max-w-lg mx-auto w-full">
          <div className="bg-white/80 backdrop-blur-xl border border-warm-200 rounded-2xl p-6 shadow-sm">
            <h2
              className="text-sm font-semibold text-text-muted mb-5 uppercase tracking-widest"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              How it works
            </h2>
            <div className="space-y-5">
              {[
                { step: '1', title: 'Join the network', desc: 'Connect to the T Connect WiFi at any venue near you' },
                { step: '2', title: 'Verify with your phone', desc: 'Enter your number, get a code in seconds' },
                { step: '3', title: 'Pick a package & pay', desc: 'From 1 hour to a month. Pay with M-Pesa.' },
                { step: '4', title: "You're online", desc: 'Instant internet. No contracts, no hassle.' },
              ].map((item, i) => (
                <div key={i} className="flex items-start gap-3">
                  <div className="w-8 h-8 bg-warm-amber-light text-warm-amber rounded-xl flex items-center justify-center text-sm font-bold shrink-0 border border-warm-amber-border"
                    style={{ fontFamily: 'var(--font-display)' }}>
                    {item.step}
                  </div>
                  <div className="pt-0.5">
                    <p className="text-sm font-medium text-text-primary">{item.title}</p>
                    <p className="text-xs text-text-muted mt-0.5">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="text-center text-xs text-text-muted mt-6">
            Having trouble? Ask the venue staff for assistance.
          </p>
        </div>
      </section>
    </div>
  )
}