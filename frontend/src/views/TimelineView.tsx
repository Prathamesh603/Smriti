import React, { useState, useEffect } from 'react';
import { Filter, RefreshCw, Layers, Calendar, Sparkles } from 'lucide-react';
import { MemoryCard, Memory } from '../components/MemoryCard';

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
      const res = await fetch('http://127.0.0.1:8080/api/list', {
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
    <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      {/* Header & Source Filters */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: '#fff' }}>
            Timeline Stream
          </h2>
          <p style={{ fontSize: '12px', color: '#9ca3af' }}>
            Chronological log of auto-summarized & indexed knowledge
          </p>
        </div>

        <button
          onClick={fetchMemories}
          title="Refresh Stream"
          style={{
            padding: '8px 12px',
            borderRadius: '8px',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'rgba(255, 255, 255, 0.04)',
            color: '#9ca3af',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '12px'
          }}
        >
          <RefreshCw size={14} className={loading ? 'spin' : ''} /> Refresh
        </button>
      </div>

      {/* Filter Chips Bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '24px' }}>
        {sources.map((src) => (
          <button
            key={src.id}
            onClick={() => setSelectedSource(src.id)}
            style={{
              padding: '6px 12px',
              borderRadius: '9999px',
              border: selectedSource === src.id ? '1px solid #f59e0b' : '1px solid rgba(255, 255, 255, 0.08)',
              background: selectedSource === src.id ? 'rgba(245, 158, 11, 0.15)' : 'rgba(255, 255, 255, 0.03)',
              color: selectedSource === src.id ? '#fbbf24' : '#9ca3af',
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
              background: 'rgba(139, 92, 246, 0.2)',
              border: '1px solid rgba(139, 92, 246, 0.4)',
              color: '#a78bfa',
              fontSize: '12px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer'
            }}
            onClick={clearFilterTag}
          >
            Tag: #{activeFilterTag} ✕
          </span>
        )}
      </div>

      {/* Memory Groups */}
      {Object.keys(grouped).map((groupKey) => {
        const groupItems = grouped[groupKey];
        if (groupItems.length === 0) return null;

        return (
          <div key={groupKey} style={{ marginBottom: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px' }}>
              <Calendar size={14} color="#f59e0b" />
              <h3 style={{ fontSize: '13px', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                {groupKey}
              </h3>
              <span style={{ fontSize: '11px', color: '#6b7280', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '10px' }}>
                {groupItems.length}
              </span>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,255,255,0.06)' }} />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {groupItems.map((item) => (
                <MemoryCard
                  key={item.id}
                  memory={item}
                  onTagClick={onTagClick}
                  onViewDetails={onSelectMemory}
                  onDelete={onDeleteMemory}
                />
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
            color: '#9ca3af',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <Sparkles size={36} color="#f59e0b" />
          <h3 style={{ fontSize: '16px', color: '#fff' }}>No memories captured yet</h3>
          <p style={{ fontSize: '13px', maxWidth: '400px', lineHeight: 1.5 }}>
            Save webpages using the Chrome extension or press <kbd style={{ background: 'rgba(255,255,255,0.1)', padding: '2px 6px', borderRadius: '4px' }}>Ctrl + K</kbd> to add your first note!
          </p>
        </div>
      )}
    </div>
  );
};
