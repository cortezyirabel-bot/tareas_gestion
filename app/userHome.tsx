
import React, { useState, useEffect } from 'react';
import { View, Text, Button, StyleSheet, FlatList, Alert, TouchableOpacity, ScrollView } from 'react-native';
import { getAuth, signOut } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, query, orderBy, where, doc, updateDoc } from 'firebase/firestore';
import { router } from 'expo-router';

// --- Colores y Constantes de Estilo ---
const COLORS = {
  primary: '#388E3C', // Un verde más oscuro y sereno
  primaryLight: '#C8E6C9',
  accent: '#FFC107', // Ámbar para acentos
  text: '#333333',
  textSecondary: '#757575',
  background: '#F5F5F5',
  white: '#FFFFFF',
  danger: '#D32F2F',
  grey: '#BDBDBD',
  success: '#4CAF50',
  lightGrey: '#EEEEEE'
};

const UserHome = () => {
  const auth = getAuth();
  const db = getFirestore();
  const [tasks, setTasks] = useState<any[]>([]);
  const [user, setUser] = useState(auth.currentUser);

  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged(setUser);
    return unsubscribeAuth;
  }, []);

  useEffect(() => {
    if (!user) return;

    const q = query(
      collection(db, "tasks"),
      where("assignedTo", "==", user.uid),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
    });

    return unsubscribe;
  }, [user]);

  const handleLogout = () => signOut(auth).then(() => router.replace('/login'));

  const toggleComplete = async (task: any) => {
    if (!auth.currentUser) return;
    const taskRef = doc(db, "tasks", task.id);
    try {
      await updateDoc(taskRef, {
        completed: !task.completed,
        completedAt: !task.completed ? new Date() : null,
        completedBy: !task.completed ? auth.currentUser.uid : null,
      });
      Alert.alert('✅ Tarea Actualizada', `La tarea "${task.name}" se ha marcado como ${!task.completed ? 'completa' : 'pendiente'}.`);
    } catch (error) {
      Alert.alert('❌ Error', 'No se pudo actualizar la tarea.');
    }
  };

  const renderTaskItem = ({ item }: { item: any }) => (
    <View style={[styles.card, item.completed && styles.completedCard]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{item.name}</Text>
        {item.description && <Text style={styles.cardDescription}>{item.description}</Text>}
        <Text style={styles.date}>Asignada: {new Date(item.createdAt.seconds * 1000).toLocaleDateString()}</Text>
      </View>
      <TouchableOpacity
        style={[styles.button, item.completed ? styles.completedButton : styles.incompleteButton]}
        onPress={() => toggleComplete(item)}>
        <Text style={styles.buttonText}>{item.completed ? '✅ Completada' : '⏳ Marcar como Completa'}</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
        <View style={styles.header}>
            <Text style={styles.title}>👋 Mis Tareas</Text>
            <TouchableOpacity onPress={handleLogout}>
                <Text style={styles.logoutText}>🚪 Salir</Text>
            </TouchableOpacity>
        </View>

        <FlatList
            data={tasks}
            renderItem={renderTaskItem}
            keyExtractor={(item) => item.id}
            scrollEnabled={false}
            ListEmptyComponent={() => (
                <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>🎉 ¡Todo en orden! 🎉</Text>
                    <Text style={styles.emptySubText}>No tienes tareas asignadas por el momento.</Text>
                </View>
            )}
        />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
    scrollView: { flex: 1, backgroundColor: COLORS.background },
    container: { padding: 16 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    title: { fontSize: 24, fontWeight: 'bold', color: COLORS.text },
    logoutText: { color: COLORS.danger, fontWeight: 'bold', fontSize: 16 },
    card: { backgroundColor: COLORS.white, borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    completedCard: { backgroundColor: COLORS.primaryLight, shadowOpacity: 0.05 },
    cardTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginBottom: 4 },
    cardDescription: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 8 },
    date: { fontSize: 12, color: COLORS.textSecondary, fontStyle: 'italic' },
    button: { borderRadius: 8, paddingVertical: 10, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', marginLeft: 10 },
    incompleteButton: { backgroundColor: COLORS.success },
    completedButton: { backgroundColor: COLORS.grey },
    buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 14 },
    emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 50, padding: 20, backgroundColor: COLORS.white, borderRadius: 12 },
    emptyText: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary, marginBottom: 8 },
    emptySubText: { fontSize: 16, color: COLORS.textSecondary, textAlign: 'center' },
});

export default UserHome;
