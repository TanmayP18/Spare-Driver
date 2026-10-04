import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from '@react-native-firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
} from '@react-native-firebase/firestore';

export const setupAdminAccount = async () => {
  const auth = getAuth();
  const db = getFirestore();

  const email = 'admin@gmail.com';
  const password = 'admin';
  const fallbackPassword = 'admin123';

  let user: any;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    user = cred.user;
    console.log("Admin account created with 'admin'");
  } catch (e: any) {
    if (e.code === 'auth/weak-password' || e.message?.includes('password')) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, fallbackPassword);
        user = cred.user;
        console.log("Admin account created with 'admin123'");
      } catch (e2: any) {
        if (e2.code === 'auth/email-already-in-use') {
          const login = await signInWithEmailAndPassword(auth, email, fallbackPassword).catch(() =>
            signInWithEmailAndPassword(auth, email, password)
          );
          user = login.user;
        }
      }
    } else if (e.code === 'auth/email-already-in-use') {
      const login = await signInWithEmailAndPassword(auth, email, fallbackPassword).catch(() =>
        signInWithEmailAndPassword(auth, email, password)
      );
      user = login.user;
    }
  }

  if (user) {
    await setDoc(
      doc(db, 'users', user.uid),
      {
        name: 'System Administrator',
        email: email,
        role: 'admin',
        status: 'active',
      },
      { merge: true }
    );
    console.log("Admin role assigned to Firestore users collection.");
  }
};
