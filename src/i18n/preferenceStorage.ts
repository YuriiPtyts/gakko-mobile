import Storage from 'expo-sqlite/kv-store';
import type { PreferenceStorage } from './languagePreference';

// Only the interface-language key is used. No university data is persisted.
export const preferenceStorage: PreferenceStorage = Storage;
