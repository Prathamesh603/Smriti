declare global {
  interface Window {
    /** Injected by the Tauri shell before any script runs when the engine
     * had to drift off the default port. Undefined in plain-browser dev. */
    __SMRITI_API_BASE__?: string;
  }
}

// Fallback matches SMRITI_PORT in backend/run_backend.py and PREFERRED_PORT
// in frontend/src-tauri/src/main.rs.
export const API_BASE = window.__SMRITI_API_BASE__ ?? 'http://127.0.0.1:18473';

export const apiUrl = (path: string) => `${API_BASE}${path}`;
