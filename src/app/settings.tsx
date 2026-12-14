import { Alert, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionButton } from '../components/Controls';
import { useGakko } from '../state/GakkoProvider';
import { colors, fonts } from '../theme';

export default function SettingsScreen() {
  const { status, signIn, signOut } = useGakko();
  const login = () => { router.dismissTo('/'); signIn(); };
  return <SafeAreaView style={local.screen} edges={['bottom', 'left', 'right']}>
    <ScrollView contentContainerStyle={local.content}>
      <View style={local.section}>
        <Text accessibilityRole="header" style={local.heading}>Konto PJATK</Text>
        <Text style={local.text}>{status === 'signing-out' ? 'Wylogowywanie…' : status === 'logout-error' ? 'Dane usunięto z aplikacji, ale nie potwierdzono wylogowania z uczelni.' : status === 'ready' ? 'Połączono z GAKKO' : 'Nie zalogowano'}</Text>
        {Platform.OS !== 'web' && status !== 'signing-out' && (status === 'ready'
          ? <ActionButton label="Wyloguj z GAKKO" secondary onPress={() => Alert.alert('Wylogować z GAKKO?', 'Dane uczelni zostaną usunięte z pamięci aplikacji.', [
            { text: 'Anuluj', style: 'cancel' }, { text: 'Wyloguj', style: 'destructive', onPress: signOut },
          ])} />
          : <ActionButton label={status === 'logout-error' ? 'Ponów wylogowanie' : 'Zaloguj przez PJATK'} onPress={status === 'logout-error' ? signOut : login} />)}
      </View>
      <View style={local.section}>
        <Text accessibilityRole="header" style={local.heading}>Tylko do odczytu</Text>
        <Text style={local.text}>Aplikacja pobiera plan na dziś, historię ocen i ogłoszenia. Nie składa podań, nie rozwiązuje testów i nie zmienia danych uczelni.</Text>
      </View>
      <Text style={local.text}>Hasło pozostaje na stronie logowania PJATK. Dane uczelni są przechowywane tylko w pamięci aplikacji; sesją zarządza WebView. Brak analityki.</Text>
      <Text style={local.note}>Nieoficjalna aplikacja, niezwiązana z PJATK. Expo Go służy wyłącznie do testowania wersji rozwojowej.</Text>
    </ScrollView>
  </SafeAreaView>;
}

const local = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 20, width: '100%', maxWidth: 600, alignSelf: 'center' },
  section: { backgroundColor: colors.surface, borderRadius: 4, padding: 16, gap: 12 },
  heading: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  text: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 22, color: colors.muted },
  note: { fontFamily: fonts.regular, fontSize: 11, lineHeight: 18, color: colors.muted },
});
