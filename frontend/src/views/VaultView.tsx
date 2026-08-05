import React, { useState, useEffect } from 'react';
import { FolderKanban, Tag as TagIcon, Sparkles, MessageSquare, Globe, Video, Mail, FileText, Code } from 'lucide-react';

interface VaultViewProps {
  onTagSelect: (tag: string) => void;
}

export const VaultView: React.FC<VaultViewProps> = ({ onTagSelect }) => {
  const [facets, setFacets] = useState<{ sources: { [key: string]: number }; tags: { [key: string]: number } }>({
    sources: {},
    tags: {}
  });
  const [loading, setLoading] = useState(true);

  const fetchFacets = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8080/api/facets');
      const data = await res.json();
      setFacets(data || { sources: {}, tags: {} });
    } catch {
      setFacets({ sources: {}, tags: {} });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFacets();
  }, []);

  const getSourceDetails = (source: string) => {
    const s = source.toLowerCase();
    if (s.includes('chatgpt') || s.includes('claude') || s.includes('gemini')) {
      return { label: 'AI Conversations', icon: MessageSquare, color: '#10b981', gradient: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(6,182,212,0.1))' };
    }
    if (s.includes('web')) {
      return { label: 'Web Bookmarks & Articles', icon: Globe, color: '#6366f1', gradient: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(139,92,246,0.1))' };
    }
    if (s.includes('vscode')) {
      return { label: 'VS Code & Tech Sessions', icon: Code, color: '#eab308', gradient: 'linear-gradient(135deg, rgba(234,179,8,0.2), rgba(245,158,11,0.1))' };
    }
    if (s.includes('youtube')) {
      return { label: 'YouTube & Media Transcripts', icon: Video, color: '#ef4444', gradient: 'linear-gradient(135deg, rgba(239,68,68,0.2), rgba(236,72,153,0.1))' };
    }
    if (s.includes('email')) {
      return { label: 'Emails & Communications', icon: Mail, color: '#ec4899', gradient: 'linear-gradient(135deg, rgba(236,72,153,0.2), rgba(139,92,246,0.1))' };
    }
    return { label: `${source.toUpperCase()} Collection`, icon: FileText, color: '#a78bfa', gradient: 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(99,102,241,0.1))' };
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: '#fff' }}>
          Knowledge Vault
        </h2>
        <p style={{ fontSize: '12px', color: '#9ca3af' }}>
          Organized by source categories and semantic tag clusters
        </p>
      </div>

      {/* Source Category Grid */}
      <div style={{ marginBottom: '36px' }}>
        <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#f3f4f6', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FolderKanban size={16} color="#f59e0b" /> Source Collections
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
          {Object.entries(facets.sources).map(([srcName, count]) => {
            const details = getSourceDetails(srcName);
            const Icon = details.icon;

            return (
              <div
                key={srcName}
                className="glass-panel glass-panel-hover"
                style={{
                  padding: '20px',
                  background: details.gradient,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  cursor: 'pointer'
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: 'rgba(0, 0, 0, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: details.color,
                    border: `1px solid ${details.color}40`
                  }}
                >
                  <Icon size={22} />
                </div>

                <div>
                  <h4 style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginBottom: '2px' }}>
                    {details.label}
                  </h4>
                  <span style={{ fontSize: '12px', color: '#9ca3af' }}>
                    {count} memories stored
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tag Cloud Matrix */}
      <div>
        <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#f3f4f6', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <TagIcon size={16} color="#ec4899" /> Semantic Tag Matrix
        </h3>

        <div 
          className="glass-panel"
          style={{ padding: '24px', display: 'flex', flexWrap: 'wrap', gap: '10px' }}
        >
          {Object.entries(facets.tags).map(([tagName, count]) => (
            <button
              key={tagName}
              onClick={() => onTagSelect(tagName)}
              style={{
                padding: '6px 12px',
                borderRadius: '8px',
                border: '1px solid rgba(139, 92, 246, 0.25)',
                background: 'rgba(139, 92, 246, 0.1)',
                color: '#a78bfa',
                fontSize: '12px',
                fontFamily: 'var(--font-mono)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.2s ease'
              }}
            >
              #{tagName}
              <span 
                style={{
                  fontSize: '10px',
                  background: 'rgba(0,0,0,0.4)',
                  padding: '1px 6px',
                  borderRadius: '9999px',
                  color: '#d1d5db'
                }}
              >
                {count}
              </span>
            </button>
          ))}

          {Object.keys(facets.tags).length === 0 && !loading && (
            <span style={{ fontSize: '13px', color: '#6b7280' }}>
              No tag facets found yet. Tags are auto-generated when saving memories!
            </span>
          )}
        </div>
      </div>
    </div>
  );
};
