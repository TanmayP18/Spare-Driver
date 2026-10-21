import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail } from '@react-native-firebase/auth';
import { getFirestore, doc, setDoc } from '@react-native-firebase/firestore';

export const AuthService = {
  login: async (email: string, password: string): Promise<void> => {
    const auth = getAuth();
    await signInWithEmailAndPassword(auth, email, password);
  },

  registerCustomer: async (data: any): Promise<void> => {
    const auth = getAuth();
    const db = getFirestore();
    const creds = await createUserWithEmailAndPassword(auth, data.email, data.password);
    
    await setDoc(doc(db, 'users', creds.user.uid), {
      id: creds.user.uid,
      email: data.email,
      role: 'customer',
      name: data.fullName,
      phone: data.phone,
      status: 'active',
      rating: 5.0,
      completedTrips: 0,
      createdAt: new Date().toISOString()
    });
  },

  registerDriver: async (data: any): Promise<void> => {
    const auth = getAuth();
    const db = getFirestore();
    const creds = await createUserWithEmailAndPassword(auth, data.email, data.password);
    
    await setDoc(doc(db, 'users', creds.user.uid), {
      id: creds.user.uid,
      email: data.email,
      role: 'driver',
      name: data.fullName,
      phone: data.phone,
      status: 'active',
      rating: 5.0,
      completedTrips: 0,
      experienceYears: data.experience,
      indicativeRate: data.basicRate,
      verificationStatus: 'pending',
      reputationScore: 100,
      level: 1,
      createdAt: new Date().toISOString()
    });
  },

  resetPassword: async (email: string): Promise<void> => {
    const auth = getAuth();
    await sendPasswordResetEmail(auth, email);
  },
  
  logout: async (): Promise<void> => {
    const auth = getAuth();
    await signOut(auth);
  }
};
