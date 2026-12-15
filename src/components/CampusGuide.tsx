import { useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { useI18n } from '../i18n/I18nProvider';
import { matchesSearch } from '../data/listSearch';
import rules from '../data/regulations.json';
import { Panel, styles } from './AcademicUI';
import SearchField from './SearchField';
import { ActionButton } from './Controls';

export default function CampusGuide({ card }: { card: boolean }) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const topics = [['studentCard', 'digitalGuide'], ['renewCard', 'renewGuide'], ['physicalCard', 'physicalGuide'], ['fees', 'feesGuide'], ['edux', 'courseGuide']] as const;
  const results = topics.filter(([title, body], i) => card ? i < 3 : matchesSearch(query, t(title), t(body)));
  const pages = !card && query.trim() ? rules.filter(page => matchesSearch(query, page)) : [];
  return <>
    <Text style={styles.muted}>{t(card ? 'cardScope' : 'guideScope')}</Text>
    {!card && <SearchField value={query} onChange={setQuery} label={t('localGuide')} placeholder={t('localGuide')} />}
    {results.map(([title, body]) => <Panel key={title} title={t(title)}><Text selectable style={styles.empty}>{t(body)}</Text></Panel>)}
    {pages.map((page, i) => <Panel key={i} title={t('studentRegulations')}><Text selectable style={styles.empty}>{page}</Text></Panel>)}
    {!results.length && !pages.length && <Text style={styles.empty}>{t('noFilterResults')}</Text>}
    <ActionButton secondary label={t('helpdesk')} onPress={() => router.push({ pathname: '/service/[id]', params: { id: 'helpdesk' } })} />
  </>;
}
