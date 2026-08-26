import React, { useState, useEffect } from 'react';
import { BarChart3, Database, FileText, Cpu, Zap, Activity } from 'lucide-react';
import { API_BASE } from '../api';

export const AnalyticsView: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/stats`);
      const data = await res.json();
      setStats(data || {});
    } catch {
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    <div style={{ padding: '24px', maxWidth: '1000px', margin: '0 auto', width: '100%' }}>
      {/* Header */}
      <div style={{ marginBottom: '28px' }}>
        <h2 style={{ fontSize: '25px', fontFamily: 'var(--font-heading)', color: 'var(--text-primary)' }}>
          Cognitive Analytics
        </h2>
        <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
          Overview of memory growth, source distribution, and local index status
        </p>
      </div>

      {/* Top Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>Total Memories</span>
            <Database size={18} color="var(--brand)" />
          </div>
          <span style={{ fontSize: '26px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
            {stats?.total_memories || stats?.total || 0}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Zap size={12} /> Indexed & Searchable
          </span>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>AI Model Engine</span>
            <Cpu size={18} color="var(--accent-strong)" />
          </div>
          <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-heading)' }}>
            Groq LLaMA 3.3
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            Auto-summaries & tagging
          </span>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>Search Engine Mode</span>
            <Activity size={18} color="var(--accent-strong)" />
          </div>
          <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--brand-indigo)', fontFamily: 'var(--font-heading)' }}>
            FTS5 Full-Text Search
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
            SQLite Fast Keyword Engine
          </span>
        </div>
      </div>

      {/* Source Breakdown Bar */}
      {stats?.by_source && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '20px' }}>
            Memory Distribution by Source
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {Object.entries(stats.by_source).map(([source, count]: any) => (
              <div key={source} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: 'var(--text-primary)', textTransform: 'capitalize', fontWeight: 500 }}>
                    {source}
                  </span>
                  <span style={{ color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
                    {count} items
                  </span>
                </div>
                <div style={{ height: '8px', background: 'var(--bg-inset)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${Math.min(100, ((count as number) / (stats.total || 1)) * 100)}%`,
                      background: 'var(--accent)',
                      borderRadius: '4px'
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
