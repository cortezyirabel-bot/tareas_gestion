
import React, { useState, useEffect } from 'react';
import { View, Text, Button, StyleSheet, FlatList, Alert, TouchableOpacity } from 'react-native';
import { getAuth, signOut } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, query, orderBy, where, doc, updateDoc } from 'firebase/firestore';
import { router } from 'expo-router';

const UserHome = () => {
  const auth = getAuth();
  const db = getFirestore();
  const [tasks, setTasks] = useState<any[]>([]);
  const [user, setUser] = useState(auth.currentUser);

  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged(currentUser => {
        setUser(currentUser);
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return; // Don't query if user is not logged in

    const q = query(
        collection(db, "tasks"), 
        where("assignedTo", "==", user.uid), 
        orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const tasksData: any[] = [];
      querySnapshot.forEach((doc) => {
        tasksData.push({ ...doc.data(), id: doc.id });
      });
      setTasks(tasksData);
    });

    return () => unsubscribe();
  }, [user]);

  const handleLogout = () => {
    signOut(auth).then(() => router.replace('/login'));
  };

  const toggleComplete = async (task: any) => {
    if (!auth.currentUser) return;
    const taskRef = doc(db, "tasks", task.id);
    try {
      await updateDoc(taskRef, {
        completed: !task.completed,
        completedAt: !task.completed ? new Date() : null,
        completedBy: !task.completed ? auth.currentUser.uid : null,
      });
    } catch (error) {
      console.error("Error updating task: ", error);
      Alert.alert('Error updating task');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>My Assigned Tasks</Text>
      <FlatList
        data={tasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={[styles.taskItem, item.completed && styles.completedTask]}>
            <View style={{ flex: 1 }}>
                <Text style={styles.taskName}>{item.name}</Text>
                <Text>{item.description}</Text>
            </View>
            <TouchableOpacity 
                style={[styles.completeButton, item.completed ? styles.completedButton : styles.incompleteButton]}
                onPress={() => toggleComplete(item)}>
                <Text style={styles.completeButtonText}>{item.completed ? 'Completed' : 'Complete'}</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>You have no tasks assigned.</Text>}
      />
      <View style={styles.logoutButton}>
        <Button title="Logout" onPress={handleLogout} color="red"/>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 16, paddingTop: 50 },
  title: { fontSize: 24, marginBottom: 20, textAlign: 'center', fontWeight: 'bold' },
  taskItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#ccc', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  completedTask: { backgroundColor: '#e0e0e0' },
  taskName: { fontSize: 18, fontWeight: 'bold' },
  completeButton: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 5 },
  incompleteButton: { backgroundColor: '#4CAF50' },
  completedButton: { backgroundColor: '#888' },
  completeButtonText: { color: 'white', fontWeight: 'bold' },
  logoutButton: { marginTop: 20 },
  emptyText: { textAlign: 'center', marginTop: 20, fontStyle: 'italic' },
});

export default UserHome;
