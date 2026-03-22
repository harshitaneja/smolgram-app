import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Linking,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SERVER_URL } from '../../config';
import { WebView } from 'react-native-webview';
import { useTheme } from '../../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

const { width } = Dimensions.get('window');

type Props = NativeStackScreenProps<RootStackParamList, 'Consent'>;

const ConsentScreen = ({ navigation }: Props) => {
  const { colors } = useTheme();
  const TERMS_URL = `${SERVER_URL}/views/client/termsAndConditions`;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [webViewLoaded, setWebViewLoaded] = useState(false);
  const [webViewError, setWebViewError] = useState(false);
  const [webViewKey, setWebViewKey] = useState(0);

  useEffect(() => {
    if (__DEV__) console.log('Loaded Consent Screen.');
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, []);

  function accept() {
    navigation.navigate('Setup');
  }

  function decline() {
    Alert.alert(
      'Consent Required',
      'Participation in this research study requires agreeing to the terms and conditions. You may review them again before deciding.',
      [{ text: 'OK', style: 'default' }],
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.bg} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={[styles.backButton, { backgroundColor: colors.bgSecondary }]}>
          <Text style={[styles.backText, { color: colors.text }]}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.stepLabel, { color: colors.textSecondary }]}>Step 2 of 3</Text>
        </View>
        <View style={styles.backButton} />
      </View>

      {/* Title */}
      <Animated.View style={[styles.titleSection, { opacity: fadeAnim }]}>
        <Text style={[styles.title, { color: colors.text }]}>Terms & Consent</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Please review the terms and conditions for this research study
        </Text>
      </Animated.View>

      {/* WebView container */}
      <View style={[styles.webViewContainer, { backgroundColor: colors.bgSecondary, borderColor: colors.border }]}>
        {!webViewLoaded && !webViewError && (
          <View style={[styles.loadingOverlay, { backgroundColor: colors.bgSecondary }]}>
            <ActivityIndicator size="large" color={colors.text} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>Loading terms...</Text>
          </View>
        )}
        {webViewError && (
          <View style={[styles.loadingOverlay, { backgroundColor: colors.bgSecondary }]}>
            <Text style={{ fontSize: 36, marginBottom: 16 }}>⚠️</Text>
            <Text style={[styles.loadingText, { color: colors.textSecondary, marginBottom: 16 }]}>
              Failed to load terms
            </Text>
            <TouchableOpacity
              onPress={() => {
                setWebViewError(false);
                setWebViewLoaded(false);
                setWebViewKey(k => k + 1);
              }}
              style={[styles.retryButton, { backgroundColor: colors.buttonBg }]}>
              <Text style={{ color: colors.buttonText, fontWeight: '600', fontSize: 14 }}>Retry</Text>
            </TouchableOpacity>
          </View>
        )}
        <WebView
          key={webViewKey}
          style={styles.webView}
          startInLoadingState={false}
          onLoadEnd={() => { setWebViewLoaded(true); setWebViewError(false); }}
          onError={() => setWebViewError(true)}
          onShouldStartLoadWithRequest={(event) => {
            if (event.url !== TERMS_URL) {
              Linking.openURL(event.url);
              return false;
            }
            return true;
          }}
          source={{ uri: TERMS_URL }}
        />
      </View>

      {/* Buttons */}
      <View style={styles.buttonsContainer}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={decline}
          style={[styles.declineButton, { backgroundColor: colors.bgSecondary }]}>
          <Text style={[styles.declineText, { color: colors.textSecondary }]}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={accept}
          style={[styles.acceptButton, { backgroundColor: colors.buttonBg }]}>
          <Text style={[styles.acceptText, { color: colors.buttonText }]}>I Agree</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 56 : 16,
    paddingBottom: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backText: {
    fontSize: 22,
  },
  headerCenter: {
    alignItems: 'center',
  },
  stepLabel: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  titleSection: {
    paddingHorizontal: 32,
    paddingTop: 16,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  webViewContainer: {
    flex: 1,
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
  },
  webView: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
  },
  buttonsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    gap: 12,
  },
  declineButton: {
    flex: 1,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineText: {
    fontSize: 16,
    fontWeight: '600',
  },
  acceptButton: {
    flex: 2,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  acceptText: {
    fontSize: 16,
    fontWeight: '600',
  },
  retryButton: {
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
});

export default ConsentScreen;
