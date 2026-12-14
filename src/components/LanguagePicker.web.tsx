import { useI18n } from '../i18n/I18nProvider';
import { colors, fonts } from '../theme';

export default function LanguagePicker() {
  const { t, language, setLanguage } = useI18n();
  return <fieldset aria-label={t('language')} style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
    {(['en', 'pl'] as const).map(value => <label key={value} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 48,
      padding: '12px 16px', boxSizing: 'border-box', border: `1px solid ${language === value ? colors.accent : colors.border}`, borderRadius: 4,
      fontFamily: fonts.regular, fontSize: 13, lineHeight: '22px', color: colors.text, cursor: 'pointer' }}>
      <input type="radio" name="interface-language" value={value} checked={language === value} onChange={() => setLanguage(value)}
        style={{ accentColor: colors.accent }} />
      {value === 'en' ? 'English' : 'Polski'}
    </label>)}
  </fieldset>;
}
