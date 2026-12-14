import { useEffect } from 'react';
import type { UniversitySessionProps } from './types';

export default function UniversitySession({ onState, attempt }: UniversitySessionProps) {
  useEffect(() => { onState('signed-out', attempt); }, [onState, attempt]);
  return null;
}
