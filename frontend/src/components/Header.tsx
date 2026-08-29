import React from 'react';
import { Search, Plus, Command, CircleUserRound } from 'lucide-react';

interface HeaderProps {
  onOpenSpotlight: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSpotlight }) => {
  return (
    <header
      className="glass-chrome glass-nav-bar"
      style={{
        height: '52px',
        padding: '0 10px 0 8px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0
      }}
    >
      {/* Search Input Trigger */}
      <button
        onClick={onOpenSpotlight}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          padding: '7px 12px',
          width: 'clamp(160px, 34vw, 360px)',
          minWidth: 0,
          flexShrink: 1,
          background: 'var(--glass-highlight)',
          border: '1px solid transparent',
          borderRadius: '9999px',
          color: 'var(--text-tertiary)',
          fontSize: '13px',
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
      >
        <Search size={15} color="var(--text-tertiary)" style={{ flexShrink: 0 }} />
        <span style={{ flex: 1, textAlign: 'left', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Search memories...</span>
        <kbd
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            fontSize: '10px',
            fontFamily: 'var(--font-mono)',
            background: 'var(--accent-soft)',
            padding: '2px 5px',
            borderRadius: '9999px',
            color: 'var(--text-tertiary)',
            border: 'none'
          }}
        >
          <Command size={9} /> K
        </kbd>
      </button>

      {/* Right Header Actions */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <button
          onClick={onOpenSpotlight}
          style={{
            padding: '6px 14px',
            borderRadius: '9999px',
            border: '1.5px solid var(--accent-solid)',
            background: 'var(--accent-solid)',
            color: 'var(--on-accent)',
            fontSize: '12px',
            fontWeight: 600,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            transition: 'all 0.15s ease'
          }}
        >
          <Plus size={14} />
          Capture
        </button>

        {/* User Profile */}
        <button
          title="Profile"
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            border: '1px solid var(--glass-border)',
            background: 'var(--glass-highlight)',
            color: 'var(--text-primary)',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0
          }}
        >
          <CircleUserRound size={17} />
        </button>
      </div>
    </header>
  );
};
