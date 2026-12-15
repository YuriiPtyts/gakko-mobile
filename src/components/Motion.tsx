import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform } from 'react-native';

const Motion = createContext(false);
export const useMotion = () => useContext(Motion);

export function MotionProvider({ children }: PropsWithChildren) {
  const [enabled, setEnabled] = useState(false);
  useEffect(() => {
    let pending = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', reduced => {
      pending = false;
      setEnabled(!reduced);
    });
    AccessibilityInfo.isReduceMotionEnabled().then(reduced => {
      if (pending) setEnabled(!reduced);
    }).catch(() => {});
    return () => { pending = false; subscription?.remove(); };
  }, []);
  return <Motion.Provider value={enabled}>{children}</Motion.Provider>;
}

export function Reveal({ children }: PropsWithChildren) {
  const enabled = useMotion();
  const [progress] = useState(() => new Animated.Value(enabled ? 0 : 1));
  useEffect(() => {
    if (!enabled) { progress.setValue(1); return; }
    const animation = Animated.timing(progress, {
      toValue: 1, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: Platform.OS !== 'web',
    });
    animation.start();
    return () => animation.stop();
  }, [enabled, progress]);
  return <Animated.View style={enabled ? { opacity: progress, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] } : undefined}>
    {children}
  </Animated.View>;
}
