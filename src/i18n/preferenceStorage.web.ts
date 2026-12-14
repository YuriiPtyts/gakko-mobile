import type { PreferenceStorage } from './languagePreference';

// Avoid SQLite/WASM setup in the interface-only web preview.
export const preferenceStorage: PreferenceStorage = {
  getItemSync: key => typeof localStorage === 'undefined' ? null : localStorage.getItem(key),
  setItemSync: (key, value) => localStorage.setItem(key, value),
};
