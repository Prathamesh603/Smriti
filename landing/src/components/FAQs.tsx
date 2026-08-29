import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface FAQItem {
  question: string;
  answer: string;
}

export const FAQs: React.FC = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqData: FAQItem[] = [
    {
      question: 'Is my data safe and private with Smriti?',
      answer: 'Yes. Smriti is 100% local-first. All your captured pages, emails, bookmarks, and transcripts are stored inside a SQLite database directory directly on your computer. We have zero servers, collect no personal analytics, and do not track your usage. The database stays yours forever.'
    },
    {
      question: 'Do I need to pay for AI summaries?',
      answer: 'No. Smriti utilizes a Groq API key (which takes 30 seconds to generate on their free tier) to handle summaries and tags locally. Smriti stores your key in your local system environment variables and calls their API directly. You pay nothing.'
    },
    {
      question: 'How does the Model Context Protocol (MCP) integration work?',
      answer: 'Smriti runs a local MCP engine on your machine. When you open an IDE (like Cursor or VS Code) or chat client (like Claude Desktop), they communicate directly with Smriti via standard MCP ports. Smriti acts as a context provider, allowing models to call functions like `memory_search`, `memory_facts`, and `memory_related` directly on your SQLite store.'
    },
    {
      question: 'Which operating systems are supported?',
      answer: 'Currently, Windows 10 and Windows 11 are natively supported via our 62MB installer. macOS and Linux engines are currently in development and will be available soon.'
    },
    {
      question: 'Does the browser extension record everything I read?',
      answer: 'Absolutely not. The Smriti extension is active on demand. It only extracts and indexes page details when you click "Save to Memory" or click "Remember this" in Gmail. Toggles for Twitter bookmarks operate through localized browser storage hooks, giving you full control over what goes into your memory store.'
    }
  ];

  const toggleFAQ = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <section id="faqs" style={{ padding: '96px 0', backgroundColor: 'var(--paper)' }}>
      <div className="wrap" style={{ maxWidth: '780px' }}>
        <div className="kicker" style={{ justifyContent: 'center', textAlign: 'center' }}>
          <span className="num" style={{ margin: '0 auto' }}>FAQ</span>
        </div>
        <h2 style={{ fontSize: 'clamp(28px, 4vw, 42px)', textAlign: 'center', marginBottom: '44px' }}>
          Frequently Asked <span className="italic">Questions</span>
        </h2>

        {/* Accordion Container */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {faqData.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="glass-card"
                style={{
                  borderRadius: '12px',
                  border: '1px solid var(--line-2)',
                  overflow: 'hidden',
                  background: isOpen ? '#fff' : 'rgba(250, 247, 240, 0.45)',
                  boxShadow: isOpen ? '0 10px 24px rgba(60, 50, 25, 0.04)' : 'none',
                  transition: 'all 0.25s ease'
                }}
              >
                {/* Accordion Trigger */}
                <button
                  onClick={() => toggleFAQ(idx)}
                  style={{
                    width: '100%',
                    padding: '20px 24px',
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                    color: 'var(--ink)',
                    fontWeight: 600,
                    fontSize: '15px'
                  }}
                >
                  <span>{item.question}</span>
                  {isOpen ? (
                    <ChevronUp size={18} style={{ color: 'var(--violet)', flexShrink: 0 }} />
                  ) : (
                    <ChevronDown size={18} style={{ color: 'var(--ink-3)', flexShrink: 0 }} />
                  )}
                </button>

                {/* Accordion Content */}
                <div style={{
                  maxHeight: isOpen ? '200px' : '0',
                  opacity: isOpen ? 1 : 0,
                  overflow: 'hidden',
                  transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                  padding: isOpen ? '0 24px 20px 24px' : '0 24px'
                }}>
                  <p style={{
                    fontSize: '13.5px',
                    color: 'var(--ink-2)',
                    lineHeight: 1.6,
                    borderTop: '1px dashed var(--line)',
                    paddingTop: '12px'
                  }}>
                    {item.answer}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
