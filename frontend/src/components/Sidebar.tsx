import React from 'react';
import { Clock, FolderKanban, BarChart3, Network, Settings, Sun, Moon, Search } from 'lucide-react';

export type ActiveTab = 'timeline' | 'vault' | 'graph' | 'analytics' | 'settings';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isConnected: boolean;
  totalMemories?: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenSpotlight: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isConnected,
  totalMemories = 0,
  theme,
  onToggleTheme,
  onOpenSpotlight
}) => {
  const navItems = [
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'vault', label: 'Vault', icon: FolderKanban },
    { id: 'graph', label: 'Memory Graph', icon: Network },
  ];

  const analyticsItems = [
    { id: 'analytics', label: 'Stats', icon: BarChart3 },
  ];

  const settingsItems = [
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const NavButton = ({ item }: { item: { id: string; label: string; icon: any } }) => {
    const Icon = item.icon;
    const isActive = activeTab === item.id;
    return (
      <button
        onClick={() => setActiveTab(item.id as ActiveTab)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          width: '100%',
          padding: '7px 10px',
          borderRadius: '8px',
          border: 'none',
          background: isActive ? 'var(--bg-card-hover)' : 'transparent',
          color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
          fontSize: '13px',
          fontWeight: isActive ? 600 : 450,
          cursor: 'pointer',
          textAlign: 'left',
          transition: 'background 0.12s ease, color 0.12s ease',
          overflow: 'hidden'
        }}
        onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--bg-card)'; }}
        onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
      >
        <Icon size={15} color={isActive ? 'var(--brand)' : 'var(--text-tertiary)'} style={{ flexShrink: 0 }} />
        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
      </button>
    );
  };

  const SectionLabel = ({ children }: { children: React.ReactNode }) => (
    <div style={{
      fontSize: '10px', fontWeight: 600, color: 'var(--text-tertiary)',
      textTransform: 'uppercase', letterSpacing: '0.09em',
      padding: '14px 10px 6px'
    }}>
      {children}
    </div>
  );

  return (
    <aside
      style={{
        width: '240px',
        height: '100%',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        padding: '14px 10px 12px',
        border: '1px solid var(--border-subtle)',
        borderRadius: '12px',
        background: 'var(--bg-sidebar)',
        overflow: 'hidden'
      }}
    >
      {/* Brand */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '2px 8px 16px' }}>
        <img
          src="/blue_logo_png.png"
          alt="Smriti"
          style={{
            width: '30px',
            height: '30px',
            borderRadius: '8px',
            display: 'block',
            flexShrink: 0
          }}
        />
        <div style={{ minWidth: 0 }}>
          <span className="brand-mark" style={{ fontSize: '18px', color: 'var(--text-primary)', display: 'block', lineHeight: 1.05, whiteSpace: 'nowrap' }}>
            Smriti
          </span>
          <span className="brand-devanagari" style={{ whiteSpace: 'nowrap' }}>स्मृति · memory</span>
        </div>
      </div>

      {/* Search trigger */}
      <button
        onClick={onOpenSpotlight}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '7px 10px',
          marginBottom: '8px',
          background: 'var(--bg-input)',
          border: '1px solid var(--border-subtle)',
          borderRadius: '8px',
          color: 'var(--text-tertiary)',
          fontSize: '12.5px',
          cursor: 'pointer',
          width: '100%'
        }}
      >
        <Search size={13} />
        <span style={{ flex: 1, textAlign: 'left' }}>Search...</span>
        <kbd style={{
          fontSize: '9.5px', fontFamily: 'var(--font-mono)',
          background: 'var(--border-subtle)', padding: '2px 5px',
          borderRadius: '4px', color: 'var(--text-tertiary)'
        }}>
          ⌘K
        </kbd>
      </button>

      {/* Nav */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '1px', flex: 1, overflowY: 'auto', overflowX: 'hidden', minHeight: 0 }}>
        {navItems.map((item) => <NavButton key={item.id} item={item} />)}

        <SectionLabel>Insights</SectionLabel>
        {analyticsItems.map((item) => <NavButton key={item.id} item={item} />)}

        <SectionLabel>App</SectionLabel>
        {settingsItems.map((item) => <NavButton key={item.id} item={item} />)}
      </nav>

      {/* Bottom */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flexShrink: 0 }}>
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0 }}>
            <span style={{ fontSize: '9.5px', color: 'var(--text-tertiary)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.07em' }}>
              Memories
            </span>
            <span style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }}>
              {totalMemories.toLocaleString()}
            </span>
          </div>
          <button
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light' : 'Switch to dark'}
            style={{
              width: '28px',
              height: '28px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: '8px',
              border: '1px solid var(--border-subtle)',
              background: 'transparent',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', padding: '0 4px' }}>
          <span
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: isConnected ? 'var(--success)' : 'var(--danger)',
              flexShrink: 0
            }}
          />
          <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
            {isConnected ? 'Connected' : 'Offline'}
          </span>
        </div>
      </div>
    </aside>
  );
};
