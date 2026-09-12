import { useEffect } from 'react';
import { Download, X, ShieldAlert, ExternalLink } from 'lucide-react';

const RELEASE_URL = 'https://github.com/Prathamesh603/Smriti/releases/tag/v0.1.2';
const EXE_URL = 'https://github.com/Prathamesh603/Smriti/releases/download/v0.1.2/Smriti_0.1.2_x64-setup.exe';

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
            <h3 style={{ fontSize: 19, fontWeight: 700, margin: 0 }}>Before you download</h3>
            <p style={{ fontSize: 12, color: '#6b7280', margin: '2px 0 0' }}>Smriti v0.1.2 for Windows · ~75 MB</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#6b7280', padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        <p style={{ fontSize: 14, lineHeight: 1.65, color: '#374151', margin: '12px 0' }}>
          Smriti is free and safe. But this version does not have a paid security
          certificate yet, so your browser or Windows may show a warning.
          That is normal — the file is fine.
        </p>

        <ol style={{ fontSize: 13.5, lineHeight: 1.7, color: '#374151', paddingLeft: 20, margin: '0 0 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <li>
            Click <strong>Download</strong> below. If Chrome says the file “can't be
            downloaded securely”, click the arrow next to it → <strong>Keep</strong>.
          </li>
          <li>
            Open the downloaded file. If Windows says “Windows protected your PC”,
            click <strong>More info</strong> → <strong>Run anyway</strong>.
          </li>
          <li>
            Updating? <strong>Close Smriti fully first</strong> (tray icon → Quit),
            otherwise the install will show errors.
          </li>
        </ol>

        <a
          href={EXE_URL}
          className="btn btn-lg"
          style={{ background: '#0a0a0a', color: '#fff', borderRadius: 12, gap: 10, justifyContent: 'center', width: '100%', textDecoration: 'none' }}
        >
          <Download size={18} />
          Download v0.1.2 for Windows
        </a>
        <a
          href={RELEASE_URL}
          target="_blank"
          rel="noreferrer"
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginTop: 12, fontSize: 13, color: '#4b5563', textDecoration: 'none' }}
        >
          View release page <ExternalLink size={13} />
        </a>
      </div>
    </div>
  );
};
