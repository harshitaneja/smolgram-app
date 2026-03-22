import React, { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import WelcomeScreen from './screens/welcomeScreen';
import AuthenticationScreen from './screens/authenticationScreen';
import ConsentScreen from './screens/consentScreen';
import InstagramScreen from './screens/instagramScreen';
import SetupScreen from './screens/setupScreen';
import StudyOverScreen from './screens/studyOverScreen';
import ErrorBoundary from './ErrorBoundary';

import { participant } from './state';

export type RootStackParamList = {
  Welcome: undefined;
  Authentication: undefined;
  Consent: undefined;
  Setup: undefined;
  Instagram: undefined;
  StudyOver: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

SplashScreen.preventAutoHideAsync();

const LightNavTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: '#ffffff', card: '#ffffff' },
};

const DarkNavTheme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: '#000000', card: '#000000' },
};

const App = () => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const [participantState, setParticipantState] = useState<string | null>(null);

  useEffect(() => {
    async function init() {
      // await participant.reset();
      await participant.init();
      setParticipantState(participant.getStatus());
      SplashScreen.hideAsync();
    }

    const unsubscribe = participant.subscribe((status) => {
      if (__DEV__) console.log('onParticipantStatusChange', status);
      setParticipantState(status);
    });

    init();
    return unsubscribe;
  }, []);

  if (!participantState) return null;

  const bg = isDark ? '#000000' : '#ffffff';

  return (
    <ErrorBoundary>
      <NavigationContainer theme={isDark ? DarkNavTheme : LightNavTheme}>
        <Stack.Navigator
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: bg },
            animation: 'fade',
          }}>
          {participantState === 'NOT_STARTED' ? (
            <>
              <Stack.Screen name="Welcome" component={WelcomeScreen} />
              <Stack.Screen name="Authentication" component={AuthenticationScreen} />
              <Stack.Screen name="Consent" component={ConsentScreen} />
              <Stack.Screen name="Setup" component={SetupScreen} />
            </>
          ) : participantState === 'ACTIVE' ? (
            <Stack.Screen name="Instagram" component={InstagramScreen} />
          ) : participantState === 'COMPLETED' ? (
            <Stack.Screen name="StudyOver" component={StudyOverScreen} />
          ) : null}
        </Stack.Navigator>
      </NavigationContainer>
    </ErrorBoundary>
  );
};

export default App;
