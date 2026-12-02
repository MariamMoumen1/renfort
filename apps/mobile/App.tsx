// Point d'entrée de l'app Extra : session (qui est connecté) + navigation.
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider } from './src/lib/session';
import { Navigation } from './src/navigation/Navigation';

export default function App() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <NavigationContainer>
          <Navigation />
        </NavigationContainer>
      </SessionProvider>
      <StatusBar style="auto" />
    </SafeAreaProvider>
  );
}