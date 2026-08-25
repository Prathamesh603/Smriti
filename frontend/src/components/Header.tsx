import React from 'react';
import { Search, Plus, Command, CircleUserRound } from 'lucide-react';

interface HeaderProps {
  onOpenSpotlight: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSpotlight }) => {
  return (
    <header
      style={{
        height: '52px',
        padding: '0 12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        border: '1px solid var(--border-subtle)',
        borderRadius: '12px',
        background: 'var(--bg-sidebar)',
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
          background: 'var(--bg-input)',
          border: '1px solid var(--border-hover)',
          borderRadius: '8px',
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
            background: 'var(--border-subtle)',
            padding: '2px 5px',
            borderRadius: '4px',
            color: 'var(--text-tertiary)',
            border: '1px solid var(--border-hover)'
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
            padding: '6px 12px',
            borderRadius: '6px',
            border: '1px solid var(--border-hover)',
            background: 'transparent',
            color: 'var(--text-primary)',
            fontSize: '12px',
            fontWeight: 500,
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
            border: '1px solid var(--accent-border)',
            background: 'var(--accent-soft)',
            color: 'var(--accent-strong)',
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
