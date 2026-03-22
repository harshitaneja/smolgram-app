import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { useTheme } from '../../theme';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../../App';

type Props = NativeStackScreenProps<RootStackParamList, 'Welcome'>;

const WelcomeScreen = ({ navigation }: Props) => {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const logoScale = useRef(new Animated.Value(0.8)).current;
  const buttonAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (__DEV__) console.log('Loaded Welcome Screen.');
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoScale, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(buttonAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  return (
    <View style={[styles.container, { backgroundColor: colors.bg }]}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.bg} />

      <View style={styles.topSection} />

      <Animated.View
        style={[
          styles.logoContainer,
          { opacity: fadeAnim, transform: [{ scale: logoScale }] },
        ]}>
        <Image
          source={require('../../assets/smolgram-logo.png')}
          style={{ width: width * 0.45, height: width * 0.45 }}
          resizeMode="contain"
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.textContainer,
          { opacity: fadeAnim, transform: [{ translateY: slideAnim }] },
        ]}>
        <Text style={[styles.title, { color: colors.textSecondary }]}>Welcome to</Text>
        <Text style={[styles.brandName, { color: colors.text }]}>Smolgram</Text>
      </Animated.View>

      <Animated.View style={[styles.buttonContainer, { opacity: buttonAnim }]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Authentication')}
          style={[styles.button, { backgroundColor: colors.buttonBg }]}>
          <Text style={[styles.buttonText, { color: colors.buttonText }]}>Get Started</Text>
          <Text style={[styles.buttonArrow, { color: colors.buttonText }]}>→</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 32,
  },
  topSection: {
    flex: 0.8,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  textContainer: {
    alignItems: 'center',
    marginBottom: 48,
  },
  title: {
    fontSize: 18,
    fontWeight: '400',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  brandName: {
    fontSize: 38,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginBottom: 16,
  },
  buttonContainer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 60,
  },
  button: {
    paddingVertical: 18,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  buttonArrow: {
    fontSize: 20,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default WelcomeScreen;
