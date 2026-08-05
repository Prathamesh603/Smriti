import React, { useState, useEffect } from 'react';
import { Sidebar, ActiveTab } from './components/Sidebar';
import { Header } from './components/Header';
import { MascotWidget, SquirrelState } from './components/MascotWidget';
import { SpotlightModal } from './components/SpotlightModal';
import { TimelineView } from './views/TimelineView';
import { VaultView } from './views/VaultView';
import { AnalyticsView } from './views/AnalyticsView';
import { X, Calendar, Tag as TagIcon, Copy, Trash2, Globe, FileText } from 'lucide-react';
import './App.css';

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('timeline');
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [mascotState, setMascotState] = useState<SquirrelState>('idle');
  const [isConnected, setIsConnected] = useState(false);
  const [totalMemories, setTotalMemories] = useState(0);
  const [activeFilterTag, setActiveFilterTag] = useState<string | null>(null);
  const [selectedMemory, setSelectedMemory] = useState<any | null>(null);

  useEffect(() => {
    checkConnection();
    const interval = setInterval(checkConnection, 10000);
    return () => clearInterval(interval);
  }, []);

  const checkConnection = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8080/api/stats');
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
      const res = await fetch(`http://127.0.0.1:8080/api/memory/${id}`);
      if (res.ok) {
        const data = await res.json();
        setSelectedMemory(data);
        setMascotState('peeking');
      }
    } catch {
      setSelectedMemory(null);
    }
  };

  const handleDeleteMemory = async (id: string) => {
    if (!window.confirm('Delete this memory entry?')) return;
    try {
      const res = await fetch(`http://127.0.0.1:8080/api/memory/${id}`, {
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

  return (
    <div style={{ display: 'flex', width: '100vw', height: '100vh', overflow: 'hidden' }}>
      {/* Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isConnected={isConnected}
        totalMemories={totalMemories}
      />

      {/* Main Content Area */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        {/* Header Bar */}
        <Header
          onOpenSpotlight={() => setIsSpotlightOpen(true)}
          mascotState={mascotState}
        />

        {/* View Router */}
        <main style={{ flex: 1, overflowY: 'auto', background: 'rgba(11, 13, 23, 0.4)' }}>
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

          {activeTab === 'analytics' && <AnalyticsView />}
        </main>
      </div>

      {/* Global Spotlight Search Modal (Ctrl + K) */}
      <SpotlightModal
        isOpen={isSpotlightOpen}
        onClose={() => setIsSpotlightOpen(false)}
        onMemoryStored={() => {
          checkConnection();
          setMascotState('saved');
          setTimeout(() => setMascotState('idle'), 3000);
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
            backgroundColor: 'rgba(0, 0, 0, 0.8)',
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
                <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#fff', marginTop: '8px' }}>
                  {selectedMemory.title || selectedMemory.id}
                </h2>
              </div>
              <button
                onClick={() => setSelectedMemory(null)}
                style={{ background: 'transparent', border: 'none', color: '#9ca3af', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ fontSize: '13px', color: '#f59e0b', background: 'rgba(245, 158, 11, 0.1)', padding: '12px 14px', borderRadius: '10px', border: '1px solid rgba(245, 158, 11, 0.2)' }}>
              <strong>Groq Summary:</strong> {selectedMemory.summary}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', background: 'rgba(0,0,0,0.4)', borderRadius: '10px', padding: '16px', border: '1px solid rgba(255,255,255,0.06)' }}>
              <h4 style={{ fontSize: '12px', color: '#6b7280', textTransform: 'uppercase', marginBottom: '8px' }}>Raw Payload Content:</h4>
              <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '13px', color: '#e5e7eb', fontFamily: 'var(--font-mono)' }}>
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
                  color: '#38bdf8',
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
