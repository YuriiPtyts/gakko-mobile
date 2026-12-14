import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../theme';
import type { ComponentProps } from 'react';

type IconName = ComponentProps<typeof Ionicons>['name'];

export function IconButton({ icon, label, onPress, disabled = false }: {
  icon: IconName; label: string; onPress: () => void; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed, disabled && styles.disabled]}>
      <Ionicons name={icon} size={22} color={colors.text} accessible={false} />
    </Pressable>
  );
}

export function ActionButton({ label, onPress, secondary = false, disabled = false }: {
  label: string; onPress: () => void; secondary?: boolean; disabled?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.action, secondary && styles.secondary, (pressed || disabled) && styles.disabled]}>
      <Text style={[styles.actionText, secondary && { color: colors.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function EmptyState({ title, description, children }: {
  title: string; description: string; children?: React.ReactNode;
}) {
  return (
    <View style={styles.empty}>
      <Text accessibilityRole="header" style={styles.title}>{title}</Text>
      <Text style={styles.description}>{description}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  iconButton: { width: 48, minHeight: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  pressed: { backgroundColor: colors.pressed },
  disabled: { opacity: 0.45 },
  action: { backgroundColor: colors.accent, borderRadius: 4, minHeight: 48, paddingVertical: 13, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  secondary: { backgroundColor: 'transparent' },
  actionText: { color: '#fff', fontFamily: fonts.medium, fontSize: 15, textAlign: 'center' },
  empty: { padding: 24, gap: 16, alignItems: 'center', justifyContent: 'center', flexGrow: 1 },
  title: { fontSize: 18, lineHeight: 26, fontFamily: fonts.medium, color: colors.text, textAlign: 'center' },
  description: { fontSize: 14, lineHeight: 22, fontFamily: fonts.regular, color: colors.muted, textAlign: 'center', maxWidth: 420 },
});
