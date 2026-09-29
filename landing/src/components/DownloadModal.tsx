import { useEffect } from 'react';
import { X, ShieldAlert, Star } from 'lucide-react';

const REPO_URL = 'https://github.com/Prathamesh603/Smriti';

export const DownloadModal = ({ onClose }: { onClose: () => void }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Before you download"
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 200,
        background: 'rgba(0,0,0,0.55)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff', color: '#1a1a1a', borderRadius: 16,
          maxWidth: 480, width: '100%', padding: 28,
          boxShadow: '0 24px 64px rgba(0,0,0,0.35)',
          maxHeight: '90vh', overflowY: 'auto',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 8 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#b45309',
          }}>
            <ShieldAlert size={18} />
          </div>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>Under production</h3>
            <p style={{ fontSize: 12, color: '#6b7280', margin: '2px 0 0' }}>Smriti for Windows · coming soon</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: 14, lineHeight: 1.65, color: '#374151', margin: '12px 0 20px' }}>
          Smriti is currently under production. The download will show up here
          as soon as the first stable build is ready — star the repo to get notified.
        </p>

        <a
          href={REPO_URL}
          target="_blank"
          rel="noreferrer"
          className="btn btn-lg"
          style={{ background: '#0a0a0a', color: '#fff', borderRadius: 12, gap: 10, justifyContent: 'center', width: '100%', textDecoration: 'none' }}
        >
          <Star size={18} />
          Star on GitHub
        </a>
      </div>
    </div>
  );
};
