import { useRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance } from 'react-native';
import { useI18n } from '../i18n/I18nProvider';
import { colors, fonts } from '../theme';
import { IconButton } from './Controls';

export default function SearchField({ value, onChange, label, placeholder }: {
  value: string; onChange: (value: string) => void; label: string; placeholder: string;
}) {
  const input = useRef<TextInputInstance>(null);
  const { t } = useI18n();
  return <View style={styles.field}>
    <TextInput ref={input} value={value} onChangeText={onChange} placeholder={placeholder} accessibilityLabel={label}
      autoCorrect={false} autoCapitalize="none" autoComplete="off" enterKeyHint="search" placeholderTextColor={colors.muted} style={styles.input} />
    <IconButton icon="close-outline" label={t('clearSearch')} disabled={!value} onPress={() => { onChange(''); input.current?.focus(); }} />
  </View>;
}

const styles = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderRadius: 4, borderWidth: 1, borderColor: '#777E8D' },
  input: { flex: 1, minWidth: 0, fontFamily: fonts.regular, fontSize: 16, color: colors.text, padding: 14, minHeight: 48 },
});
