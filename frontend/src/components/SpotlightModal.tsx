import React, { useState, useEffect, useRef } from 'react';
import { Search, Link as LinkIcon, PlusCircle, X, Loader2, FileText, CheckCircle2 } from 'lucide-react';
import { MemoryCard, Memory } from './MemoryCard';
import { API_BASE } from '../api';

interface SpotlightModalProps {
  isOpen: boolean;
  onClose: () => void;
  onMemoryStored?: () => void;
  onSelectMemory?: (id: string) => void;
}

export const SpotlightModal: React.FC<SpotlightModalProps> = ({
  isOpen,
  onClose,
  onMemoryStored,
  onSelectMemory
}) => {
  const [activeTab, setActiveTab] = useState<'search' | 'url' | 'note'>('search');
  const [query, setQuery] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [searchResults, setSearchResults] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
      setStatusMsg(null);
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (isOpen) onClose();
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (activeTab === 'search' && query.trim()) {
      const timer = setTimeout(() => {
        executeSearch();
      }, 300);
      return () => clearTimeout(timer);
    } else if (!query.trim()) {
      setSearchResults([]);
    }
  }, [query, activeTab]);

  const executeSearch = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, source: 'all', time_filter: 'all', top_k: 8 })
      });
      const data = await res.json();
      setSearchResults(data.results || []);
    } catch {
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStoreUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setLoading(true);
    setStatusMsg(null);

    try {
      const res = await fetch(`${API_BASE}/api/store-from-url`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: urlInput.trim() })
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg({ type: 'success', text: `Saved page! ID: ${data.id}` });
        setUrlInput('');
        onMemoryStored?.();
      } else {
        setStatusMsg({ type: 'error', text: data.detail || 'Failed to fetch page' });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: 'Error connecting to memory server' });
    } finally {
      setLoading(false);
    }
  };

  const handleStoreNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteContent.trim()) return;
    setLoading(true);
    setStatusMsg(null);

    try {
      const res = await fetch(`${API_BASE}/api/store`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: 'note://local',
          title: noteTitle.trim() || 'Quick Note',
          content: noteContent.trim(),
          extra: { source: 'quick_capture' }
        })
      });
      const data = await res.json();
      if (res.ok) {
        setStatusMsg({ type: 'success', text: `Note stored into Smriti!` });
        setNoteTitle('');
        setNoteContent('');
        onMemoryStored?.();
      } else {
        setStatusMsg({ type: 'error', text: data.detail || 'Failed to store note' });
      }
    } catch {
      setStatusMsg({ type: 'error', text: 'Error connecting to memory server' });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'var(--backdrop)',
        backdropFilter: 'blur(16px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        paddingTop: '80px'
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="glass-panel anim-fade-in"
        style={{
          width: '100%',
          maxWidth: '680px',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          border: '1px solid var(--border-active)',
          boxShadow: 'var(--shadow-pop)'
        }}
      >
        {/* Modal Tabs Header */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 18px',
            borderBottom: '1px solid var(--border-hover)',
            background: 'var(--bg-inset)'
          }}
        >
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => setActiveTab('search')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'search' ? 'var(--accent-soft)' : 'transparent',
                color: activeTab === 'search' ? 'var(--accent-strong)' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Search size={14} /> Search Memories
            </button>

            <button
              onClick={() => setActiveTab('url')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'url' ? 'var(--accent-soft)' : 'transparent',
                color: activeTab === 'url' ? 'var(--accent-strong)' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <LinkIcon size={14} /> Fetch URL
            </button>

            <button
              onClick={() => setActiveTab('note')}
              style={{
                padding: '6px 14px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'note' ? 'var(--accent-soft)' : 'transparent',
                color: activeTab === 'note' ? 'var(--accent-strong)' : 'var(--text-secondary)',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <PlusCircle size={14} /> Quick Note
            </button>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              color: 'var(--text-tertiary)',
              cursor: 'pointer'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Body */}
        <div style={{ padding: '20px', flex: 1, overflowY: 'auto' }}>
          {statusMsg && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: '8px',
                fontSize: '13px',
                marginBottom: '16px',
                background: statusMsg.type === 'success' ? 'color-mix(in srgb, var(--success) 12%, transparent)' : 'color-mix(in srgb, var(--danger) 12%, transparent)',
                color: statusMsg.type === 'success' ? 'var(--success)' : 'var(--danger)',
                border: `1px solid ${statusMsg.type === 'success' ? 'color-mix(in srgb, var(--success) 30%, transparent)' : 'color-mix(in srgb, var(--danger) 30%, transparent)'}`,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {statusMsg.type === 'success' ? <CheckCircle2 size={16} /> : <X size={16} />}
              {statusMsg.text}
            </div>
          )}

          {activeTab === 'search' && (
            <div>
              <div style={{ position: 'relative', marginBottom: '16px' }}>
                <Search size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-tertiary)' }} />
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Search keywords, topics, code or tags..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px 12px 42px',
                    background: 'var(--bg-input)',
                    border: '1px solid var(--border-hover)',
                    borderRadius: '10px',
                    color: 'var(--text-primary)',
                    fontSize: '14px',
                    outline: 'none'
                  }}
                />
                {loading && (
                  <Loader2 size={18} className="spin" style={{ position: 'absolute', right: '14px', top: '14px', color: 'var(--accent-strong)' }} />
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {searchResults.map((item) => (
                  <MemoryCard
                    key={item.id}
                    memory={item}
                    onViewDetails={(id) => {
                      onSelectMemory?.(id);
                      onClose();
                    }}
                  />
                ))}
                {query.trim() && searchResults.length === 0 && !loading && (
                  <div style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: '30px' }}>
                    No memories found matching "{query}"
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'url' && (
            <form onSubmit={handleStoreUrl} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <label style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                Enter web page URL to scrape, summarize & index:
              </label>
              <input
                ref={inputRef}
                type="url"
                required
                placeholder="https://example.com/article"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-hover)',
                  borderRadius: '10px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={loading || !urlInput.trim()}
                style={{
                  padding: '10px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'var(--accent-solid)',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {loading ? <Loader2 size={16} className="spin" /> : <LinkIcon size={16} />}
                Fetch & Index Page
              </button>
            </form>
          )}

          {activeTab === 'note' && (
            <form onSubmit={handleStoreNote} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <input
                ref={inputRef}
                type="text"
                placeholder="Note Title (Optional)"
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-hover)',
                  borderRadius: '10px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
              <textarea
                required
                rows={5}
                placeholder="Type or paste your note, code snippet, or idea here..."
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                style={{
                  width: '100%',
                  padding: '12px 14px',
                  background: 'var(--bg-input)',
                  border: '1px solid var(--border-hover)',
                  borderRadius: '10px',
                  color: 'var(--text-primary)',
                  fontSize: '14px',
                  outline: 'none',
                  resize: 'none',
                  fontFamily: 'inherit'
                }}
              />
              <button
                type="submit"
                disabled={loading || !noteContent.trim()}
                style={{
                  padding: '10px 18px',
                  borderRadius: '8px',
                  border: 'none',
                  background: 'var(--accent-solid)',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '13px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
              >
                {loading ? <Loader2 size={16} className="spin" /> : <PlusCircle size={16} />}
                Save to Long-Term Memory
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
