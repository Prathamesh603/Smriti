import React, { useState, useEffect } from 'react';
import { Filter, RefreshCw, Layers, Calendar, Sparkles } from 'lucide-react';
import { MemoryCard, Memory } from '../components/MemoryCard';
import { API_BASE } from '../api';

interface TimelineViewProps {
  onTagClick?: (tag: string) => void;
  onSelectMemory?: (id: string) => void;
  onDeleteMemory?: (id: string) => void;
  activeFilterTag?: string | null;
  clearFilterTag?: () => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  onTagClick,
  onSelectMemory,
  onDeleteMemory,
  activeFilterTag,
  clearFilterTag
}) => {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSource, setSelectedSource] = useState<string>('all');

  const sources = [
    { id: 'all', label: 'All Sources' },
    { id: 'chatgpt', label: 'ChatGPT' },
    { id: 'claude', label: 'Claude' },
    { id: 'gemini', label: 'Gemini' },
    { id: 'web', label: 'Web Pages' },
    { id: 'vscode', label: 'VS Code' },
    { id: 'youtube', label: 'YouTube' },
    { id: 'email', label: 'Emails' },
  ];

  const fetchMemories = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: selectedSource,
          time_filter: 'all',
          tags: activeFilterTag ? [activeFilterTag] : undefined,
          limit: 50
        })
      });
      const data = await res.json();
      setMemories(data.memories || []);
    } catch {
      setMemories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMemories();
  }, [selectedSource, activeFilterTag]);

  // Group memories by Date
  const groupMemoriesByDate = (items: Memory[]) => {
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();

    const groups: { [key: string]: Memory[] } = {
      Today: [],
      Yesterday: [],
      'This Week': [],
      Earlier: []
    };

    items.forEach((item) => {
      if (!item.timestamp) {
        groups['Earlier'].push(item);
        return;
      }
      const itemDate = new Date(item.timestamp).toDateString();
      const itemTime = new Date(item.timestamp).getTime();
      const now = Date.now();

      if (itemDate === today) {
        groups['Today'].push(item);
      } else if (itemDate === yesterday) {
        groups['Yesterday'].push(item);
      } else if (now - itemTime < 7 * 86400000) {
        groups['This Week'].push(item);
      } else {
        groups['Earlier'].push(item);
      }
    });

    return groups;
  };

  const grouped = groupMemoriesByDate(memories);

  return (
    <div style={{ padding: '24px 32px 40px', maxWidth: '1060px', margin: '0 auto', width: '100%' }}>
      {/* Header & Source Filters */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h2 className="brand-mark" style={{ fontSize: '27px', color: 'var(--text-primary)' }}>
            Timeline <span className="gradient-text">Stream</span>
          </h2>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Chronological log of everything you've remembered
          </p>
        </div>

        <button
          onClick={fetchMemories}
          title="Refresh Stream"
          style={{
            padding: '8px 14px',
            borderRadius: '9px',
            border: '1px solid var(--border-subtle)',
            background: 'var(--bg-card)',
            color: 'var(--text-secondary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px',
            fontWeight: 500
          }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {/* Filter Chips Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '14px', marginBottom: '20px' }}>
        {sources.map((src) => (
          <button
            key={src.id}
            onClick={() => setSelectedSource(src.id)}
            style={{
              padding: '6px 13px',
              borderRadius: '9999px',
              border: selectedSource === src.id ? '1px solid var(--brand)' : '1px solid var(--border-subtle)',
              background: selectedSource === src.id ? 'color-mix(in srgb, var(--brand) 14%, transparent)' : 'var(--bg-card)',
              color: selectedSource === src.id ? 'var(--brand)' : 'var(--text-secondary)',
              fontSize: '12px',
              fontWeight: selectedSource === src.id ? 600 : 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            {src.label}
          </button>
        ))}

        {activeFilterTag && (
          <span
            style={{
              padding: '4px 10px',
              borderRadius: '9999px',
              background: 'var(--pink-soft)',
              border: '1px solid var(--pink-border)',
              color: 'var(--pink-strong)',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
            onClick={clearFilterTag}
          >
            Tag: #{activeFilterTag} ✕
          </span>
        )}
      </div>

      {/* Memory Groups — date rail on the left, cards on the right */}
      {Object.keys(grouped).map((groupKey) => {
        const groupItems = grouped[groupKey];
        if (groupItems.length === 0) return null;

        return (
          <div key={groupKey} style={{ marginBottom: '28px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <h3 style={{ fontSize: '11.5px', fontWeight: 700, color: 'var(--text-tertiary)', textTransform: 'uppercase', letterSpacing: '0.09em' }}>
                {groupKey}
              </h3>
              <span style={{ fontSize: '10.5px', color: 'var(--text-tertiary)', background: 'var(--bg-card)', border: '1px solid var(--border-subtle)', padding: '1px 8px', borderRadius: '9999px' }}>
                {groupItems.length}
              </span>
              <div style={{ flex: 1, height: '1px', background: 'var(--border-subtle)' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', position: 'relative', paddingLeft: '20px' }}>
              {/* vertical rail */}
              <div style={{
                position: 'absolute', left: '5px', top: '14px', bottom: '14px',
                width: '1px', background: 'var(--border-subtle)'
              }} />
              {groupItems.map((item) => (
                <div key={item.id} style={{ position: 'relative' }}>
                  <span style={{
                    position: 'absolute', left: '-20px', top: '20px',
                    width: '9px', height: '9px', borderRadius: '50%',
                    background: 'var(--accent)', border: '2px solid var(--bg)'
                  }} />
                  <MemoryCard
                    memory={item}
                    onTagClick={onTagClick}
                    onViewDetails={onSelectMemory}
                    onDelete={onDeleteMemory}
                  />
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {memories.length === 0 && !loading && (
        <div
          className="glass-panel"
          style={{
            textAlign: 'center',
            padding: '60px 20px',
            color: 'var(--text-secondary)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <Sparkles size={36} color="var(--pink)" />
          <h3 style={{ fontSize: '16px', color: 'var(--text-primary)' }}>No memories captured yet</h3>
          <p style={{ fontSize: '13px', maxWidth: '400px', lineHeight: 1.5 }}>
            Save webpages using the Chrome extension or press <kbd style={{ background: 'var(--bg-input)', border: '1px solid var(--border-subtle)', padding: '2px 6px', borderRadius: '4px', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>Ctrl + K</kbd> to add your first note!
          </p>
        </div>
      )}
    </div>
  );
};
