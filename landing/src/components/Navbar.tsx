export const Navbar = () => (
  <header className="glass-nav">
    <a className="glass-nav__brand" href="#" aria-label="Smriti home">
      <img src="/assets/blue_logo_png.png" alt="" />
      <span>Smriti</span>
    </a>
    <nav aria-label="Primary navigation">
      {['Features', 'Pricing', 'FAQs'].map(link => <a key={link} href={`#${link.toLowerCase()}`}>{link}</a>)}
    </nav>
  </header>
);
