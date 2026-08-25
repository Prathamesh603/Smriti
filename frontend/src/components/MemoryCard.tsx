import React, { useState } from 'react';
import {
  ExternalLink,
  Copy,
  Trash2,
  Check,
  Code,
  Tag as TagIcon,
  Calendar,
  Star,
  MessageSquare,
  Globe,
  Video,
  Mail,
  FileText
} from 'lucide-react';

export interface Memory {
  id: string;
  source: string;
  type?: string;
  title: string;
  summary: string;
  tags?: string[];
  timestamp: string;
  importance?: number;
  word_count?: number;
}

interface MemoryCardProps {
  memory: Memory;
  onTagClick?: (tag: string) => void;
  onDelete?: (id: string) => void;
  onViewDetails?: (id: string) => void;
}

export const MemoryCard: React.FC<MemoryCardProps> = ({
  memory,
  onTagClick,
  onDelete,
  onViewDetails
}) => {
  const [copied, setCopied] = useState(false);

  const getSourceIcon = (source: string) => {
    const s = source.toLowerCase();
    if (s.includes('chat') || s.includes('claude') || s.includes('gemini')) return <MessageSquare size={12} />;
    if (s.includes('youtube') || s.includes('video')) return <Video size={12} />;
    if (s.includes('email') || s.includes('mail')) return <Mail size={12} />;
    if (s.includes('web') || s.includes('http')) return <Globe size={12} />;
    return <FileText size={12} />;
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    const textToCopy = `${memory.title}\n\nSummary: ${memory.summary}`;
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    try {
      const date = new Date(dateStr);
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • ' + date.toLocaleDateString([], { month: 'short', day: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      className="glass-panel anim-rise"
      onClick={() => onViewDetails?.(memory.id)}
      style={{
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        cursor: 'pointer',
        position: 'relative',
        background: 'var(--bg-card)',
        border: '1px solid var(--border-subtle)',
        borderRadius: '10px',
        transition: 'all 0.15s ease'
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'var(--bg-input)';
        e.currentTarget.style.borderColor = 'var(--border-hover)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'var(--bg-card)';
        e.currentTarget.style.borderColor = 'var(--border-subtle)';
      }}
    >
      {/* Card Top Row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            fontSize: '11px',
            fontWeight: 500,
            color: 'var(--text-secondary)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            {getSourceIcon(memory.source)}
            {memory.source}
          </span>
          <span style={{ fontSize: '11px', color: 'var(--text-tertiary)' }}>
            {formatDate(memory.timestamp)}
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {memory.importance !== undefined && (
            <span
              style={{
                fontSize: '10px',
                fontWeight: 600,
                color: memory.importance >= 0.7 ? 'var(--pink-strong)' : 'var(--text-tertiary)',
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                padding: '2px 6px',
                borderRadius: '4px',
                background: memory.importance >= 0.7 ? 'var(--pink-soft)' : 'var(--bg-input)',
                border: '1px solid var(--border-subtle)'
              }}
            >
              <Star size={10} fill={memory.importance >= 0.7 ? 'var(--pink-strong)' : 'none'} />
              {(memory.importance * 10).toFixed(1)}
            </span>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
            <button
              onClick={handleCopy}
              title="Copy Summary"
              style={{
                background: 'transparent',
                border: 'none',
                color: 'var(--text-tertiary)',
                cursor: 'pointer',
                padding: '3px',
                borderRadius: '4px',
                display: 'flex',
                alignItems: 'center',
                transition: 'color 0.15s ease'
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = 'var(--text-primary)'}
              onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-tertiary)'}
            >
              {copied ? <Check size={13} color="var(--success)" /> : <Copy size={13} />}
            </button>

            {onDelete && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(memory.id);
                }}
                title="Delete Memory"
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'var(--text-tertiary)',
                  cursor: 'pointer',
                  padding: '3px',
                  borderRadius: '4px',
                  display: 'flex',
                  alignItems: 'center',
                  transition: 'color 0.15s ease'
                }}
                onMouseEnter={(e) => e.currentTarget.style.color = 'var(--danger)'}
                onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-tertiary)'}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Card Title & Summary */}
      <div>
        <h3 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: '4px', lineHeight: 1.4 }}>
          {memory.title || 'Untitled Memory'}
        </h3>
        <p style={{ fontSize: '12px', color: 'var(--text-tertiary)', lineHeight: 1.5 }}>
          {memory.summary}
        </p>
      </div>

      {/* Tags Row */}
      {memory.tags && memory.tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '2px' }}>
          {memory.tags.map((tag) => (
            <span
              key={tag}
              onClick={(e) => {
                e.stopPropagation();
                onTagClick?.(tag);
              }}
              style={{
                fontSize: '10px',
                color: 'var(--pink-strong)',
                background: 'var(--pink-soft)',
                padding: '1px 6px',
                borderRadius: '4px',
                fontFamily: 'var(--font-mono)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '2px',
                border: '1px solid var(--pink-border)'
              }}
            >
              #{tag}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};
