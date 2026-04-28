import React, { useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ScrollView, Alert, ActivityIndicator, Switch, Image } from 'react-native';

const API_URL = "https://my-taxi-backend-ewnk.onrender.com";

export default function App() {
  const [user, setUser] = useState(null);
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  
  const [fleet, setFleet] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [distance, setDistance] = useState('');
  const [pickup, setPickup] = useState('');
  const [dest, setDest] = useState('');
  const [image, setImage] = useState(null); // Stores the selected photo

  useEffect(() => {
    const checkUser = async () => {
      try {
        const savedUser = await AsyncStorage.getItem('user');
        if (savedUser) setUser(JSON.parse(savedUser));
      } catch (e) { console.log("Storage Error", e); }
    };
    checkUser();
    fetchFleet();
  }, []);

  useEffect(() => {
    if (user) {
      fetchBookings();
      if (user.role === 'admin') fetchAllUsers();
    }
  }, [user]);

  const fetchFleet = () => {
    fetch(`${API_URL}/api/fleet`)
      .then(res => res.json())
      .then(setFleet)
      .catch(e => console.log("Fleet Error"));
  };

 const fetchBookings = () => {
  fetch(`${API_URL}/api/bookings?userId=${user.id}&role=${user.role}`)
    .then(res => res.json())
    .then(data => {
      setBookings(data);
    })
    .catch(e => {
      console.log("Fetch Bookings Error:", e.message);
      // Optional: Alert.alert("Error", "Could not load your rides");
    });
 };

  const fetchAllUsers = () => {
    fetch(`${API_URL}/api/users`)
      .then(res => res.json())
      .then(setAllUsers)
      .catch(e => console.log("User Error"));
  };

  const handleAuth = async () => {
    if (!email || !password) return Alert.alert("Error", "Fill all fields");
    setLoading(true);
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const body = isLogin ? { email, password } : { name, email, password, profileImage: image }; // Sending the image as a base64 string

    try {
      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (res.ok) {
        if (isLogin) {
          await AsyncStorage.setItem('user', JSON.stringify(data.user));
          setUser(data.user);
        } else {
          Alert.alert("Success", "Account created! Now login.");
          setIsLogin(true);
        }
      } else {
        Alert.alert("Error", data.error || "Auth failed");
      }
    } catch (err) { Alert.alert("Error", "Network error"); }
    setLoading(false);
  };

  const handleBooking = async (taxiId) => {
    if (!distance || !pickup || !dest) return Alert.alert("Error", "Fill all fields");
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: user.id,
          passengerName: user.name, 
          pickupLocation: pickup, 
          destination: dest, 
          taxiId 
        })
      });
      if (res.ok) {
        Alert.alert("Success", "Taxi Booked!");
        setPickup(''); setDest(''); setDistance('');
        fetchBookings();
      }
    } catch (e) { Alert.alert("Error", "Server error"); }
    setLoading(false);
  };

  // This function allows users to pick an image from their gallery
 const pickImage = async () => {
  // 1. Ask for permission
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    return Alert.alert("Error", "We need camera roll permissions!");
  }

    // 2. Open the gallery
  let result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true, // Let the user crop the photo
    aspect: [1, 1], // Make it a square
    quality: 0.3, // Shrink quality so the database stays fast
    base64: true, // <--- THIS IS THE KEY: converts photo to a string
  });

  if (!result.canceled) {
    setImage(`data:image/jpeg;base64,${result.assets[0].base64}`);
  }
  };

  // --- RENDERING ---

  if (!user) {
    return (
      <View style={styles.authContainer}>
        <Text style={styles.header}>🚕 Akano Taxi</Text>
        <Text style={styles.subHeader}>{isLogin ? "Login" : "Sign Up"}</Text>
        {!isLogin && <TextInput style={styles.input} placeholder="Full Name" value={name} onChangeText={setName} />}
        <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" />
        <TextInput style={styles.input} placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry={!showPassword} />
        <View style={styles.row}>
          <Text style={{fontSize: 12}}>Show Password</Text>
          <Switch value={showPassword} onValueChange={setShowPassword} />
        </View>
        {!isLogin && (  // Only show the photo picker during registration
        <TouchableOpacity style={styles.uploadBtn} onPress={pickImage}>
          {image ? (
            <Image source={{ uri: image }} style={styles.previewImage} />
          ) : (
            <Text style={styles.uploadText}>📸 Select Profile Photo</Text>
          )}
        </TouchableOpacity>
        )}
        <TouchableOpacity style={styles.mainButton} onPress={handleAuth}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{isLogin ? "Login" : "Register"}</Text>}
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setIsLogin(!isLogin)}>
          <Text style={styles.linkText}>{isLogin ? "Need an account? Sign up" : "Have an account? Login"}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
       <View style={styles.topRow}>
        <View style={styles.profileInfo}>
           <Image 
            source={{ uri: user.profileImage || 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png' }} 
            style={styles.avatar} 
          />
          <View>
            <Text style={styles.welcomeText}>Hello,</Text>
            <Text style={styles.userName}>{user.name}</Text>
          </View>
        </View>
        
        <TouchableOpacity style={styles.logoutBtn} onPress={async () => { await AsyncStorage.removeItem('user'); setUser(null); }}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {/* ADMIN OR USER INPUT SECTION */}
      {user.role === 'admin' ? (
        <View style={styles.adminSection}>
          <View style={styles.adminBadge}><Text style={styles.adminText}>ADMIN PANEL</Text></View>
          <Text style={styles.subHeader}>Registered Users ({allUsers.length})</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {allUsers.map(u => (
              <View key={u._id} style={styles.userCard}>
                <Text style={{fontWeight: 'bold'}}>{u.name}</Text>
                <Text style={{fontSize: 11, color: '#666'}}>{u.email}</Text>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : (
        <View style={styles.card}>
          <Text style={styles.subHeader}>Book Your Ride</Text>
          <TextInput style={styles.input} placeholder="📍 Pickup Location" value={pickup} onChangeText={setPickup} />
          <TextInput style={styles.input} placeholder="🏁 Destination" value={dest} onChangeText={setDest} />
          <TextInput style={styles.input} placeholder="📏 Distance (km)" value={distance} onChangeText={setDistance} keyboardType="numeric" />
        </View>
      )}

      <Text style={styles.subHeader}>Available Fleet</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {fleet.map(taxi => (
          <View key={taxi.id} style={styles.taxiCard}>
            <Text style={styles.taxiName}>{taxi.type}</Text>
            <Text style={styles.priceText}>Est: #{(500 + (taxi.pricePerKm * (parseFloat(distance) || 0))).toFixed(2)}</Text>
            {user.role !== 'admin' && (
              <TouchableOpacity style={styles.bookButton} onPress={() => handleBooking(taxi.id)}>
                <Text style={styles.buttonText}>Book</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </ScrollView>

      <Text style={styles.subHeader}>Recent Activity</Text>
      {bookings.map(b => (
        <View key={b._id} style={styles.bookingCard}>
          <Text style={{fontWeight: 'bold'}}>{b.passengerName}</Text>
          <Text style={{fontSize: 12}}>From: {b.pickupLocation} → To: {b.destination}</Text>
        </View>
      ))}
      <View style={{height: 50}} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6', padding: 20, paddingTop: 60 },
  authContainer: { flex: 1, justifyContent: 'center', padding: 30, backgroundColor: '#fff' },
  header: { fontSize: 32, fontWeight: 'bold', textAlign: 'center', color: '#FBBF24', marginBottom: 10 },
  subHeader: { fontSize: 18, fontWeight: 'bold', marginVertical: 10, color: '#1F2937' },
  input: { backgroundColor: '#F9FAFB', padding: 15, borderRadius: 12, marginBottom: 10, borderWidth: 1, borderColor: '#E5E7EB' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  mainButton: { backgroundColor: '#FBBF24', padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: 'bold' },
  linkText: { textAlign: 'center', marginTop: 20, color: '#6B7280' },
  welcome: { fontSize: 20, fontWeight: 'bold' },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 20, elevation: 4 },
  taxiCard: { backgroundColor: '#fff', padding: 20, borderRadius: 16, marginRight: 15, width: 150, borderTopWidth: 6, borderTopColor: '#FBBF24', elevation: 3 },
  taxiName: { fontSize: 18, fontWeight: 'bold' },
  priceText: { color: '#10B981', fontWeight: 'bold', marginVertical: 5 },
  bookButton: { backgroundColor: '#1F2937', padding: 10, borderRadius: 8, marginTop: 5 },
  bookingCard: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 20, borderLeftWidth: 6, borderLeftColor: '#FBBF24' },
  userCard: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginRight: 10, width: 180, borderWidth: 1, borderColor: '#E5E7EB' },
  adminBadge: { backgroundColor: '#EF4444', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 6, alignSelf: 'flex-start' },
  adminText: { color: '#fff', fontWeight: 'bold', fontSize: 11 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, backgroundColor: '#fff', padding: 15, borderRadius: 15, elevation: 2 },
  avatar: { width: 60, height: 60, borderRadius: 30, marginRight: 15, borderWidth: 2, borderColor: '#FBBF24' },
  welcomeText: { fontSize: 14, color: '#666' },
  userName: { fontSize: 15, fontWeight: 'bold', color: '#1F2937' },
  uploadBtn: { backgroundColor: '#f1f1f1', padding: 20, borderRadius: 15, alignItems: 'center', marginBottom: 15, borderStyle: 'dashed', borderWidth: 1, borderColor: '#999' },
  previewImage: { width: 80, height: 80, borderRadius: 40 },
  uploadText: { color: '#666', fontSize: 14 },
  logoutText: { color: '#EF4444', fontWeight: 'bold' },
  topRow: { 
    flexDirection: 'row', // This makes it horizontal
    justifyContent: 'space-between', // This pushes logout to the right
    alignItems: 'center', 
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 20,
    marginBottom: 20,
  },
   profileInfo: { 
    flexDirection: 'row', // This makes Image + Text horizontal
    alignItems: 'center' 
  },
});