import { Download } from 'lucide-react';

export const CTASection = () => (
  <section id="download" style={{ background: '#0a0a0a', padding: '96px 0' }}>
    <div className="wrap" style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto' }}>
      <div className="kicker rv" style={{ justifyContent: 'center', color: 'rgba(255,255,255,0.5)' }}>
        <span style={{ width: 5, height: 5, borderRadius: '50%', background: '#fff', display: 'inline-block' }} />
        GET STARTED
      </div>
      <h2 className="serif rv" style={{ fontSize: 'clamp(32px, 5vw, 56px)', color: '#fff', lineHeight: 1.05, marginTop: 16 }}>
        Your AI finally knows you.
      </h2>
      <p className="rv" style={{ fontSize: 16, color: 'rgba(255,255,255,0.55)', lineHeight: 1.65, marginTop: 20, marginBottom: 36 }}>
        Download Smriti and connect your local memory to every AI tool you use.
      </p>

      <div className="rv" style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap' }}>
        <a href="#" className="btn btn-lg" style={{ background: '#fff', color: '#0a0a0a', borderRadius: 12, gap: 10 }}>
          <Download size={18} />
          Download for Windows
        </a>
        <a href="https://github.com/getsmriti/smriti" className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1.5px solid rgba(255,255,255,0.15)', borderRadius: 12, backdropFilter: 'blur(8px)' }}>
          GitHub
        </a>
      </div>
    </div>
  </section>
);
