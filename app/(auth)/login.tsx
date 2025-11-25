
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { router } from 'expo-router';

// --- Colores y Constantes de Estilo ---
const COLORS = {
  primary: '#388E3C', // Un verde más oscuro y sereno
  background: '#F5F5F5',
  white: '#FFFFFF',
  text: '#333333',
  textSecondary: '#757575',
  danger: '#D32F2F',
  grey: '#BDBDBD',
  accent: '#FFC107',
};

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const auth = getAuth();

  const handleLogin = () => {
    if (!email || !password) {
        return Alert.alert('🔒 Campos Vacíos', 'Por favor, introduce tu correo y contraseña.');
    }
    signInWithEmailAndPassword(auth, email, password)
      .catch((error) => {
        Alert.alert("❌ Error de Inicio de Sesión", "El correo electrónico o la contraseña son incorrectos. Por favor, inténtalo de nuevo.");
      });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.keyboardView}>
        <View style={styles.container}>
            <Text style={styles.title}>¡Bienvenido de Nuevo! 👋</Text>
            <Text style={styles.subtitle}>Inicia sesión para ver tus tareas</Text>

            <View style={styles.card}>
                <TextInput
                    style={styles.input}
                    placeholder="Correo Electrónico"
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                />
                <TextInput
                    style={styles.input}
                    placeholder="Contraseña"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />
                <TouchableOpacity style={styles.button} onPress={handleLogin}>
                    <Text style={styles.buttonText}>Iniciar Sesión</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.footer}>
                <Text style={styles.footerText}>¿No tienes una cuenta? </Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/register')}>
                    <Text style={styles.link}>Regístrate aquí</Text>
                </TouchableOpacity>
            </View>
        </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
    keyboardView: { flex: 1, backgroundColor: COLORS.background },
    container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: COLORS.background },
    title: { fontSize: 32, fontWeight: 'bold', color: COLORS.primary, textAlign: 'center', marginBottom: 8 },
    subtitle: { fontSize: 16, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 30 },
    card: { backgroundColor: COLORS.white, borderRadius: 16, padding: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 5 },
    input: { height: 50, backgroundColor: '#F7F7F7', borderRadius: 8, paddingHorizontal: 16, fontSize: 16, marginBottom: 16, borderColor: COLORS.grey, borderWidth: 1 },
    button: { backgroundColor: COLORS.primary, borderRadius: 8, paddingVertical: 16, alignItems: 'center' },
    buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 18 },
    footer: { flexDirection: 'row', marginTop: 30, justifyContent: 'center', alignItems: 'center' },
    footerText: { color: COLORS.textSecondary, fontSize: 14 },
    link: { color: COLORS.accent, fontWeight: 'bold', fontSize: 14 },
});

export default Login;
