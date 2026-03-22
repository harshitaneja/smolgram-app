import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useTheme } from '../../theme';

const StudyOverScreen = () => {
  const { colors, isDark } = useTheme();
  const { width } = useWindowDimensions();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;
  const logoScale = useRef(new Animated.Value(0.9)).current;

  useEffect(() => {
    if (__DEV__) console.log('Loaded Study Over Screen.');
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 5,
        tension: 80,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.bg} />

      <View style={styles.topSpacer} />

      <Animated.View
        style={[
          styles.content,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}>
        {/* Celebration icon */}
        <View style={[styles.celebrationCircle, { backgroundColor: isDark ? '#1a2e1a' : '#f0fdf4' }]}>
          <Text style={styles.celebrationEmoji}>🎉</Text>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Study Complete</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Thank you for your valuable contribution to our research. Your
          participation helps us better understand social media experiences.
        </Text>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: colors.border }]} />

        {/* Logo */}
        <Animated.View style={{ transform: [{ scale: logoScale }] }}>
          <Image
            source={require('../../assets/smolgram-logo.png')}
            style={[styles.logo, { width: width * 0.3, height: width * 0.3 }]}
            resizeMode="contain"
          />
        </Animated.View>

        <Text style={[styles.footerText, { color: colors.textMuted }]}>
          You may now close this app.{'\n'}If you have questions, contact the research team.
        </Text>
      </Animated.View>

      <View style={styles.bottomSpacer} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 40,
  },
  topSpacer: {
    flex: 1,
  },
  content: {
    alignItems: 'center',
  },
  celebrationCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  celebrationEmoji: {
    fontSize: 42,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 23,
    marginBottom: 32,
  },
  divider: {
    width: 48,
    height: 3,
    borderRadius: 1.5,
    marginBottom: 32,
  },
  logo: {
    marginBottom: 24,
  },
  footerText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  bottomSpacer: {
    flex: 1.2,
  },
});

export default StudyOverScreen;
