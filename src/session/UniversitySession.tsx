import { useEffect, useRef } from 'react';
import { ActivityIndicator, BackHandler, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { HOME_URL, AUTH_ORIGINS, isPortalUrl } from '../portal/policy';
import { IconButton } from '../components/Controls';
import { colors, fonts } from '../theme';
import type { UniversitySessionProps } from './types';
import { logoutScript, readyScript } from './scripts';
import { useI18n } from '../i18n/I18nProvider';

const SOURCE = { uri: HOME_URL };

export default function UniversitySession({ channel, visible, attempt, mode, scriptSinkRef, onMessage, onState, onClose }: UniversitySessionProps) {
  const { t } = useI18n();
  const webview = useRef<WebView<object>>(null);
  const currentUrl = useRef(HOME_URL);
  const script = mode === 'logout' ? logoutScript(channel, attempt) : readyScript(channel, attempt);

  useEffect(() => {
    scriptSinkRef.current = script => {
      if (!webview.current) throw new Error('Session unavailable');
      webview.current.injectJavaScript(script);
    };
    return () => { scriptSinkRef.current = null; };
  }, [scriptSinkRef]);

  useEffect(() => {
    if (!visible) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => { onClose(); return true; });
    return () => subscription.remove();
  }, [visible, onClose]);

  return (
    <View style={visible ? styles.visible : styles.background} pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible} importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}>
      <SafeAreaView style={styles.safe}>
        {visible && <View style={styles.header}>
          <View style={styles.title}>
            <Text style={styles.heading}>{t('universitySignIn')}</Text>
            <Text style={styles.host}>{t('officialUniversityPage')}</Text>
          </View>
          <IconButton icon="close-outline" label={t('closeSignIn')} onPress={onClose} />
        </View>}
        <WebView<object> key={attempt} ref={webview} source={SOURCE} style={styles.webview}
          originWhitelist={['*']} sharedCookiesEnabled thirdPartyCookiesEnabled={false}
          javaScriptEnabled domStorageEnabled cacheEnabled={false} mixedContentMode="never"
          allowFileAccess={false} allowFileAccessFromFileURLs={false} allowUniversalAccessFromFileURLs={false}
          javaScriptCanOpenWindowsAutomatically={false} setSupportMultipleWindows={false}
          injectedJavaScript={script} injectedJavaScriptForMainFrameOnly
          onMessage={event => onMessage(event.nativeEvent.data, event.nativeEvent.url)}
          onShouldStartLoadWithRequest={request => {
            try {
              const url = new URL(request.url);
              if (url.username || url.password) return false;
              if (request.isTopFrame === false) return url.protocol === 'https:';
              if (AUTH_ORIGINS.includes(url.origin)) {
                if (mode === 'logout') { onState('signed-out', attempt); return false; }
                return true;
              }
              return isPortalUrl(url.href) && ['/', '/dashboard', '/signin-oidc', '/Account/Logout', '/signout-callback-oidc'].includes(url.pathname);
            } catch { return false; }
          }}
          onNavigationStateChange={state => {
            currentUrl.current = state.url;
            if (AUTH_ORIGINS.some(origin => state.url.startsWith(origin + '/'))) onState('signed-out', attempt);
          }}
          onLoadEnd={event => {
            const url = event.nativeEvent.url;
            if (isPortalUrl(url) && new URL(url).pathname === '/dashboard') webview.current?.injectJavaScript(script);
          }}
          onError={() => onState('error', attempt)}
          onHttpError={event => { if (event.nativeEvent.url === currentUrl.current && event.nativeEvent.statusCode >= 400) onState('error', attempt); }}
          onContentProcessDidTerminate={() => onState('error', attempt)}
          onRenderProcessGone={() => onState('error', attempt)}
          startInLoadingState renderLoading={() => <ActivityIndicator style={styles.loading} color={colors.accent} />}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  visible: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, zIndex: 100, backgroundColor: colors.surface },
  background: { position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden' },
  safe: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  title: { flex: 1 },
  heading: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  host: { fontFamily: fonts.regular, fontSize: 12, color: colors.muted },
  webview: { flex: 1 },
  loading: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
});
