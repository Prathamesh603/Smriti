import React, { useState, useEffect } from 'react';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { Header } from './components/Header';
import { SpotlightModal } from './components/SpotlightModal';
import { SetupWizard } from './components/SetupWizard';
import { TimelineView } from './views/TimelineView';
import { VaultView } from './views/VaultView';
import { GraphView } from './views/GraphView';
import { AnalyticsView } from './views/AnalyticsView';
import { SettingsView } from './views/SettingsView';
import { X, Calendar, Tag as TagIcon, Copy, Trash2, Globe, FileText } from 'lucide-react';
import { API_BASE } from './api';
import './App.css';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('timeline');
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [totalMemories, setTotalMemories] = useState(0);
  const [activeFilterTag, setActiveFilterTag] = useState<string | null>(null);
  const [selectedMemory, setSelectedMemory] = useState<any | null>(null);
  // null = still probing the backend; true = first-run wizard
  const [setupNeeded, setSetupNeeded] = useState<boolean | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    (localStorage.getItem('smriti-theme') as 'light' | 'dark') || 'light'
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('smriti-theme', theme);
  }, [theme]);

  useEffect(() => {
    checkConnection();
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, []);

  // First-run detection: the desktop sidecar takes a few seconds to boot,
  // so probe a handful of times before deciding the wizard isn't needed.
  useEffect(() => {
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const probe = () => {
      fetch(`${API_BASE}/api/setup/status`)
        .then((r) => r.json())
        .then((s) => setSetupNeeded(!s.has_api_key))
        .catch(() => {
          tries += 1;
          if (tries < 8) timer = setTimeout(probe, 1000);
          else setSetupNeeded(false);
        });
    };
    probe();
    return () => clearTimeout(timer);
  }, []);

  const checkConnection = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/stats`);
      if (res.ok) {
        const data = await res.json();
        setIsConnected(true);
        setTotalMemories(data.total || data.total_memories || 0);
      } else {
        setIsConnected(false);
      }
    } catch {
      setIsConnected(false);
    }
  };

  const handleFetchMemoryDetails = async (id: string) => {
    try {
      const res = await fetch(`${API_BASE}/api/memory/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedMemory(data);
      }
    } catch {
      setSelectedMemory(null);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    if (!window.confirm('Delete this memory entry?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/memory/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        checkConnection();
        if (selectedMemory?.id === id) setSelectedMemory(null);
      }
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  // First-run: show the setup wizard instead of the app shell.
  if (setupNeeded) {
    return <SetupWizard onDone={() => setSetupNeeded(false)} />;
  }

  return (
    <div style={{ display: 'flex', gap: '10px', width: '100%', height: '100vh', padding: '10px', overflow: 'hidden' }}>
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isConnected={isConnected}
        totalMemories={totalMemories}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenSpotlight={() => setIsSpotlightOpen(true)}
      />

      {/* Main Content Area */}
      <div style={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        height: '100%',
        overflow: 'hidden'
      }}>
        {/* Header Bar */}
        <Header
          onOpenSpotlight={() => setIsSpotlightOpen(true)}
        />

        {/* View Router */}
        <main className="dot-grid" style={{ flex: 1, minWidth: 0, overflowY: 'auto', border: '1px solid var(--border-subtle)', borderRadius: '12px', background: 'transparent' }}>
          {activeTab === 'timeline' && (
            <TimelineView
              activeFilterTag={activeFilterTag}
              clearFilterTag={() => setActiveFilterTag(null)}
              onTagClick={(tag) => {
                setActiveFilterTag(tag);
                setActiveTab('timeline');
              }}
              onSelectMemory={handleFetchMemoryDetails}
              onDeleteMemory={handleDeleteMemory}
            />
          )}

          {activeTab === 'vault' && (
            <VaultView
              onTagSelect={(tag) => {
                setActiveFilterTag(tag);
                setActiveTab('timeline');
              }}
            />
          )}

          {activeTab === 'graph' && (
            <GraphView onSelectMemory={handleFetchMemoryDetails} />
          )}

          {activeTab === 'analytics' && <AnalyticsView />}

          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Global Spotlight Search Modal (Ctrl + K) */}
      <SpotlightModal
        isOpen={isSpotlightOpen}
        onClose={() => setIsSpotlightOpen(false)}
        onMemoryStored={() => {
          checkConnection();
        }}
        onSelectMemory={handleFetchMemoryDetails}
      />

      {/* Full Memory Payload Modal */}
      {selectedMemory && (
        <div
          onClick={() => setSelectedMemory(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'var(--backdrop)',
            backdropFilter: 'blur(16px)',
            zIndex: 10000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel anim-fade-in"
            style={{
              width: '100%',
              maxWidth: '750px',
              maxHeight: '85vh',
              display: 'flex',
              flexDirection: 'column',
              padding: '24px',
              gap: '16px',
              overflow: 'hidden'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <span className={`source-pill source-${selectedMemory.source?.toLowerCase()}`}>
                  {selectedMemory.source}
                </span>
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-primary)', marginTop: '8px' }}>
                  {selectedMemory.title || selectedMemory.id}
                </h2>
              </div>
              <button
                onClick={() => setSelectedMemory(null)}
                style={{ background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '13px', color: 'var(--accent-strong)', background: 'var(--accent-soft)', padding: '12px 14px', borderRadius: '10px', border: '1px solid var(--accent-border)' }}>
              <strong>Summary:</strong> {selectedMemory.summary}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', background: 'var(--bg-inset)', borderRadius: '10px', padding: '16px', border: '1px solid var(--border-subtle)' }}>
              <h4 style={{ fontSize: '12px', color: 'var(--text-tertiary)', textTransform: 'uppercase', marginBottom: '8px' }}>Raw Payload Content:</h4>
              <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '13px', color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                {selectedMemory.raw_data?.content || JSON.stringify(selectedMemory.raw_data, null, 2)}
              </pre>
            </div>

            {selectedMemory.metadata?.url && (
              <a
                href={selectedMemory.metadata.url}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: 'var(--accent-strong)',
                  fontSize: '13px',
                  textDecoration: 'none'
                }}
              >
                <Globe size={14} /> Open Original Source: {selectedMemory.metadata.url}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
