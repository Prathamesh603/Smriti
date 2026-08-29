import { useState, useEffect } from 'react';
import { Mail, Cpu, MessageSquare, Check, Loader2, Bookmark } from 'lucide-react';

type Tab = 'gmail' | 'x' | 'claude' | 'chatgpt';

const XIcon = ({ size }: { size: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.746l7.73-8.835L1.254 2.25H8.08l4.253 5.622L18.244 2.25zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77z" />
  </svg>
);

/* ── Small Smriti popup badge ── */
const SmritiPopup = ({ label }: { label: string }) => (
  <div style={{
    display: 'inline-flex', alignItems: 'center', gap: 7,
    background: '#0a0a0a', color: '#fff', borderRadius: 99,
    padding: '6px 14px', fontSize: 12, fontWeight: 600,
    boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
    animation: 'fadeUp 0.35s ease-out'
  }}>
    <img src="/assets/blue_logo_png.png" alt="" style={{ width: 16, height: 16, borderRadius: 5 }} />
    {label}
  </div>
);

/* ── Smriti toast notification — black, rounded ── */
const SmritiToast = ({ title, tags }: { title: string; tags: string[] }) => (
  <div style={{
    position: 'absolute', bottom: 20, left: 20, right: 20,
    background: '#0a0a0a', color: '#fff', borderRadius: 14,
    padding: '14px 18px', display: 'flex', alignItems: 'center',
    justifyContent: 'space-between', gap: 16,
    boxShadow: '0 12px 40px rgba(0,0,0,0.22)',
    animation: 'fadeUp 0.3s ease-out', zIndex: 10
  }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
      <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Check size={14} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: 13 }}>Saved to Smriti</div>
        <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div>
      </div>
    </div>
    <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
      {tags.map(t => (
        <span key={t} style={{ fontSize: 10, fontFamily: 'IBM Plex Mono, monospace', background: 'rgba(255,255,255,0.1)', borderRadius: 5, padding: '2px 8px', whiteSpace: 'nowrap' }}>{t}</span>
      ))}
    </div>
  </div>
);

/* ── MacOS-style window chrome ── */
const WindowChrome = ({ url }: { url: string }) => (
  <div style={{ display: 'flex', alignItems: 'center', height: 40, background: '#fafafa', borderBottom: '1px solid #e4e4e7', padding: '0 16px', gap: 16 }}>
    <div style={{ display: 'flex', gap: 6 }}>
      {['#ff5f56','#ffbd2e','#27c93f'].map(c => <div key={c} style={{ width: 11, height: 11, borderRadius: '50%', background: c }} />)}
    </div>
    <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
      <div style={{ background: '#efefef', borderRadius: 6, padding: '3px 14px', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', color: '#71717a', maxWidth: 340, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {url}
      </div>
    </div>
    <div style={{ width: 40 }} />
  </div>
);

export const DemoSection = () => {
  const [tab, setTab] = useState<Tab>('gmail');
  const [gmailState, setGmailState] = useState<'idle'|'saving'|'saved'>('idle');
  const [showGmailToast, setShowGmailToast] = useState(false);
  const [xState, setXState] = useState<'idle'|'saving'|'saved'>('idle');
  const [showXToast, setShowXToast] = useState(false);
  const [claudeText, setClaudeText] = useState('');
  const [claudePhase, setClaudePhase] = useState<'idle'|'typing'|'tool'|'answering'|'done'>('idle');
  const [gptText, setGptText] = useState('');
  const [gptPhase, setGptPhase] = useState<'idle'|'typing'|'tool'|'answering'|'done'>('idle');

  const handleGmailSave = () => {
    if (gmailState !== 'idle') return;
    setGmailState('saving');
    setTimeout(() => { setGmailState('saved'); setShowGmailToast(true); setTimeout(() => setShowGmailToast(false), 4000); }, 1400);
  };

  const handleXSave = () => {
    if (xState !== 'idle') return;
    setXState('saving');
    setTimeout(() => { setXState('saved'); setShowXToast(true); setTimeout(() => setShowXToast(false), 4000); }, 1200);
  };

  useEffect(() => {
    setGmailState('idle'); setShowGmailToast(false);
    setXState('idle'); setShowXToast(false);
    setClaudeText(''); setClaudePhase('idle');
    setGptText(''); setGptPhase('idle');

    if (tab === 'claude') {
      const prompt = 'How do I fix WAL lock contention in SQLite?';
      const answer = 'Based on your bookmarked tweet from @SQLiteOfficial and the Claude session saved 14:02:\n\n1. The FTS5 trigger is creating concurrent writers.\n2. Add busy_timeout = 5000ms to your connection.\n3. Route all writes through a single-writer queue.';
      let i = 0; setClaudePhase('typing');
      const ti = setInterval(() => {
        i++;
        setClaudeText(prompt.slice(0, i));
        if (i >= prompt.length) { clearInterval(ti); setClaudePhase('tool'); setTimeout(() => { setClaudePhase('answering'); let j = 0; const ai = setInterval(() => { j += 2; setClaudeText(answer.slice(0, j)); if (j >= answer.length) { clearInterval(ai); setClaudePhase('done'); } }, 28); }, 1800); }
      }, 45);
      return () => clearInterval(ti);
    }

    if (tab === 'chatgpt') {
      const prompt = 'When does my apartment lease end?';
      const answer = 'From your email thread saved in Smriti (landlord@apartment.com, 9 Mar):\n\nThe landlord accepted the 11-month term. Rent: ₹31,500/month. The lease runs through February next year.';
      let i = 0; setGptPhase('typing');
      const ti = setInterval(() => {
        i++;
        setGptText(prompt.slice(0, i));
        if (i >= prompt.length) { clearInterval(ti); setGptPhase('tool'); setTimeout(() => { setGptPhase('answering'); let j = 0; const ai = setInterval(() => { j += 2; setGptText(answer.slice(0, j)); if (j >= answer.length) { clearInterval(ai); setGptPhase('done'); } }, 32); }, 1600); }
      }, 50);
      return () => clearInterval(ti);
    }
  }, [tab]);

  const tabs = [
    { id: 'gmail' as Tab, label: 'Gmail', icon: <Mail size={14} /> },
    { id: 'x' as Tab, label: 'X / Twitter', icon: <XIcon size={14} /> },
    { id: 'claude' as Tab, label: 'Claude', icon: <Cpu size={14} /> },
    { id: 'chatgpt' as Tab, label: 'ChatGPT', icon: <MessageSquare size={14} /> },
  ];

  const urls: Record<Tab, string> = {
    gmail: 'mail.google.com/mail/u/0',
    x: 'x.com/SQLiteOfficial/status/...',
    claude: 'Claude Desktop • MCP Connected',
    chatgpt: 'chatgpt.com • Smriti Context Active',
  };

  return (
    <section id="features" style={{ background: '#fff', borderTop: '1px solid #e4e4e7', padding: '96px 0' }}>
      <div className="wrap">
        {/* Section header */}
        <div className="kicker rv"><span className="kicker-dot" />INTEGRATIONS</div>
        <h2 className="serif rv" style={{ fontSize: 'clamp(30px, 4vw, 48px)', maxWidth: 560 }}>
          Works everywhere you already are.
        </h2>
        <p className="rv" style={{ fontSize: 15.5, color: '#52525b', marginTop: 14, lineHeight: 1.65, maxWidth: 520 }}>
          Smriti runs locally, hooks into Gmail, X, Claude, and ChatGPT — capturing memories contextually and feeding them to any AI you use.
        </p>

        {/* Tab row */}
        <div className="rv" style={{ display: 'flex', gap: 8, margin: '40px 0 28px', flexWrap: 'wrap' }}>
          {tabs.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              display: 'flex', alignItems: 'center', gap: 7, padding: '8px 18px',
              borderRadius: 99, border: '1.5px solid', cursor: 'pointer', fontWeight: 600, fontSize: 13,
              fontFamily: 'Inter, sans-serif',
              background: tab === t.id ? '#0a0a0a' : 'transparent',
              color: tab === t.id ? '#fff' : '#52525b',
              borderColor: tab === t.id ? '#0a0a0a' : '#e4e4e7',
              transition: 'all 0.18s ease'
            }}>
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>

        {/* Browser window mockup */}
        <div className="rv" style={{
          maxWidth: 860, margin: '0 auto',
          border: '1px solid #e4e4e7', borderRadius: 16,
          overflow: 'hidden', boxShadow: '0 20px 60px rgba(0,0,0,0.06)',
          minHeight: 440, position: 'relative', display: 'flex', flexDirection: 'column',
          background: '#fff'
        }}>
          <WindowChrome url={urls[tab]} />

          <div style={{ flex: 1, padding: 24, position: 'relative', display: 'flex', flexDirection: 'column', gap: 16, minHeight: 380 }}>

            {/* ── GMAIL ── */}
            {tab === 'gmail' && (
              <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: 16 }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', borderBottom: '1px solid #f4f4f5', paddingBottom: 14 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 10, background: '#f4f4f5', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Mail size={18} color="#71717a" />
                  </div>
                  <div>
                    <div style={{ fontWeight: 650, fontSize: 15, color: '#0a0a0a' }}>Re: lease renewal — revised terms</div>
                    <div style={{ fontSize: 12, color: '#71717a', marginTop: 3 }}>From: landlord@apartment.com · 9 Mar</div>
                  </div>
                </div>
                <div style={{ fontSize: 14, color: '#27272a', lineHeight: 1.65, flex: 1 }}>
                  <p>Hi Prathamesh,</p>
                  <p style={{ marginTop: 10 }}>I talked to the owner and we have agreed to the <strong>11-month term</strong> instead of 12 months. The new monthly rent will be <strong>₹31,500</strong> from next month, with the security deposit unchanged.</p>
                  <p style={{ marginTop: 10 }}>Please reply to confirm so we can draft the agreement.</p>
                  <p style={{ marginTop: 14 }}>Best regards,<br />Sharma Estate Manager</p>
                </div>

                {/* Smriti CTA inside email */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: 12, borderTop: '1px solid #f4f4f5' }}>
                  <button onClick={handleGmailSave} disabled={gmailState !== 'idle'} style={{
                    display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px',
                    background: gmailState === 'saved' ? '#18181b' : '#0a0a0a',
                    color: '#fff', border: 'none', borderRadius: 10, cursor: 'pointer',
                    fontSize: 13, fontWeight: 650, fontFamily: 'Inter, sans-serif',
                    transition: 'all 0.25s ease', boxShadow: '0 4px 16px rgba(0,0,0,0.12)'
                  }}>
                    {gmailState === 'idle' && (<><img src="/assets/blue_logo_png.png" alt="" style={{ width: 16, height: 16, borderRadius: 4 }} />Remember this</>)}
                    {gmailState === 'saving' && (<><Loader2 size={15} className="spin" />Saving…</>)}
                    {gmailState === 'saved' && (<><Check size={15} />Saved to Smriti</>)}
                  </button>
                </div>

                {showGmailToast && <SmritiToast title="Lease renewal — ₹31,500/mo, 11 months" tags={['#apartment', '#finance']} />}
              </div>
            )}

            {/* ── X / TWITTER ── */}
            {tab === 'x' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
                <div style={{ border: '1px solid #e4e4e7', borderRadius: 14, padding: 20, position: 'relative' }}>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
                    <div style={{ width: 42, height: 42, borderRadius: '50%', background: '#0a0a0a', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700, fontSize: 16, flexShrink: 0 }}>S</div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>SQLite Official <span style={{ fontWeight: 400, color: '#71717a', fontSize: 13 }}>@SQLiteOfficial · 2h</span></div>
                      <div style={{ fontSize: 12, color: '#71717a' }}>Developer Notice</div>
                    </div>
                  </div>
                  <p style={{ fontSize: 14.5, color: '#0a0a0a', lineHeight: 1.55 }}>
                    PSA: Debugging WAL lock contention? Check your FTS5 triggers. Use <code style={{ background: '#f4f4f5', padding: '1px 6px', borderRadius: 4, fontSize: 13 }}>busy_timeout</code> and a single-writer queue to prevent deadlocks.
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 16, paddingTop: 12, borderTop: '1px solid #f4f4f5', color: '#71717a' }}>
                    <span style={{ fontSize: 13 }}>💬 24</span>
                    <span style={{ fontSize: 13 }}>🔁 112</span>
                    <span style={{ fontSize: 13 }}>❤️ 892</span>
                    <button onClick={handleXSave} disabled={xState !== 'idle'} style={{
                      display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', cursor: 'pointer',
                      fontSize: 12.5, fontWeight: xState === 'saved' ? 700 : 500,
                      color: xState === 'saved' ? '#0a0a0a' : '#71717a',
                      fontFamily: 'Inter, sans-serif', transition: 'all 0.2s'
                    }}>
                      <Bookmark size={15} fill={xState === 'saved' ? '#0a0a0a' : 'none'} color={xState === 'saved' ? '#0a0a0a' : '#71717a'} />
                      {xState === 'idle' && 'Save to Smriti'}
                      {xState === 'saving' && 'Saving…'}
                      {xState === 'saved' && 'Saved in Smriti'}
                    </button>
                  </div>
                </div>

                {xState === 'saved' && (
                  <div style={{ display: 'flex', justifyContent: 'flex-start' }}>
                    <SmritiPopup label="Bookmark indexed in local SQLite" />
                  </div>
                )}
                {showXToast && <SmritiToast title="SQLite WAL lock contention fix — @SQLiteOfficial" tags={['#sqlite', '#db']} />}
              </div>
            )}

            {/* ── CLAUDE ── */}
            {tab === 'claude' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%', fontFamily: 'Inter, sans-serif' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid #f4f4f5', paddingBottom: 12 }}>
                  <div style={{ width: 24, height: 24, borderRadius: 6, background: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 12 }}>C</div>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>Claude 3.5 Sonnet</span>
                  {/* MCP connected pill */}
                  <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, background: '#f4f4f5', borderRadius: 99, padding: '3px 10px' }}>
                    <img src="/assets/blue_logo_png.png" alt="" style={{ width: 13, height: 13, borderRadius: 4 }} />
                    <span style={{ fontSize: 10.5, fontWeight: 650, color: '#0a0a0a' }}>Smriti MCP</span>
                    <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#22c55e' }} />
                  </div>
                </div>

                {/* User bubble */}
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <div style={{ background: '#f4f4f5', padding: '10px 16px', borderRadius: '14px 14px 4px 14px', fontSize: 13.5, maxWidth: '75%' }}>
                    {claudePhase === 'typing'
                      ? <>{claudeText}<span style={{ borderRight: '2px solid #0a0a0a', animation: 'blink 0.8s infinite' }}>&nbsp;</span></>
                      : 'How do I fix WAL lock contention in SQLite?'}
                  </div>
                </div>

                {/* Tool call */}
                {(claudePhase === 'tool' || claudePhase === 'answering' || claudePhase === 'done') && (
                  <div style={{ background: '#fafafa', border: '1px solid #e4e4e7', borderRadius: 10, padding: '10px 14px', animation: 'fadeUp 0.3s ease-out' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Loader2 size={12} className={claudePhase === 'tool' ? 'spin' : ''} color="#52525b" />
                      <span style={{ fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', color: '#52525b', fontWeight: 500 }}>memory_facts(query: "sqlite WAL lock contention")</span>
                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <img src="/assets/blue_logo_png.png" alt="" style={{ width: 13, height: 13, borderRadius: 4 }} />
                        <span style={{ fontSize: 10, fontWeight: 650, color: '#0a0a0a' }}>Smriti</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Answer */}
                {(claudePhase === 'answering' || claudePhase === 'done') && (
                  <div style={{ display: 'flex', gap: 10, animation: 'fadeUp 0.3s ease-out' }}>
                    <div style={{ width: 24, height: 24, borderRadius: 6, background: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 12, flexShrink: 0, marginTop: 2 }}>C</div>
                    <div style={{ fontSize: 13.5, color: '#0a0a0a', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                      {claudePhase === 'answering'
                        ? <>{claudeText}<span style={{ borderRight: '2px solid #0a0a0a', animation: 'blink 0.8s infinite' }}>&nbsp;</span></>
                        : claudeText}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── CHATGPT ── */}
            {tab === 'chatgpt' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, height: '100%', fontFamily: 'Inter, sans-serif' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, borderBottom: '1px solid #f4f4f5', paddingBottom: 12 }}>
                  <div style={{ width: 24, height: 24, borderRadius: '50%', background: '#10a37f', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 12 }}>G</div>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>ChatGPT Plus</span>
                  <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5, background: '#f4f4f5', borderRadius: 99, padding: '3px 10px' }}>
                    <img src="/assets/blue_logo_png.png" alt="" style={{ width: 13, height: 13, borderRadius: 4 }} />
                    <span style={{ fontSize: 10.5, fontWeight: 650, color: '#0a0a0a' }}>Smriti Context</span>
                    <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#22c55e' }} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <div style={{ background: '#f4f4f5', padding: '10px 16px', borderRadius: '14px 14px 4px 14px', fontSize: 13.5, maxWidth: '75%' }}>
                    {gptPhase === 'typing'
                      ? <>{gptText}<span style={{ borderRight: '2px solid #0a0a0a', animation: 'blink 0.8s infinite' }}>&nbsp;</span></>
                      : 'When does my apartment lease end?'}
                  </div>
                </div>

                {(gptPhase === 'tool' || gptPhase === 'answering' || gptPhase === 'done') && (
                  <div style={{ background: '#fafafa', border: '1px solid #e4e4e7', borderRadius: 10, padding: '10px 14px', animation: 'fadeUp 0.3s ease-out' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Loader2 size={12} className={gptPhase === 'tool' ? 'spin' : ''} color="#52525b" />
                      <span style={{ fontSize: 11, fontFamily: 'IBM Plex Mono, monospace', color: '#52525b', fontWeight: 500 }}>memory_search(query: "apartment lease")</span>
                      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 5 }}>
                        <img src="/assets/blue_logo_png.png" alt="" style={{ width: 13, height: 13, borderRadius: 4 }} />
                        <span style={{ fontSize: 10, fontWeight: 650, color: '#0a0a0a' }}>Smriti</span>
                      </div>
                    </div>
                  </div>
                )}

                {(gptPhase === 'answering' || gptPhase === 'done') && (
                  <div style={{ display: 'flex', gap: 10, animation: 'fadeUp 0.3s ease-out' }}>
                    <div style={{ width: 24, height: 24, borderRadius: '50%', background: '#10a37f', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 800, fontSize: 12, flexShrink: 0, marginTop: 2 }}>G</div>
                    <div style={{ fontSize: 13.5, color: '#0a0a0a', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                      {gptPhase === 'answering'
                        ? <>{gptText}<span style={{ borderRight: '2px solid #0a0a0a', animation: 'blink 0.8s infinite' }}>&nbsp;</span></>
                        : gptText}
                    </div>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

        {/* Three feature bullets below */}
        <div className="rv" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 24, marginTop: 56 }}>
          {[
            { n: '01', title: 'Zero cloud leaks', body: 'Everything lives in a local SQLite file on your machine. No accounts, no sync, no telemetry.' },
            { n: '02', title: 'MCP protocol native', body: 'All context queries run over the standardized Model Context Protocol, compatible with any agent.' },
            { n: '03', title: 'Temporal knowledge graph', body: 'Facts are stored with validity windows — ask what was true at any point in time.' },
          ].map(f => (
            <div key={f.n} className="card">
              <div className="mono" style={{ fontSize: 11, color: '#a1a1aa', marginBottom: 12 }}>{f.n}</div>
              <h4 style={{ fontSize: 15, fontWeight: 650, marginBottom: 8 }}>{f.title}</h4>
              <p style={{ fontSize: 13, color: '#52525b', lineHeight: 1.6 }}>{f.body}</p>
            </div>
          ))}
        </div>

        <style>{`@keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>
      </div>
    </section>
  );
};
