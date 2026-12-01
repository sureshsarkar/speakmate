import { create } from 'zustand';
import { api } from '../lib/api';
import { applyTheme } from '../lib/theme';

let toastId = 0;

export const useAppStore = create((set, get) => ({
  config: null,
  configError: false,
  maintenance: { enabled: false, message: '' },
  online: { online: 0, searching: 0, inCall: 0 },
  toasts: [],
  unread: 0,
  socketState: 'idle', // idle | connected | reconnecting

  /**
   * Free hosting puts the API to sleep; the first request can take 30-60s to wake it.
   * So keep retrying quietly (the splash stays up) and only show "cannot reach" after ~90s.
   */
  async loadConfig() {
    set({ configError: false });
    const deadline = Date.now() + 90_000;
    let hinted = false;
    for (;;) {
      try {
        const { data } = await api.get('/config', { timeout: 30_000 });
        applyTheme(data.config.theme);
        set({ config: data.config, maintenance: data.config.maintenance, configError: false });
        return;
      } catch (e) {
        // A real HTTP answer that is not a gateway/wake-up error means the server is up but unhappy
        const status = e.response?.status;
        const waking = !e.response || [502, 503, 504, 520, 521, 522, 523, 524].includes(status);
        if (!waking || Date.now() > deadline) {
          set({ configError: true });
          return;
        }
        if (!hinted) {
          hinted = true;
          const el = document.getElementById('splash-hint');
          if (el) el.textContent = 'Waking up the server… this can take up to a minute the first time.';
        }
        await new Promise((r) => setTimeout(r, 2500));
      }
    }
  },

  setMaintenance: (maintenance) => set({ maintenance }),
  setOnline: (online) => set({ online }),
  setUnread: (unread) => set({ unread }),
  bumpUnread: () => set({ unread: get().unread + 1 }),
  setSocketState: (socketState) => set({ socketState }),

  toast(message, type = 'info', ms = 4200) {
    const id = ++toastId;
    set({ toasts: [...get().toasts, { id, message, type }].slice(-3) });
    setTimeout(() => get().dismissToast(id), ms);
  },
  dismissToast: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
