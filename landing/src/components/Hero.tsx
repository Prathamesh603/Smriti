import { ArrowRight, Download } from 'lucide-react';

export const Hero = () => (
  <section className="hero hero--reference" aria-labelledby="hero-title">
    <div className="hero__image" aria-hidden="true" />
    <div className="hero__veil" aria-hidden="true" />
    <div className="hero__center">
      <h1 id="hero-title" className="hero__title"><span className="hero__title-line">The memory layer for</span><br className="hero__br" />your AI Agent.</h1>
      <a className="hero__download" href="#download"><Download size={17} />Download for Windows</a>
    </div>
    <aside className="download-card" aria-label="Download Smriti for Windows">
      <div className="download-card__glow" aria-hidden="true" />
      <h2>Download for<br />Windows</h2>
      <p>Keep your important context private, searchable, and ready for every AI conversation.</p>
      <a href="#download">Download <ArrowRight size={15} /></a>
    </aside>
    <p className="hero__quote">The context your AI needs,<br />always on your device.</p>
  </section>
);
