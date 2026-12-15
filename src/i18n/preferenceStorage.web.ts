import type { PreferenceStorage } from './languagePreference';

// Store only the language preference. Imported records stay in React state.
export const preferenceStorage: PreferenceStorage = {
  getItemSync: key => typeof localStorage === 'undefined' ? null : localStorage.getItem(key),
  setItemSync: (key, value) => localStorage.setItem(key, value),
};
