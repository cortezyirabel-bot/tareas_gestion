
import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import 'react-native-reanimated';
import { useEffect, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, initializeAuth, onAuthStateChanged, User, getReactNativePersistence } from 'firebase/auth';
import { getFirestore, doc, getDoc } from 'firebase/firestore';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import firebaseConfig from '../firebaseConfig'; // Adjust path if necessary

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});

const db = getFirestore(app);

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(auth)/login',
};

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (initializing) {
        setInitializing(false);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (initializing) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (user) {
      // Usuario ha iniciado sesión.
      const userDocRef = doc(db, "users", user.uid);
      getDoc(userDocRef).then((docSnap) => {
        let role = 'user'; // Rol por defecto
        if (docSnap.exists()) {
          role = docSnap.data().role || 'user';
        } else {
          console.warn("El documento del usuario no existe en Firestore, se asume rol 'user'.");
        }

        // Redirigir según el rol
        if (role === 'admin') {
          router.replace('/adminHome');
        } else {
          router.replace('/userHome');
        }
      });
    } else {
      // Usuario no ha iniciado sesión.
      // Si no está ya en el grupo de autenticación, redirigirlo a login.
      if (!inAuthGroup) {
        router.replace('/(auth)/login');
      }
    }
  }, [user, initializing, segments]);

  // Muestra una pantalla de carga mientras se verifica la sesión
  if (initializing) {
    return <ThemedView style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}><ThemedText>Cargando...</ThemedText></ThemedView>;
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack>
        {/* Las pantallas de autenticación no necesitan cabecera */}
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        {/* Las siguientes pantallas son parte del stack principal */}
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
        <Stack.Screen name="adminHome" options={{ headerShown: false }} />
        <Stack.Screen name="userHome" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}

export default function RootLayout() {
    return <RootLayoutNav />;
}
