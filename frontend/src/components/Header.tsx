import React from 'react';
import { Search, Plus, Command } from 'lucide-react';
import { MascotWidget, SquirrelState } from './MascotWidget';

interface HeaderProps {
  onOpenSpotlight: () => void;
  mascotState: SquirrelState;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSpotlight, mascotState }) => {
  return (
    <header
      style={{
        height: '52px',
        padding: '0 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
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
          width: '360px',
          background: 'rgba(255, 255, 255, 0.04)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '8px',
          color: '#666',
          fontSize: '13px',
          cursor: 'pointer',
          transition: 'all 0.15s ease'
        }}
      >
        <Search size={15} color="#555" />
        <span style={{ flex: 1, textAlign: 'left' }}>Search memories...</span>
        <kbd 
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '2px',
            fontSize: '10px',
            fontFamily: 'var(--font-mono)',
            background: 'rgba(255, 255, 255, 0.06)',
            padding: '2px 5px',
            borderRadius: '4px',
            color: '#666',
            border: '1px solid rgba(255, 255, 255, 0.08)'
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
            border: '1px solid rgba(255, 255, 255, 0.1)',
            background: 'transparent',
            color: '#ededed',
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

        {/* Squirrel Mascot Widget */}
        <MascotWidget state={mascotState} />
      </div>
    </header>
  );
};
