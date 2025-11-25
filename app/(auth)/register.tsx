
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { getAuth, createUserWithEmailAndPassword } from 'firebase/auth';
import { getFirestore, doc, setDoc } from 'firebase/firestore';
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

const Register = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const auth = getAuth();
  const db = getFirestore();

  const handleRegister = () => {
    if (!email || !password || !confirmPassword) {
        return Alert.alert('📝 Campos Incompletos', 'Por favor, rellena todos los campos.');
    }
    if (password !== confirmPassword) {
      return Alert.alert("🔒 Las contraseñas no coinciden", "Asegúrate de que ambas contraseñas sean iguales.");
    }

    createUserWithEmailAndPassword(auth, email, password)
      .then((userCredential) => {
        const user = userCredential.user;
        setDoc(doc(db, "users", user.uid), {
          email: user.email, role: 'user', createdAt: new Date()
        })
        .then(() => {
            Alert.alert('✅ ¡Registro Exitoso!', 'Tu cuenta ha sido creada. Ahora puedes iniciar sesión.');
            router.replace('/(auth)/login');
        })
        .catch((error) => {
             Alert.alert("❌ Error de Base de Datos", "Hubo un problema al guardar tus datos.");
        });
      })
      .catch((error) => {
        let friendlyMessage = "Ocurrió un error durante el registro.";
        if (error.code === 'auth/email-already-in-use') {
            friendlyMessage = "Este correo electrónico ya está registrado. Intenta iniciar sesión.";
        }
        Alert.alert("❌ Error de Registro", friendlyMessage);
      });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.keyboardView}>
        <View style={styles.container}>
            <Text style={styles.title}>Crea tu Cuenta ✨</Text>
            <Text style={styles.subtitle}>Únete para empezar a gestionar tareas</Text>

            <View style={styles.card}>
                <TextInput style={styles.input} placeholder="Correo Electrónico" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
                <TextInput style={styles.input} placeholder="Contraseña (mín. 6 caracteres)" value={password} onChangeText={setPassword} secureTextEntry />
                <TextInput style={styles.input} placeholder="Confirmar Contraseña" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
                <TouchableOpacity style={styles.button} onPress={handleRegister}>
                    <Text style={styles.buttonText}>Crear Cuenta</Text>
                </TouchableOpacity>
            </View>

            <View style={styles.footer}>
                <Text style={styles.footerText}>¿Ya tienes una cuenta? </Text>
                <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
                    <Text style={styles.link}>Inicia Sesión</Text>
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

export default Register;
