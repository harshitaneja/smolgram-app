import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  Linking,
  StatusBar,
  StyleSheet,
  SafeAreaView,
  View,
  Platform,
} from 'react-native';
import { WebView, WebViewNavigation } from 'react-native-webview';
import demetricatorJavascriptString from './webviewScripts/demetricator.inject.js';
import { participant } from '../../state';
import igActivityLoggingJavascriptString from './webviewScripts/igActivityLogging.inject.js';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

const INSTAGRAM_URL = 'https://www.instagram.com/accounts/login/';
const SMOLGRAM_MOCK_URL = 'https://internal.smolgram.smolproject.com';
const INSTAGRAM_EXTERNAL_URL_BASE = 'https://l.instagram.com';

const RotatingLogo = () => {
  const spinValue = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.loop(
      Animated.timing(spinValue, {
        toValue: 1,
        duration: 1200,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    ).start();
  }, []);
  const spin = spinValue.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  return (
    <Animated.Image
      source={require('../../assets/smolgram-logo.png')}
      style={{ width: 50, height: 50, tintColor: '#999999', transform: [{ rotate: spin }] }}
      resizeMode="contain"
    />
  );
};

type Props = NativeStackScreenProps<RootStackParamList, 'Instagram'>;

const InstagramScreen = ({ navigation }: Props) => {
  const webViewRef = useRef<WebView>(null);
  const numberOfBackPressRef = useRef(0);
  const webViewCanGoBackRef = useRef(false);
  const [webTheme, setWebTheme] = useState<'dark' | 'light'>('dark');

  const isDemo = participant.isDemo();

  // Stable source object — never changes between renders
  const source = useMemo(() => ({ uri: isDemo ? SMOLGRAM_MOCK_URL : INSTAGRAM_URL }), [isDemo]);

  // Compute the injected JS string ONCE on mount so it never changes
  // and never triggers a WebView reload.
  const injectedJavaScript = useMemo(() => {
    // Skip all injected scripts for demo mode
    if (isDemo) return '';

    let js = '';
    if (participant.shouldDemetricate()) {
      if (__DEV__) console.log('demetricating');
      js += `;(function (root) {
        'use strict'
        root.SMOLGRAM_DEMETRICATE = true;
      })(this);\n`;
    }

    if (!participant.getIsPostInstagramLoginSetupFinished()) {
      if (__DEV__) console.log('Getting instagram user details');
      js += `;(function (root) {
          'use strict'
          root.SMOLGRAM_SHOULD_GET_INSTAGRAM_USER_DETAILS = true;
        })(this);\n`;
    }

    if (participant.getId() !== '922922') {
      js += igActivityLoggingJavascriptString;
    }

    if (participant.shouldDemetricate()) {
      js += demetricatorJavascriptString;
    }
    return js;
  }, [isDemo]); // recompute if demo status changes

  useEffect(() => {
    if (__DEV__) console.log('Loaded Instagram Screen.');
  }, []);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;

      const onBackPress = () => {
        if (webViewCanGoBackRef.current) {
          webViewRef.current?.goBack();
        } else {
          setTimeout(() => {
            numberOfBackPressRef.current = 0;
          }, 2000);
          if (numberOfBackPressRef.current === 0) {
            numberOfBackPressRef.current += 1;
          } else if (numberOfBackPressRef.current === 1) {
            BackHandler.exitApp();
          }
        }
        return true;
      };

      const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => sub.remove();
    }, []),
  );

  const handleMessage = useCallback((event: any) => {
    let message: any;
    try {
      message = JSON.parse(event?.nativeEvent?.data);
    } catch {
      if (__DEV__) console.warn('WebView sent non-JSON message:', event?.nativeEvent?.data);
      return;
    }

    if (message.type === 'THEME_CHANGE') {
      setWebTheme(message.theme);
      return;
    }
    if (message.type === 'INSTAGRAM_USER_DETAILS') {
      if (__DEV__) console.log('INSTAGRAM_USER_DETAILS', message);
      const details = message?.instagramUserDetails;
      participant.postInstagramLoginSetup(details.instagramId, details.instagramHandle);
    }
    if (message.type === 'INSTAGRAM_ACTIVITY_LOG') {
      participant.postLogs([{
        type: 'INSTAGRAM_ACTIVITY_LOG',
        data: message,
        time: message?.time,
      }]);
    }
    if (message.type === 'TEST') {
      if (__DEV__) console.log(message);
    }
  }, []);

  const handleNavigationStateChange = useCallback((navState: WebViewNavigation) => {
    webViewCanGoBackRef.current = navState.canGoBack;
  }, []);

  const handleShouldStartLoadWithRequest = useCallback((event: any) => {
    if (event.url.startsWith(INSTAGRAM_EXTERNAL_URL_BASE)) {
      Linking.openURL(event.url);
      return false;
    }
    return true;
  }, []);

  const renderLoading = useCallback(() => {
    return (
      <View
        style={{
          width: '100%',
          height: '100%',
          position: 'absolute',
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#ffffff',
        }}>
        <RotatingLogo />
      </View>
    );
  }, []);

  const isDemoDark = isDemo && webTheme === 'dark';
  const Container = isDemo ? View : SafeAreaView;
  const bgColor = isDemo ? (isDemoDark ? '#000000' : '#ffffff') : '#ffffff';
  const topPad = isDemo ? (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 50) : 0;

  return (
    <Container style={[styles.safeAreaView, { backgroundColor: bgColor, paddingTop: topPad }]}>
      <StatusBar
        barStyle={isDemo ? (isDemoDark ? 'light-content' : 'dark-content') : 'dark-content'}
        backgroundColor={bgColor}
      />
      <WebView
        source={source}
        style={styles.webView}
        ref={webViewRef}
        allowsBackForwardNavigationGestures={true}
        onMessage={handleMessage}
        onShouldStartLoadWithRequest={handleShouldStartLoadWithRequest}
        startInLoadingState={true}
        renderLoading={renderLoading}
        onError={error => {
          if (__DEV__) console.log('[WebviewError]:', error);
        }}
        setSupportMultipleWindows={false}
        onNavigationStateChange={handleNavigationStateChange}
        pullToRefreshEnabled={true}
        injectedJavaScript={injectedJavaScript}
        allowsFullscreenVideo={true}
      />
    </Container>
  );
};

const styles = StyleSheet.create({
  safeAreaView: { flex: 1 },
  webView: { flex: 1 },
});

export default InstagramScreen;
