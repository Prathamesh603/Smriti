import React from 'react';
import { Clock, FolderKanban, BarChart3, Zap } from 'lucide-react';
import { SquirrelIcon } from './SquirrelIcon';

export type ActiveTab = 'timeline' | 'vault' | 'analytics';

interface SidebarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  isConnected: boolean;
  totalMemories?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isConnected,
  totalMemories = 0
}) => {
  const navItems = [
    { id: 'timeline', label: 'Timeline', icon: Clock },
    { id: 'vault', label: 'Vault', icon: FolderKanban },
    { id: 'analytics', label: 'Stats', icon: BarChart3 },
  ];

  return (
    <aside
      style={{
        width: '260px',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        padding: '12px 8px',
        borderRight: '1px solid rgba(255, 255, 255, 0.06)',
        background: 'rgba(15, 15, 15, 0.95)',
        flexShrink: 0
      }}
    >
      {/* Top Section: Logo & Nav */}
      <div>
        {/* Brand Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '24px', padding: '8px', borderRadius: '8px' }}>
          <div 
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <SquirrelIcon size={16} style={{ color: '#fff' }} />
          </div>
          <span style={{ fontSize: '14px', fontWeight: 600, color: '#ededed', letterSpacing: '-0.01em' }}>
            Smriti
          </span>
        </div>

        {/* Navigation List */}
        <nav style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as ActiveTab)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '8px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  background: isActive ? 'rgba(255, 255, 255, 0.08)' : 'transparent',
                  color: isActive ? '#ededed' : '#a0a0a0',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all 0.15s ease'
                }}
              >
                <Icon size={16} color={isActive ? '#ededed' : '#666'} />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div 
          style={{
            padding: '10px 12px',
            borderRadius: '8px',
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '10px', color: '#666', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.05em' }}>
              Memories
            </span>
            <span style={{ fontSize: '14px', fontWeight: 600, color: '#ededed' }}>
              {totalMemories}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 2px' }}>
          <span 
            style={{
              width: '6px',
              height: '6px',
              borderRadius: '50%',
              backgroundColor: isConnected ? '#10b981' : '#ef4444'
            }}
          />
          <span style={{ fontSize: '11px', color: '#666' }}>
            {isConnected ? 'Connected' : 'Offline'}
          </span>
        </div>
      </div>
    </aside>
  );
};
