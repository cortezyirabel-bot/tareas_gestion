
import React, { useState, useEffect } from 'react';
import { View, Text, Button, StyleSheet, TextInput, Alert, FlatList, TouchableOpacity } from 'react-native';
import { getAuth, signOut } from 'firebase/auth';
import { getFirestore, collection, addDoc, onSnapshot, query, orderBy, doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { Picker } from '@react-native-picker/picker';
import { router } from 'expo-router';

const AdminHome = () => {
  const auth = getAuth();
  const db = getFirestore();

  // State for task creation
  const [taskName, setTaskName] = useState('');
  const [taskDescription, setTaskDescription] = useState('');

  // State for lists and UI
  const [tasks, setTasks] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [userInfoCache, setUserInfoCache] = useState<any>({});
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Fetch Users and Tasks
  useEffect(() => {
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

    return () => {
      unsubscribeUsers();
      unsubscribeTasks();
    };
  }, []);

  const handleLogout = () => signOut(auth).then(() => router.replace('/login'));

  const handleCreateTask = async () => {
    if (!taskName) return Alert.alert('Task name is required');
    try {
      await addDoc(collection(db, "tasks"), {
        name: taskName,
        description: taskDescription,
        createdAt: serverTimestamp(),
        createdBy: auth.currentUser?.uid,
        completed: false,
        assignedTo: null, // Created as unassigned
      });
      Alert.alert('Task created successfully');
      setTaskName('');
      setTaskDescription('');
    } catch (error) {
      console.error("Error creating task: ", error);
      Alert.alert('Error creating task');
    }
  };

  const handleUpdateAssignment = async (taskId: string) => {
    const taskRef = doc(db, "tasks", taskId);
    try {
      await updateDoc(taskRef, { assignedTo: selectedUserId });
      setEditingTaskId(null);
      setSelectedUserId(null);
      Alert.alert('Task assignment updated!');
    } catch (error) {
        console.error("Error updating assignment: ", error);
        Alert.alert("Failed to update assignment.");
    }
  };

  const startEditing = (task: any) => {
    setEditingTaskId(task.id);
    setSelectedUserId(task.assignedTo || null);
  };

  const cancelEditing = () => {
    setEditingTaskId(null);
    setSelectedUserId(null);
  };

  const renderTaskItem = ({ item }: { item: any }) => {
    const isEditing = editingTaskId === item.id;
    const assignedUserEmail = item.assignedTo ? userInfoCache[item.assignedTo]?.email : null;

    if (isEditing) {
      return (
        <View style={[styles.taskItem, styles.editingItem]}>
            <Text style={styles.taskName}>{item.name}</Text>
            <Picker selectedValue={selectedUserId} onValueChange={(value) => setSelectedUserId(value)}>
                <Picker.Item label="-- Unassign --" value={null} />
                {allUsers.map(user => <Picker.Item key={user.id} label={user.email} value={user.id} />)}
            </Picker>
            <View style={styles.buttonRow}>
                <Button title="Save" onPress={() => handleUpdateAssignment(item.id)} />
                <Button title="Cancel" onPress={cancelEditing} color="grey" />
            </View>
        </View>
      );
    }

    return (
        <View style={[styles.taskItem, item.completed && styles.completedTask]}>
            <View style={{flex: 1}}>
                <Text style={styles.taskName}>{item.name}</Text>
                <Text>{item.description}</Text>
                 {assignedUserEmail ? (
                    <Text style={styles.assignedText}>Assigned to: {assignedUserEmail}</Text>
                 ) : (
                    <Text style={styles.unassignedText}>Unassigned</Text>
                 )}
                {item.completed && (
                    <Text style={styles.completedByText}>Completed by: {userInfoCache[item.completedBy]?.email}</Text>
                )}
            </View>
            {!item.completed && <Button title={assignedUserEmail ? "Change" : "Assign"} onPress={() => startEditing(item)} />}
        </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Admin Dashboard</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Create a New Task</Text>
        <TextInput style={styles.input} placeholder="Task Name" value={taskName} onChangeText={setTaskName} />
        <TextInput style={styles.input} placeholder="Task Description" value={taskDescription} onChangeText={setTaskDescription} />
        <Button title="Add Task to Pool" onPress={handleCreateTask} />
      </View>

      <View style={[styles.section, {flex: 1}]}>
        <Text style={styles.sectionTitle}>Task Pool</Text>
        <FlatList data={tasks} renderItem={renderTaskItem} keyExtractor={(item) => item.id} />
      </View>
      
      <Button title="Logout" onPress={handleLogout} color="red" />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, paddingTop: 40, gap: 10 },
  title: { fontSize: 24, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  section: { marginBottom: 10 },
  sectionTitle: { fontSize: 20, fontWeight: 'bold', marginBottom: 10 },
  input: { height: 40, borderColor: 'gray', borderWidth: 1, marginBottom: 12, paddingHorizontal: 8, borderRadius: 5 },
  taskItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#ccc', flexDirection: 'row', alignItems: 'center', gap: 10 },
  editingItem: { flexDirection: 'column', alignItems: 'stretch', backgroundColor: '#f0f0f0' },
  completedTask: { backgroundColor: '#e8f5e9' },
  taskName: { fontSize: 18, fontWeight: 'bold' },
  assignedText: { fontStyle: 'italic', color: '#0277bd', marginTop: 5 },
  unassignedText: { fontStyle: 'italic', color: '#ef6c00', marginTop: 5, fontWeight: 'bold' },
  completedByText: { fontStyle: 'italic', color: '#2e7d32', marginTop: 5 },
  buttonRow: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 10 },
});

export default AdminHome;
