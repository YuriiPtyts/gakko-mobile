import type { RefObject } from 'react';

export type SessionStatus = 'checking' | 'signed-out' | 'ready' | 'error' | 'signing-out' | 'logout-error';
export type UniversitySessionProps = {
  channel: string;
  visible: boolean;
  attempt: number;
  mode: 'login' | 'logout';
  scriptSinkRef: RefObject<((script: string) => void) | null>;
  onMessage: (data: string, url: string) => void;
  onState: (status: SessionStatus, attempt: number) => void;
  onClose: () => void;
};
