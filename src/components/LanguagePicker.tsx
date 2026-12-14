import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../i18n/I18nProvider';
import { colors, fonts } from '../theme';

export default function LanguagePicker() {
  const { t, language, setLanguage } = useI18n();
  return <View accessibilityRole="radiogroup" accessibilityLabel={t('language')} style={styles.group}>
    {(['en', 'pl'] as const).map(value => <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked: language === value }}
      style={({ pressed }) => [styles.option, language === value && { borderColor: colors.accent }, pressed && { backgroundColor: colors.pressed }]}
      onPress={() => setLanguage(value)}>
      <Text style={styles.label}>{value === 'en' ? 'English' : 'Polski'}</Text>
      {language === value && <Ionicons name="checkmark" size={18} color={colors.accent} accessible={false} />}
    </Pressable>)}
  </View>;
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: colors.border, borderRadius: 4 },
  label: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 22, color: colors.text },
});
