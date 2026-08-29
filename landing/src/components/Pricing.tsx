import React, { useState } from 'react';
import { Check, Info } from 'lucide-react';

export const Pricing: React.FC = () => {
  const [billingPeriod, setBillingPeriod] = useState<'monthly' | 'yearly'>('monthly');

  return (
    <section id="pricing" style={{ padding: '96px 0', backgroundColor: 'var(--paper-2)', borderBottom: '1px solid var(--line)' }}>
      <div className="wrap">
        <div className="kicker">
          <span className="num">PRICING</span>
          <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)' }}>
            Simple pricing. <span className="italic">Local-first values.</span>
          </h2>
          <span className="rule"></span>
        </div>
        <p className="lede">
          Your data is yours. Smriti is free while we build. Once we launch premium features, everything on your disk stays fully functional, forever.
        </p>

        {/* Billing Toggle */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '12px',
          margin: '48px 0 36px'
        }}>
          <span style={{ fontSize: '14px', fontWeight: 600, color: billingPeriod === 'monthly' ? 'var(--ink)' : 'var(--ink-3)' }}>Billed Monthly</span>
          <button
            onClick={() => setBillingPeriod(billingPeriod === 'monthly' ? 'yearly' : 'monthly')}
            style={{
              width: '54px',
              height: '30px',
              borderRadius: '99px',
              backgroundColor: 'var(--violet)',
              border: 'none',
              cursor: 'pointer',
              position: 'relative',
              padding: '3px',
              transition: 'all 0.3s ease'
            }}
          >
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: '#fff',
              position: 'absolute',
              top: '3px',
              left: billingPeriod === 'monthly' ? '3px' : '27px',
              transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
              boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
            }} />
          </button>
          <span style={{ fontSize: '14px', fontWeight: 600, color: billingPeriod === 'yearly' ? 'var(--ink)' : 'var(--ink-3)' }}>Billed Yearly</span>
          <span style={{
            fontSize: '11px',
            fontWeight: 700,
            color: 'var(--rose-deep)',
            backgroundColor: 'rgba(236, 72, 153, 0.1)',
            padding: '2px 8px',
            borderRadius: '99px',
            marginLeft: '4px'
          }}>Save 20%</span>
        </div>

        {/* Pricing Cards Container */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '30px',
          maxWidth: '820px',
          margin: '0 auto'
        }} className="pricing-grid">
          
          {/* Card 1: Smriti Free */}
          <div className="glass-card" style={{
            padding: '36px',
            background: 'rgba(250, 247, 240, 0.65)',
            border: '1px solid var(--line-2)',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '30px'
          }}>
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: 700 }}>Smriti Free</h3>
              <p style={{ fontSize: '13px', color: 'var(--ink-3)', marginTop: '4px' }}>Essential local memory for developers</p>
              
              <div style={{ margin: '24px 0 16px' }}>
                <span style={{ fontSize: '44px', fontWeight: 700, color: 'var(--ink)' }}>$0</span>
                <span style={{ fontSize: '14px', color: 'var(--ink-3)' }}> / forever</span>
              </div>

              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px', padding: 0 }}>
                {[
                  '100 AI summaries & tags per week',
                  'Local SQLite storage & schema access',
                  'Interactive local graph visualizer',
                  'Chrome and Firefox extension support',
                  'Full Model Context Protocol (MCP) support'
                ].map((feat, idx) => (
                  <li key={idx} style={{ display: 'flex', gap: '10px', fontSize: '13.5px', color: 'var(--ink-2)', alignItems: 'flex-start' }}>
                    <Check size={16} style={{ color: 'var(--green-soft)', marginTop: '2px', flexShrink: 0 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <a href="#download" className="btn btn-ghost" style={{
              width: '100%',
              borderRadius: '8px',
              padding: '12px',
              fontWeight: 650
            }}>
              Download Engine
            </a>
          </div>

          {/* Card 2: Smriti Pro */}
          <div className="glass-card" style={{
            padding: '36px',
            background: '#fff',
            border: '2px solid var(--violet-soft)',
            boxShadow: '0 20px 48px rgba(109, 78, 227, 0.08)',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '30px',
            position: 'relative'
          }}>
            {/* Pop tag */}
            <span style={{
              position: 'absolute',
              top: '-14px',
              right: '24px',
              background: 'var(--violet)',
              color: '#fff',
              fontSize: '11px',
              fontWeight: 700,
              padding: '4px 12px',
              borderRadius: '99px',
              boxShadow: '0 4px 10px rgba(109, 78, 227, 0.2)'
            }}>RECOMMENDED</span>

            <div>
              <h3 style={{ fontSize: '20px', fontWeight: 700 }}>Smriti Pro</h3>
              <p style={{ fontSize: '13px', color: 'var(--ink-3)', marginTop: '4px' }}>Infinite memory and deeper local sync</p>
              
              <div style={{ margin: '24px 0 16px' }}>
                <span style={{ fontSize: '44px', fontWeight: 700, color: 'var(--ink)' }}>
                  {billingPeriod === 'monthly' ? '$10' : '$8'}
                </span>
                <span style={{ fontSize: '14px', color: 'var(--ink-3)' }}> / month</span>
              </div>

              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px', padding: 0 }}>
                <li style={{ display: 'flex', gap: '10px', fontSize: '13.5px', color: 'var(--ink)', fontWeight: 600, alignItems: 'flex-start' }}>
                  <Check size={16} style={{ color: 'var(--violet)', marginTop: '2px', flexShrink: 0 }} />
                  <span>Everything in Smriti Free</span>
                </li>
                {[
                  'Unlimited summaries & automatic tagging',
                  'Priority local background file system indexing',
                  'Automated Gmail & X (Twitter) background sync',
                  'High-fidelity PDF and DOCX parser engine',
                  'Encrypted local backup & optional graph sync'
                ].map((feat, idx) => (
                  <li key={idx} style={{ display: 'flex', gap: '10px', fontSize: '13.5px', color: 'var(--ink-2)', alignItems: 'flex-start' }}>
                    <Check size={16} style={{ color: 'var(--violet-soft)', marginTop: '2px', flexShrink: 0 }} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <a href="#download" className="btn btn-solid" style={{
              width: '100%',
              borderRadius: '8px',
              padding: '12px',
              fontWeight: 650,
              boxShadow: '0 8px 24px rgba(109, 78, 227, 0.2)'
            }}>
              Get Smriti Pro
            </a>
          </div>

        </div>

        {/* Small key info footer */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          marginTop: '36px',
          color: 'var(--ink-3)',
          fontSize: '12px'
        }}>
          <Info size={14} />
          <span>Local keys: Smriti never reads or routes your keys through external APIs. Everything is direct.</span>
        </div>
      </div>

      <style>{`
        @media (max-width: 768px) {
          .pricing-grid {
            grid-template-columns: 1fr !important;
            gap: 24px !important;
          }
        }
      `}</style>
    </section>
  );
};
