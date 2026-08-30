import { Download } from 'lucide-react';

export const CTASection = () => (
  <section id="download" style={{ background: '#0a0a0a', padding: '96px 0' }}>
    <div className="wrap" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 80, alignItems: 'center' }}>
      {/* Left: text */}
      <div>
        <h2 className="serif rv" style={{ fontSize: 'clamp(32px, 5vw, 56px)', color: '#fff', lineHeight: 1.05, marginBottom: 20 }}>
          Your AI finally<br />knows you.
        </h2>
        <p className="rv" style={{ fontSize: 16, color: 'rgba(255,255,255,0.55)', lineHeight: 1.65 }}>
          Download Smriti and connect your local memory to every AI tool you use.
        </p>
      </div>

      {/* Right: CTA buttons */}
      <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <a href="#" className="btn btn-lg" style={{ background: '#fff', color: '#0a0a0a', borderRadius: 12, gap: 10, justifyContent: 'center' }}>
          <Download size={18} />
          Download for Windows
        </a>
        <a href="https://github.com/getsmriti/smriti" className="btn btn-lg" style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', border: '1.5px solid rgba(255,255,255,0.15)', borderRadius: 12, backdropFilter: 'blur(8px)', justifyContent: 'center' }}>
          GitHub
        </a>
      </div>
    </div>
  </section>
);
