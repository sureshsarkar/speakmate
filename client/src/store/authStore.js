import { create } from 'zustand';
import { api } from '../lib/api';
import { disconnectSocket, connectSocket } from '../lib/socket';
import { engine } from '../lib/callEngine';
import { useAppStore } from './appStore';

const KEY = 'sm_token';

const read = () => {
  try {
    return localStorage.getItem(KEY) || sessionStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
};
// Sessions always persist (localStorage) until the user logs out.
const write = (token) => {
  try {
    sessionStorage.removeItem(KEY);
    localStorage.setItem(KEY, token);
  } catch {
    /* storage blocked: the session just will not persist */
  }
};
const clear = () => {
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
};

export const useAuthStore = create((set, get) => ({
  token: read(),
  user: null,
  ready: false, // true once we know whether the stored token is valid

  /** Called on app start: validates the stored token and opens the socket. */
  async init() {
    const token = get().token;
    if (!token) return set({ ready: true });
    try {
      const { data } = await api.get('/auth/me');
      if (data.token) write(data.token); // renewed token (stored for next time; current one stays valid)
      set({ user: data.user, ready: true });
      connectSocket();
    } catch (e) {
      const status = e.response?.status;
      if (status === 401 || status === 403) {
        // the interceptor already logged out when the token was rejected
        if (get().token) get().logout();
        else set({ ready: true });
      } else {
        // Network down, server asleep (free hosting), maintenance or a 5xx: NEVER log the user out for that.
        // Keep the token and retry shortly.
        set({ ready: true });
        setTimeout(() => get().token && !get().user && get().init(), 3000);
      }
    }
  },

  setSession({ token, user }) {
    write(token);
    set({ token, user, ready: true });
    connectSocket();
  },

  setUser: (user) => set({ user }),

  async refresh() {
    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user });
      return data.user;
    } catch {
      return get().user;
    }
  },

  logout(message) {
    if (get().token) api.post('/auth/logout').catch(() => {});
    engine.hardReset();
    disconnectSocket();
    clear();
    set({ token: null, user: null, ready: true });
    if (message) useAppStore.getState().toast(message, 'error');
  },
}));
