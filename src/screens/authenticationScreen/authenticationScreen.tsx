import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
  useWindowDimensions,
} from 'react-native';
import { participant } from '../../state';
import { useTheme } from '../../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';
const CODE_LENGTH = 6;

// Animated cell that pulses during loading
const PulsingCell = ({ filled, isActive, isLoading, isError, digit, colors, cellSize }: any) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (isLoading && filled) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 0.5, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 600, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        ]),
      ).start();
    } else {
      pulseAnim.stopAnimation();
      pulseAnim.setValue(1);
    }
  }, [isLoading, filled]);

  return (
    <Animated.View
      style={[
        styles.cell,
        { backgroundColor: colors.bgSecondary, opacity: isLoading && filled ? pulseAnim : 1, width: cellSize },
        filled && !isError && { backgroundColor: colors.bgElevated, borderColor: colors.border },
        isActive && { borderColor: colors.accent, backgroundColor: colors.bg },
        isError && filled && { borderColor: colors.error, backgroundColor: colors.isDark ? '#2a1215' : '#fef2f2' },
      ]}>
      <Text
        style={[
          styles.cellText,
          { color: colors.text },
          isError && { color: colors.error },
        ]}>
        {digit || ''}
      </Text>
      {isActive && (
        <BlinkingCursor color={colors.accent} />
      )}
    </Animated.View>
  );
};

// Blinking cursor
const BlinkingCursor = ({ color }: { color: string }) => {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0, duration: 500, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 500, useNativeDriver: true }),
      ]),
    ).start();
  }, []);
  return (
    <Animated.View style={[styles.cursor, { backgroundColor: color, opacity }]} />
  );
};

type Props = NativeStackScreenProps<RootStackParamList, 'Authentication'>;

const AuthenticationScreen = ({ navigation }: Props) => {
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const cellSize = (width - 64 - 50) / CODE_LENGTH;
  const [code, setCode] = useState('');
  const [authState, setAuthState] = useState<'idle' | 'loading' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const logoAnim = useRef(new Animated.Value(0)).current;
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    Animated.stagger(150, [
      Animated.spring(logoAnim, { toValue: 1, friction: 6, tension: 80, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start(() => {
      setTimeout(() => inputRef.current?.focus(), 200);
    });
  }, []);

  useEffect(() => {
    if (code.length === CODE_LENGTH) authenticate();
  }, [code]);

  function shake() {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 12, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -12, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 4, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }

  async function authenticate() {
    try {
      Keyboard.dismiss();
      setAuthState('loading');
      setErrorMessage(null);
      await participant.authenticate(code);
      navigation.navigate('Consent');
    } catch (error: any) {
      setAuthState('error');
      shake();
      if (error.code === 'AUTH_FAILURE') {
        setErrorMessage('Invalid code. Try again.');
      } else if (error.code === 'NETWORK_ERROR') {
        setErrorMessage('Can\'t reach server');
      } else {
        setErrorMessage('Something went wrong');
      }
      setTimeout(() => {
        setCode('');
        setAuthState('idle');
        setErrorMessage(null);
        inputRef.current?.focus();
      }, 2000);
    }
  }

  const digits = code.split('');
  const colorsWithDark = { ...colors, isDark };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.bg }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <StatusBar barStyle={colors.statusBar} backgroundColor={colors.bg} />

        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={[styles.backButton, { backgroundColor: colors.bgSecondary }]}>
            <Text style={[styles.backText, { color: colors.text }]}>←</Text>
          </TouchableOpacity>

          {/* Step indicator */}
          <View style={styles.stepRow}>
            {[0, 1, 2].map(i => (
              <View
                key={i}
                style={[
                  styles.stepDot,
                  { backgroundColor: i <= 0 ? colors.accent : colors.border },
                  i === 0 && styles.stepDotActive,
                ]}
              />
            ))}
          </View>
          <View style={{ width: 44 }} />
        </View>

        {/* Logo */}
        <Animated.View
          style={[
            styles.logoContainer,
            {
              opacity: logoAnim,
              transform: [{ scale: logoAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1] }) }],
            },
          ]}>
          <View style={[styles.logoCircle, { backgroundColor: isDark ? '#1a1a1a' : '#f5f5f5', width: width * 0.26, height: width * 0.26, borderRadius: (width * 0.26) / 2 }]}>
            <Image
              source={require('../../assets/smolgram-logo.png')}
              style={{ width: width * 0.16, height: width * 0.16 }}
              resizeMode="contain"
            />
          </View>
        </Animated.View>

        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          <Text style={[styles.title, { color: colors.text }]}>Enter Code</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Your 6-digit participant code
          </Text>

          <TouchableOpacity
            activeOpacity={1}
            onPress={() => inputRef.current?.focus()}>
            <Animated.View
              style={[styles.codeContainer, { transform: [{ translateX: shakeAnim }] }]}>
              {Array.from({ length: CODE_LENGTH }).map((_, i) => (
                <PulsingCell
                  key={i}
                  filled={i < digits.length}
                  isActive={i === digits.length && authState === 'idle'}
                  isLoading={authState === 'loading'}
                  isError={authState === 'error'}
                  digit={digits[i]}
                  colors={colorsWithDark}
                  cellSize={cellSize}
                />
              ))}
            </Animated.View>
          </TouchableOpacity>

          <TextInput
            ref={inputRef}
            value={code}
            onChangeText={(t) => {
              if (authState === 'idle' && t.length <= CODE_LENGTH) setCode(t);
            }}
            keyboardType="number-pad"
            maxLength={CODE_LENGTH}
            style={styles.hiddenInput}
          />

          {/* Status: replaces spinner with contextual text */}
          <View style={styles.statusArea}>
            {authState === 'loading' && (
              <Text style={[styles.statusText, { color: colors.textSecondary }]}>Verifying…</Text>
            )}
            {errorMessage && (
              <Text style={[styles.errorText, { color: colors.error }]}>{errorMessage}</Text>
            )}
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </TouchableWithoutFeedback>
  );
};

const CELL_SIZE_FALLBACK = 48;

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
  stepRow: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  stepDotActive: {
    width: 20,
    borderRadius: 4,
  },
  logoContainer: {
    alignItems: 'center',
    marginTop: 16,
    marginBottom: 28,
  },
  logoCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    marginBottom: 32,
  },
  codeContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  cell: {
    height: 58,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  cellText: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 1,
  },
  cursor: {
    position: 'absolute',
    bottom: 14,
    width: 2,
    height: 20,
    borderRadius: 1,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0,
    height: 0,
    width: 0,
  },
  statusArea: {
    marginTop: 24,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    fontSize: 14,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  errorText: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AuthenticationScreen;
