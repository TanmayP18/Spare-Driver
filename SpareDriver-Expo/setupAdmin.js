const { initializeApp } = require('firebase/app');
const { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword } = require('firebase/auth');
const { getFirestore, doc, setDoc, getDoc } = require('firebase/firestore');

const firebaseConfig = {
  apiKey: "AIzaSyBatVGuVwVj-mmruhtd_M2JihhenzIfMOw",
  projectId: "spare-driver-2df52",
  appId: "1:846605304384:android:abb82ab5fffb7a594895a5",
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

async function setupAdmin() {
  const email = 'admin@gmail.com';
  const pass1 = 'admin';
  const pass2 = 'admin123';

  let user;
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass1);
    user = cred.user;
    console.log("Created with password:", pass1);
  } catch (e) {
    if (e.code === 'auth/weak-password') {
      try {
        const cred2 = await createUserWithEmailAndPassword(auth, email, pass2);
        user = cred2.user;
        console.log("Created with password:", pass2);
      } catch (e2) {
        if (e2.code === 'auth/email-already-in-use') {
          user = (await signInWithEmailAndPassword(auth, email, pass2).catch(() => signInWithEmailAndPassword(auth, email, pass1))).user;
          console.log("Logged in existing user.");
        } else {
          console.error(e2);
        }
      }
    } else if (e.code === 'auth/email-already-in-use') {
      user = (await signInWithEmailAndPassword(auth, email, pass2).catch(() => signInWithEmailAndPassword(auth, email, pass1))).user;
      console.log("Logged in existing user.");
    } else {
      console.error(e);
    }
  }

  if (user) {
    console.log("UID:", user.uid);
    await setDoc(doc(db, 'users', user.uid), {
      role: 'admin',
      email: email,
      name: 'System Administrator',
      status: 'active'
    }, { merge: true });
    console.log("Firestore document updated successfully with role: admin");
  }
  process.exit(0);
}

setupAdmin();
