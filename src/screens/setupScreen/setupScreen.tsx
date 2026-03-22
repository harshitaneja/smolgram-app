import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Linking,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { participant } from '../../state';
import {
  requestTrackingPermissionsAsync,
  getTrackingPermissionsAsync,
} from 'expo-tracking-transparency';
import { useTheme } from '../../theme';

const { width } = Dimensions.get('window');
type PermissionStatus = 'undetermined' | 'denied' | 'granted' | 'unknown';

const SetupScreen = () => {
  const { colors } = useTheme();
  const [setupStatus, setSetupState] = useState<'setting_up' | 'done'>('setting_up');
  const [currentPermissionStatus, setCurrentPermissionStatus] =
    useState<PermissionStatus>('unknown');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (__DEV__) console.log('Loaded Setup Screen.');
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
    setup();
  }, []);

  useEffect(() => {
    if (setupStatus === 'done') {
      onSetupComplete();
    }
  }, [setupStatus]);

  useEffect(() => {
    if (__DEV__) console.log('Current permission status:', currentPermissionStatus);
    if (currentPermissionStatus === 'undetermined') {
      requestTrackingPermission();
    }
  }, [currentPermissionStatus]);

  async function onSetupComplete() {
    if (__DEV__) console.log('Setup complete');
    await checkTrackingPermission();
  }

  async function checkTrackingPermission() {
    try {
      const { status } = await getTrackingPermissionsAsync();
      setCurrentPermissionStatus(status as PermissionStatus);
    } catch (error) {
      if (__DEV__) console.log('Error checking tracking permission', error);
    }
  }

  async function requestTrackingPermission() {
    try {
      const { status } = await requestTrackingPermissionsAsync();
      setCurrentPermissionStatus(status as PermissionStatus);
    } catch (error) {
      if (__DEV__) console.log('Error requesting tracking permission', error);
    }
  }

  async function setup() {
    try {
      if (__DEV__) console.log('Setup');
      await participant.setup();
      setSetupState('done');
    } catch (error) {
      setErrorMessage('Setup failed. Please contact support.');
      if (__DEV__) console.error('Setup failed:', error);
    }
  }

  // Permission denied — show a clean prompt
  if (currentPermissionStatus === 'denied') {
    return (
      <View style={[styles.container, { backgroundColor: colors.bg }]}>
        <StatusBar barStyle={colors.statusBar} backgroundColor={colors.bg} />
        <View style={styles.center}>
          <Text style={styles.permIcon}>🔒</Text>
          <Text style={[styles.permTitle, { color: colors.text }]}>Enable Tracking</Text>
          <Text style={[styles.permSub, { color: colors.textSecondary }]}>
            Please allow tracking in Settings to continue.
          </Text>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => Linking.openSettings()}
            style={[styles.settingsBtn, { backgroundColor: colors.buttonBg }]}>
            <Text style={[styles.settingsBtnText, { color: colors.buttonText }]}>Open Settings</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Default — loading / done
  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.bg} />
      <Animated.View style={[styles.center, { opacity: fadeAnim }]}>
        <Image
          source={require('../../assets/smolgram-logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />
        <ActivityIndicator
          size="small"
          color={setupStatus === 'done' ? 'transparent' : colors.textMuted}
          style={{ marginTop: 32 }}
        />
        {errorMessage && (
          <Text style={[styles.error, { color: colors.error }]}>{errorMessage}</Text>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  logo: {
    width: width * 0.35,
    height: width * 0.35,
  },
  permIcon: {
    fontSize: 48,
    marginBottom: 20,
  },
  permTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 8,
  },
  permSub: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 28,
  },
  settingsBtn: {
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 14,
  },
  settingsBtnText: {
    fontSize: 15,
    fontWeight: '600',
  },
  error: {
    marginTop: 20,
    fontSize: 14,
    textAlign: 'center',
  },
});

export default SetupScreen;
