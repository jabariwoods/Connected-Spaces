import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Terms & Conditions · T Connect',
}

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-midnight-900 text-white">
      <main className="max-w-2xl mx-auto px-6 py-16">
        <div className="glass-card-dark p-8">
          <h1 
            className="text-2xl font-bold text-warm-amber mb-6 uppercase tracking-wide"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Amohela Liphelo Tsa Tšebetso
          </h1>

          <div className="text-sm text-white/70 leading-relaxed space-y-4" style={{ fontFamily: 'var(--font-body)' }}>
            <p>
              Rea u amohela ho khokelo ea rona ea marang-rang a mahala. Molemong oa hore sechaba sa bo rona se natefeloe ke khokelo ena, latela melao le lipehelo tse latelang:
            </p>

            <div className="space-y-3 mt-6">
              <div>
                <h2 className="text-base font-semibold text-white mb-1">1. Itlhomphe.</h2>
                <p>Sebelisa marang-rang ka boikarabello. Qoba litlolo tsa molao ka marang-rang.</p>
              </div>

              <div>
                <h2 className="text-base font-semibold text-white mb-1">2. Sireletsa mohala oa hau oa thekeng.</h2>
                <p>Polokeho ea mohala oa hau ke boikarabello ba hau. Ha se boikarabello ba T - Connect ha mohala oa hau o lahlehile, o senyehile kapa o hlasetsoe ke likokoanahloko tsa marang-rang.</p>
              </div>

              <div>
                <h2 className="text-base font-semibold text-white mb-1">3. Sebetsa ka toka</h2>
                <p>Khokelo ea marang-rang e ka lekanyetsoa ho latela lebelo la eona kapa nako, molemong oa hore batho bohle ba natefeloe ke tšebeliso ea ona.</p>
              </div>

              <div>
                <h2 className="text-base font-semibold text-white mb-1">4. Lekunutu</h2>
                <p>Litaba tsa khokelo ea marang-rang li bolokoa e le lekunutu lipakeng tsa moreki le T-Connect.</p>
              </div>

              <div>
                <h2 className="text-base font-semibold text-white mb-1">5. Ipapise le Molao</h2>
                <p>Mesebetsi eohle ea marang-rang e tlameha ho latela melao ea tsamaiso ea marang-rang ea Lesotho.</p>
              </div>

              <div>
                <h2 className="text-base font-semibold text-white mb-1">6. Ho fumaneha hoa marang-rang ho ka khaoloa</h2>
                <p>T - Connect e ka khaola kapa ea emisa ho fumaneha hoa marang-rang, ha fela melao le melaoana ea tsamaiso ea marang-rang e sa lateloa.</p>
              </div>
            </div>

            <p className="pt-6">
              Rea leboha ka ho ba karolo ea rona, natefeloa ke khokahano ea mahala ea marang-rang.
            </p>
          </div>
        </div>
      </main>
    </div>
  )
}
