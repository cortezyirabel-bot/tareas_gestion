
import React, { useState, useEffect } from 'react';
import { View, Text, Button, StyleSheet, TextInput, Alert, FlatList, TouchableOpacity, ScrollView } from 'react-native';
import { getAuth, signOut } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Picker } from '@react-native-picker/picker';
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
};

const AdminHome = () => {
  const auth = getAuth();
  const db = getFirestore();

  const [taskName, setTaskName] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [tasks, setTasks] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [userInfoCache, setUserInfoCache] = useState<any>({});
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  useEffect(() => {
    // Suscripciones a Firestore
    const usersQuery = query(collection(db, "users"));
    const unsubscribeUsers = onSnapshot(usersQuery, (snapshot) => {
      const usersData: any[] = [];
      const userInfo: any = {};
      snapshot.forEach((doc) => {
        const userData = { ...doc.data(), id: doc.id };
        usersData.push(userData);
        userInfo[doc.id] = userData;
      });
      setAllUsers(usersData);
      setUserInfoCache(prev => ({ ...prev, ...userInfo }));
    });

    const tasksQuery = query(collection(db, "tasks"), orderBy("createdAt", "desc"));
    const unsubscribeTasks = onSnapshot(tasksQuery, (snapshot) => {
      setTasks(snapshot.docs.map(doc => ({ ...doc.data(), id: doc.id })));
    });

    return () => { unsubscribeUsers(); unsubscribeTasks(); };
  }, []);

  const handleLogout = () => signOut(auth).then(() => router.replace('/login'));

  const handleCreateTask = async () => {
    if (!taskName) return Alert.alert('📝 Nombre de Tarea Vacío', 'Por favor, introduce un nombre para la tarea.');
    try {
      await addDoc(collection(db, "tasks"), {
        name: taskName, description: taskDescription, createdAt: serverTimestamp(),
        createdBy: auth.currentUser?.uid, completed: false, assignedTo: null,
      });
      Alert.alert('✅ Tarea Creada', 'La nueva tarea está disponible en el pool.');
      setTaskName(''); setTaskDescription('');
    } catch (error) { Alert.alert('❌ Error', 'No se pudo crear la tarea.'); }
  };

  const handleUpdateAssignment = async (taskId: string) => {
    const taskRef = doc(db, "tasks", taskId);
    try {
      await updateDoc(taskRef, { assignedTo: selectedUserId });
      setEditingTaskId(null); setSelectedUserId(null);
      Alert.alert('🔄 Asignación Actualizada', 'La tarea ha sido asignada correctamente.');
    } catch (error) { Alert.alert('❌ Error', 'No se pudo actualizar la asignación.'); }
  };

  const startEditing = (task: any) => {
    setEditingTaskId(task.id);
    setSelectedUserId(task.assignedTo || null);
  };

  const renderTaskItem = ({ item }: { item: any }) => {
    const isEditing = editingTaskId === item.id;
    const assignedUserEmail = item.assignedTo ? userInfoCache[item.assignedTo]?.email : null;

    if (isEditing) {
      return (
        <View style={[styles.card, styles.editingCard]}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Picker selectedValue={selectedUserId} onValueChange={(value) => setSelectedUserId(value)} style={styles.picker}>
                <Picker.Item label="-- 🧑‍💻 Desasignar --" value={null} />
                {allUsers.map(user => <Picker.Item key={user.id} label={`👤 ${user.email}`} value={user.id} />)}
            </Picker>
            <View style={styles.buttonRow}>
                <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={() => handleUpdateAssignment(item.id)}><Text style={styles.buttonText}>Guardar ✔️</Text></TouchableOpacity>
                <TouchableOpacity style={[styles.button, styles.secondaryButton]} onPress={() => setEditingTaskId(null)}><Text style={[styles.buttonText, styles.secondaryButtonText]}>Cancelar ❌</Text></TouchableOpacity>
            </View>
        </View>
      );
    }

    return (
        <View style={styles.card}>
            <View style={{flex: 1}}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                {item.description && <Text style={styles.cardDescription}>{item.description}</Text>}
                <View style={styles.statusContainer}>
                    <Text style={styles.statusLabel}>Estado:</Text>
                    {item.completed 
                        ? <Text style={[styles.status, styles.completedStatus]}>✅ Completada por {userInfoCache[item.completedBy]?.email}</Text>
                        : assignedUserEmail 
                            ? <Text style={[styles.status, styles.assignedStatus]}>👤 Asignada a {assignedUserEmail}</Text>
                            : <Text style={[styles.status, styles.unassignedStatus]}>⚪ No Asignada</Text>
                    }
                </View>
            </View>
            {!item.completed && 
                <TouchableOpacity style={[styles.button, styles.assignButton]} onPress={() => startEditing(item)}>
                    <Text style={styles.buttonText}>{assignedUserEmail ? "🔄 Cambiar" : "➡️ Asignar"}</Text>
                </TouchableOpacity>
            }
        </View>
    );
  }

  return (
    <ScrollView style={styles.scrollView} contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>👑 Panel de Administrador</Text>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.logoutText}>🚪 Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>📝 Crear Nueva Tarea</Text>
        <TextInput style={styles.input} placeholder="Nombre de la tarea..." value={taskName} onChangeText={setTaskName} />
        <TextInput style={[styles.input, styles.multilineInput]} placeholder="Descripción (opcional)..." value={taskDescription} onChangeText={setTaskDescription} multiline />
        <TouchableOpacity style={[styles.button, styles.primaryButton]} onPress={handleCreateTask}>
            <Text style={styles.buttonText}>Añadir Tarea al Pool</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.sectionTitle}>📋 Pool de Tareas</Text>
      <FlatList data={tasks} renderItem={renderTaskItem} keyExtractor={(item) => item.id} scrollEnabled={false} />
      
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollView: { flex: 1, backgroundColor: COLORS.background },
  container: { padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 24, fontWeight: 'bold', color: COLORS.text },
  logoutText: { color: COLORS.danger, fontWeight: 'bold', fontSize: 16 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', color: COLORS.primary, marginBottom: 15, marginTop: 10 },
  card: { backgroundColor: COLORS.white, borderRadius: 12, padding: 16, marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  editingCard: { backgroundColor: '#FFFDE7' },
  input: { backgroundColor: COLORS.background, borderRadius: 8, padding: 12, fontSize: 16, marginBottom: 12, borderColor: COLORS.grey, borderWidth: 1 },
  multilineInput: { height: 80, textAlignVertical: 'top' },
  button: { borderRadius: 8, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  primaryButton: { backgroundColor: COLORS.primary },
  assignButton: { backgroundColor: COLORS.accent },
  secondaryButton: { backgroundColor: 'transparent', borderWidth: 1, borderColor: COLORS.grey },
  buttonText: { color: COLORS.white, fontWeight: 'bold', fontSize: 16 },
  secondaryButtonText: { color: COLORS.textSecondary },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 10 },
  cardTitle: { fontSize: 18, fontWeight: 'bold', color: COLORS.text, marginBottom: 8 },
  cardDescription: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 12 },
  statusContainer: { flexDirection: 'row', alignItems: 'center', marginTop: 8, flexWrap: 'wrap' },
  statusLabel: { fontWeight: 'bold', color: COLORS.textSecondary, marginRight: 6 },
  status: { fontSize: 14, fontStyle: 'italic' },
  completedStatus: { color: COLORS.primary },
  assignedStatus: { color: COLORS.accent },
  unassignedStatus: { color: COLORS.textSecondary },
  picker: { marginVertical: 10 },
});

export default AdminHome;
