import React, { useState, useEffect } from 'react';
import { BarChart3, Database, FileText, Cpu, Zap, Activity } from 'lucide-react';

export const AnalyticsView: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await fetch('http://127.0.0.1:8080/api/stats');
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
        <h2 style={{ fontSize: '20px', fontWeight: 700, fontFamily: 'var(--font-heading)', color: '#fff' }}>
          Cognitive Analytics
        </h2>
        <p style={{ fontSize: '12px', color: '#9ca3af' }}>
          Overview of memory growth, source distribution, and local index status
        </p>
      </div>

      {/* Top Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: 500 }}>Total Memories</span>
            <Database size={18} color="#f59e0b" />
          </div>
          <span style={{ fontSize: '26px', fontWeight: 700, color: '#fff', fontFamily: 'var(--font-heading)' }}>
            {stats?.total_memories || stats?.total || 0}
          </span>
          <span style={{ fontSize: '11px', color: '#34d399', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <Zap size={12} /> Indexed & Searchable
          </span>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: 500 }}>AI Model Engine</span>
            <Cpu size={18} color="#ec4899" />
          </div>
          <span style={{ fontSize: '16px', fontWeight: 700, color: '#fff', fontFamily: 'var(--font-heading)' }}>
            Groq LLaMA 3.3
          </span>
          <span style={{ fontSize: '11px', color: '#9ca3af' }}>
            Auto-summaries & tagging
          </span>
        </div>

        <div className="glass-panel" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '12px', color: '#9ca3af', fontWeight: 500 }}>Search Engine Mode</span>
            <Activity size={18} color="#8b5cf6" />
          </div>
          <span style={{ fontSize: '16px', fontWeight: 700, color: '#a78bfa', fontFamily: 'var(--font-heading)' }}>
            FTS5 Full-Text Search
          </span>
          <span style={{ fontSize: '11px', color: '#9ca3af' }}>
            SQLite Fast Keyword Engine
          </span>
        </div>
      </div>

      {/* Source Breakdown Bar */}
      {stats?.by_source && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginBottom: '20px' }}>
            Memory Distribution by Source
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {Object.entries(stats.by_source).map(([source, count]: any) => (
              <div key={source} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                  <span style={{ color: '#f3f4f6', textTransform: 'capitalize', fontWeight: 500 }}>
                    {source}
                  </span>
                  <span style={{ color: '#9ca3af', fontFamily: 'var(--font-mono)' }}>
                    {count} items
                  </span>
                </div>
                <div style={{ height: '8px', background: 'rgba(255,255,255,0.06)', borderRadius: '4px', overflow: 'hidden' }}>
                  <div 
                    style={{
                      height: '100%',
                      width: `${Math.min(100, ((count as number) / (stats.total || 1)) * 100)}%`,
                      background: 'linear-gradient(90deg, #f59e0b, #ec4899, #8b5cf6)',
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
