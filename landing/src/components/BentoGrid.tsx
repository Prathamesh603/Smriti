import React from 'react';
import { GitBranch, Activity, Zap, CheckSquare, Layers } from 'lucide-react';

export const BentoGrid: React.FC = () => {
  return (
    <section id="features-bento" style={{ padding: '96px 0', backgroundColor: 'var(--paper)' }}>
      <div className="wrap">
        <div className="kicker">
          <span className="num">UNDER THE HOOD</span>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)' }}>
            Built like a memory, <br />
            <span className="italic">not just a database.</span>
          </h2>
          <span className="rule"></span>
        </div>
        <p className="lede">
          Real memory is associative, fades, and sometimes contradicts itself. Smriti models all of it on top of a highly optimized local SQLite engine.
        </p>

        {/* Grid Container */}
        <div className="bento-container" style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          gap: '20px',
          marginTop: '52px'
        }}>
          
          {/* Box 1: Wide - Temporal Graph */}
          <div className="bento-card bento-wide glass-card" style={{
            gridColumn: 'span 4',
            padding: '30px',
            position: 'relative',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <span className="aside-tag" style={{
              position: 'absolute',
              top: '20px',
              right: '24px',
              fontFamily: 'var(--mono)',
              fontSize: '10px',
              color: 'var(--ink-3)',
              letterSpacing: '0.06em'
            }}>FTS5 + GRAPH + TIME</span>
            <div className="glyph" style={{ color: 'var(--violet)' }}>
              <GitBranch size={28} />
            </div>
            <h4 style={{ fontSize: '18px', fontWeight: 650 }}>A knowledge graph that remembers when</h4>
            <p style={{ fontSize: '13.5px', color: 'var(--ink-2)', lineHeight: 1.6, maxWidth: '580px' }}>
              Facts are stored with validity windows, not overwritten. “Works at A” from March and “works at B” from August both survive. Ask what was true at any specific moment in time.
            </p>
            
            {/* Visual Mini Graph */}
            <div style={{
              marginTop: '12px',
              background: 'rgba(255, 255, 255, 0.4)',
              border: '1px solid var(--line)',
              borderRadius: '10px',
              padding: '16px',
              position: 'relative'
            }}>
              <svg viewBox="0 0 560 80" fill="none" style={{ width: '100%', height: 'auto' }}>
                <line x1="60" y1="40" x2="200" y2="25" stroke="var(--line-2)" strokeWidth="1.5" />
                <line x1="60" y1="40" x2="200" y2="55" stroke="var(--line-2)" strokeWidth="1.5" />
                <line x1="200" y1="25" x2="360" y2="40" stroke="var(--line-2)" strokeDasharray="3 3" />
                <line x1="200" y1="55" x2="360" y2="40" stroke="var(--violet-soft)" strokeWidth="2" />
                <line x1="360" y1="40" x2="500" y2="40" stroke="var(--line-2)" strokeWidth="1.5" />
                
                <circle cx="60" cy="40" r="8" fill="var(--green-soft)" />
                <circle cx="200" cy="25" r="10" fill="var(--violet-soft)" />
                <circle cx="200" cy="55" r="8" fill="#75b7fb" />
                <circle cx="360" cy="40" r="10" fill="#f4a300" />
                <circle cx="500" cy="40" r="7" fill="var(--rose)" />
                
                <text x="280" y="20" fontFamily="var(--mono)" fontSize="9" fill="var(--rose-deep)" textAnchor="middle">ended 12 Mar ↑</text>
                <text x="280" y="72" fontFamily="var(--mono)" fontSize="9" fill="var(--violet-deep)" textAnchor="middle">works_at • since 12 Mar</text>
              </svg>
            </div>
          </div>

          {/* Box 2: Tall - Forgetting Curve */}
          <div className="bento-card bento-tall glass-card" style={{
            gridColumn: 'span 2',
            gridRow: 'span 2',
            padding: '30px',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <span className="aside-tag" style={{
              position: 'absolute',
              top: '20px',
              right: '24px',
              fontFamily: 'var(--mono)',
              fontSize: '10px',
              color: 'var(--ink-3)'
            }}>EBBINGHAUS</span>
            <div className="glyph" style={{ color: 'var(--rose-deep)' }}>
              <Activity size={28} />
            </div>
            <h4 style={{ fontSize: '18px', fontWeight: 650 }}>Forgets the way you do</h4>
            <p style={{ fontSize: '13.5px', color: 'var(--ink-2)', lineHeight: 1.6 }}>
              Memories decay on a mathematical forgetting curve. Trivial items fade in days, while important ones linger for months. Query recall automatically strengthens them.
            </p>
            <p style={{ fontSize: '13px', color: 'var(--ink-3)', marginTop: '8px' }}>
              A local rating tells you why context surfaced:
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '12px' }}>
              <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: '6px', padding: '6px 12px', fontSize: '11px', fontFamily: 'var(--mono)', display: 'flex', justifyContent: 'space-between' }}>
                <span>★ 9.3 • recalled ×6</span>
                <span style={{ color: 'var(--green)' }}>Strengthened</span>
              </div>
              <div style={{ background: '#fff', border: '1px solid var(--line)', borderRadius: '6px', padding: '6px 12px', fontSize: '11px', fontFamily: 'var(--mono)', display: 'flex', justifyContent: 'space-between' }}>
                <span>★ 4.1 • fading</span>
                <span style={{ color: 'var(--ink-3)' }}>Decaying</span>
              </div>
            </div>
          </div>

          {/* Box 3: Mid - MCP Native */}
          <div className="bento-card glass-card" style={{
            gridColumn: 'span 3',
            padding: '30px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}>
            <div className="glyph" style={{ color: 'var(--violet)' }}>
              <Layers size={28} />
            </div>
            <h4 style={{ fontSize: '17px', fontWeight: 650 }}>Model Context Protocol Native</h4>
            <p style={{ fontSize: '13.2px', color: 'var(--ink-2)', lineHeight: 1.55 }}>
              Smriti acts as an MCP server out of the box. Your agents don't receive dumb pastes—they search via native protocol tool calls: <code>memory_search</code>, <code>memory_facts</code>, and <code>memory_related</code>.
            </p>
          </div>

          {/* Box 4: Mid - Groq LLM */}
          <div className="bento-card glass-card" style={{
            gridColumn: 'span 3',
            padding: '30px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px'
          }}>
            <div className="glyph" style={{ color: 'var(--violet)' }}>
              <Zap size={28} />
            </div>
            <h4 style={{ fontSize: '17px', fontWeight: 650 }}>Summaries in 1.8 seconds</h4>
            <p style={{ fontSize: '13.2px', color: 'var(--ink-2)', lineHeight: 1.55 }}>
              Captures are summarized and indexed locally by a Llama model via Groq's free API tier. Your API key is stored securely in your local environment, and your contents never leave your machine.
            </p>
          </div>

          {/* Box 5: Wide - Agent Auto Configuration */}
          <div className="bento-card bento-wide glass-card" style={{
            gridColumn: 'span 6',
            padding: '30px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--green-soft)' }}>
              <CheckSquare size={24} />
              <h4 style={{ fontSize: '18px', fontWeight: 650, color: 'var(--ink)' }}>Wire memory into every IDE and client</h4>
            </div>
            <p style={{ fontSize: '13.5px', color: 'var(--ink-2)', lineHeight: 1.6 }}>
              Smriti automatically scans your file system, detects your installed editor clients, and configures MCP server settings with a single checkbox click.
            </p>
            
            {/* Agent Pills */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
              gap: '12px',
              marginTop: '8px'
            }}>
              {[
                'Claude Desktop', 'Cursor IDE', 'VS Code Copilot', 
                'Claude Code CLI', 'Cline Developer', 'Windsurf Editor', 
                'Gemini CLI'
              ].map((agent, i) => (
                <div key={i} style={{
                  background: 'rgba(255, 255, 255, 0.5)',
                  border: '1px solid var(--line)',
                  borderRadius: '10px',
                  padding: '10px 16px',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}>
                  <span style={{ color: 'var(--green)', fontWeight: 'bold' }}>✓</span>
                  {agent}
                </div>
              ))}
              <div style={{
                background: 'rgba(109, 78, 227, 0.04)',
                border: '1px dashed var(--violet-soft)',
                borderRadius: '10px',
                padding: '10px 16px',
                fontSize: '12.5px',
                fontWeight: 600,
                color: 'var(--violet-deep)',
                textAlign: 'center'
              }}>
                + Any MCP Client
              </div>
            </div>
          </div>
          
        </div>
      </div>

      <style>{`
        @media (max-width: 900px) {
          .bento-container {
            grid-template-columns: 1fr !important;
          }
          .bento-card {
            grid-column: span 1 !important;
            grid-row: auto !important;
          }
        }
      `}</style>
    </section>
  );
};
