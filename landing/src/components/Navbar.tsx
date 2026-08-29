import { useEffect, useState } from 'react';

export const Navbar = () => {
  const [onHero, setOnHero] = useState(true);

  useEffect(() => {
    const handleScroll = () => {
      // Switch once the user has scrolled past ~80% of the viewport height
      setOnHero(window.scrollY < window.innerHeight * 0.8);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`glass-nav${onHero ? ' glass-nav--hero' : ''}`}>
      <a className="glass-nav__brand" href="#" aria-label="Smriti home">
        <img src="/assets/blue_logo_png.png" alt="" />
        <span>Smriti</span>
      </a>
      <nav aria-label="Primary navigation">
        {['Features', 'Pricing', 'FAQs'].map(link => <a key={link} href={`#${link.toLowerCase()}`}>{link}</a>)}
      </nav>
    </header>
  );
};
