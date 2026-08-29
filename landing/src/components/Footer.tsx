export const Footer = () => (
  <footer style={{ background: '#0a0a0a', borderTop: '1px solid rgba(255,255,255,0.06)', padding: '40px 0 28px' }}>
    <div className="wrap" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <img src="/assets/blue_logo_png.png" alt="Smriti" style={{ width: 26, height: 26, borderRadius: 7 }} />
        <span style={{ fontFamily: 'Instrument Serif, Georgia, serif', fontSize: 16, color: '#fff', fontWeight: 400 }}>Smriti</span>
      </div>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
        {['Privacy', 'GitHub', 'Twitter', 'Contact'].map(l => (
          <a key={l} href="#" style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', textDecoration: 'none', transition: 'color 0.15s' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#fff')}
          onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.45)')}
          >{l}</a>
        ))}
      </div>

      <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>
        © {new Date().getFullYear()} Smriti. All rights reserved.
      </p>
    </div>
  </footer>
);
