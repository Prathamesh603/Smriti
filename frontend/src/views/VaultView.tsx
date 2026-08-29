import React, { useState, useEffect } from 'react';
import { FolderKanban, Tag as TagIcon, MessageSquare, Globe, Video, Mail, FileText, Code, Sparkles } from 'lucide-react';
import { API_BASE } from '../api';

interface SourceFacet { source: string; count: number }
interface TagFacet { tag: string; count: number }

interface VaultViewProps {
  onTagSelect: (tag: string) => void;
}

const SOURCE_META: Record<string, { label: string; icon: any; color: string }> = {
  chatgpt: { label: 'AI Conversations', icon: MessageSquare, color: 'var(--color-ai)' },
  claude: { label: 'AI Conversations', icon: MessageSquare, color: 'var(--color-ai)' },
  gemini: { label: 'AI Conversations', icon: MessageSquare, color: 'var(--color-ai)' },
  web: { label: 'Web & Articles', icon: Globe, color: 'var(--color-web)' },
  x: { label: 'X / Twitter', icon: Sparkles, color: 'var(--color-social)' },
  youtube: { label: 'Video & Media', icon: Video, color: 'var(--color-media)' },
  email: { label: 'Emails', icon: Mail, color: 'var(--color-mail)' },
  vscode: { label: 'Code Sessions', icon: Code, color: 'var(--color-code)' },
};

function getSourceDetails(source: string) {
  return (
    SOURCE_META[source] || { label: source.toUpperCase(), icon: FileText, color: 'var(--accent)' }
  );
}

export const VaultView: React.FC<VaultViewProps> = ({ onTagSelect }) => {
  const [sources, setSources] = useState<SourceFacet[]>([]);
  const [tags, setTags] = useState<TagFacet[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/api/facets`);
        const data = await res.json();
        // API returns arrays of {source,count} / {tag,count}
        setSources(Array.isArray(data?.sources) ? data.sources : []);
        setTags(Array.isArray(data?.tags) ? data.tags : []);
      } catch {
        setSources([]);
        setTags([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // group sources into categories (chatgpt+claude+gemini -> one card etc.)
  const grouped = new Map<string, { label: string; icon: any; color: string; count: number }>();
  for (const s of sources) {
    const meta = getSourceDetails(s.source);
    const key = `${meta.label}-${meta.color}`;
    const existing = grouped.get(key);
    if (existing) existing.count += s.count;
    else grouped.set(key, { label: meta.label, icon: meta.icon, color: meta.color, count: s.count });
  }
  const cards = [...grouped.entries()].sort((a, b) => b[1].count - a[1].count);

  return (
    <div style={{ padding: '28px 32px', maxWidth: '1080px', margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div style={{ marginBottom: '32px' }}>
        <h2 className="brand-mark" style={{ fontSize: '27px', color: 'var(--text-primary)' }}>
          Knowledge <span className="gradient-text">Vault</span>
        </h2>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Everything you've remembered, organized by where it came from
        </p>
      </div>

      {loading && (
        <p style={{ fontSize: '13px', color: 'var(--text-tertiary)' }}>Loading vault…</p>
      )}

      {/* Source Collections */}
      {!loading && cards.length > 0 && (
        <div style={{ marginBottom: '40px' }}>
          <h3 style={{
            fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)',
            textTransform: 'uppercase', letterSpacing: '0.07em',
            marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '7px'
          }}>
            <FolderKanban size={14} /> Collections
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '14px' }}>
            {cards.map(([key, c]) => {
              const Icon = c.icon;
              return (
                <button
                  key={key}
                  onClick={() => onTagSelect('')}
                  className="glass-panel glass-panel-hover"
                  style={{
                    padding: '18px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '14px',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit'
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '12px',
                      background: `color-mix(in srgb, ${c.color} 14%, transparent)`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: c.color,
                      flexShrink: 0
                    }}
                  >
                    <Icon size={20} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <h4 style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {c.label}
                    </h4>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {c.count.toLocaleString()} memories
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tags */}
      {!loading && tags.length > 0 && (
        <div>
          <h3 style={{
            fontSize: '12px', fontWeight: 600, color: 'var(--text-tertiary)',
            textTransform: 'uppercase', letterSpacing: '0.07em',
            marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '7px'
          }}>
            <TagIcon size={14} /> Topics
          </h3>

          <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {tags.map((t) => (
              <button
                key={t.tag}
                onClick={() => onTagSelect(t.tag)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '9999px',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-card-hover)',
                  color: 'var(--text-secondary)',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--pink-border)';
                  e.currentTarget.style.color = 'var(--pink-strong)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-subtle)';
                  e.currentTarget.style.color = 'var(--text-secondary)';
                }}
              >
                #{t.tag}
                <span style={{
                  fontSize: '10px',
                  background: 'var(--border-subtle)',
                  padding: '1px 6px',
                  borderRadius: '9999px',
                  color: 'var(--text-tertiary)'
                }}>
                  {t.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {!loading && cards.length === 0 && tags.length === 0 && (
        <div className="glass-panel" style={{ padding: '48px', textAlign: 'center' }}>
          <FolderKanban size={28} color="var(--text-tertiary)" />
          <p style={{ marginTop: '12px', fontSize: '13px', color: 'var(--text-secondary)' }}>
            Your vault is empty. Save something with the extension or press ⌘K.
          </p>
        </div>
      )}
    </div>
  );
};
