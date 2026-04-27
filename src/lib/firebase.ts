import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, setDoc, getDoc, collection, query, where, orderBy, getDocs, addDoc, serverTimestamp, getDocFromServer, updateDoc, limit } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { UserProfile, FoodLog } from '../types';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const googleProvider = new GoogleAuthProvider();

export type OperationType = 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export const syncLeaderboardEntry = async (profile: UserProfile) => {
  try {
    await setDoc(doc(db, 'leaderboard', profile.uid), {
      userId: profile.uid,
      displayName: profile.displayName || 'User',
      photoURL: profile.photoURL || '',
      xp: profile.xp || 0,
      league: profile.league || 'bronze',
      streak: profile.streak || 0
    });
  } catch (error) {
    handleFirestoreError(error, 'write', 'leaderboard');
  }
};

export const saveUserProfile = async (profile: UserProfile) => {
  try {
    await setDoc(doc(db, 'users', profile.uid), profile);
    await syncLeaderboardEntry(profile);
  } catch (error) {
    handleFirestoreError(error, 'write', 'users');
  }
};

export const getUserProfile = async (uid: string): Promise<UserProfile | null> => {
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? snap.data() as UserProfile : null;
  } catch (error) {
    handleFirestoreError(error, 'get', 'users');
    return null;
  }
};

export const logFood = async (userId: string, food: Omit<FoodLog, 'id' | 'userId' | 'timestamp'>) => {
  try {
    await addDoc(collection(db, 'logs'), {
      ...food,
      userId,
      timestamp: serverTimestamp()
    });

    // Update Gamification
    const profileRef = doc(db, 'users', userId);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      const profileData = profileSnap.data() as UserProfile;
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      
      let newStreak = profileData.streak || 0;
      let newLastLogDate = profileData.lastLogDate;
      const currentXp = profileData.xp || 0;

      if (profileData.lastLogDate !== today) {
        // Did they log yesterday?
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const ystr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
        
        if (profileData.lastLogDate === ystr) {
          newStreak += 1;
        } else {
          // Streak broken or just starting
          newStreak = 1; 
        }
        newLastLogDate = today;
      }

      const addedXp = 10;
      let newLeague = profileData.league || 'bronze';
      const totalXp = currentXp + addedXp;

      if (totalXp > 500) newLeague = 'diamond';
      else if (totalXp > 200) newLeague = 'gold';
      else if (totalXp > 50) newLeague = 'silver';

      await updateDoc(profileRef, {
        xp: totalXp,
        streak: newStreak,
        lastLogDate: newLastLogDate,
        league: newLeague
      });

      // Sync leaderboard
      syncLeaderboardEntry({
        ...profileData,
        xp: totalXp,
        streak: newStreak,
        lastLogDate: newLastLogDate,
        league: newLeague
      });
    }

  } catch (error) {
    handleFirestoreError(error, 'create', 'logs');
  }
};

export const getTodaysLogs = async (userId: string): Promise<FoodLog[]> => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  
  const q = query(
    collection(db, 'logs'),
    where('userId', '==', userId),
    where('timestamp', '>=', startOfDay),
    orderBy('timestamp', 'desc')
  );
  
  try {
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as FoodLog));
  } catch (error) {
    handleFirestoreError(error, 'list', 'logs');
    return [];
  }
};

export async function verifyConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.log("Firebase connection verified");
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

export const submitFeedback = async (userId: string, feedbackType: 'bug' | 'feature', message: string) => {
  try {
    await addDoc(collection(db, 'feedback'), {
      userId,
      feedbackType,
      message,
      createdAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, 'create', 'feedback');
  }
};

export const getLeaderboard = async (league: string) => {
  const q = query(
    collection(db, 'leaderboard'),
    where('league', '==', league),
    orderBy('xp', 'desc'),
    limit(50)
  );
  try {
    const snap = await getDocs(q);
    return snap.docs.map(d => d.data());
  } catch (error) {
    handleFirestoreError(error, 'list', 'leaderboard');
    return [];
  }
};

export const logWeight = async (userId: string, weight: number) => {
  try {
    const today = new Date();
    const dateStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    
    // Check if entry for today already exists
    const q = query(
      collection(db, 'weightEntries'),
      where('userId', '==', userId),
      where('date', '==', dateStr)
    );
    const snap = await getDocs(q);
    
    if (!snap.empty) {
      // Update existing entry
      const entryRef = doc(db, 'weightEntries', snap.docs[0].id);
      await updateDoc(entryRef, {
        weight,
        timestamp: serverTimestamp()
      });
    } else {
      // Create new entry
      await addDoc(collection(db, 'weightEntries'), {
        userId,
        weight,
        date: dateStr,
        timestamp: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, 'write', 'weightEntries');
  }
};

export const getTodaysExercises = async (userId: string): Promise<any[]> => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const q = query(
    collection(db, 'exercises'),
    where('userId', '==', userId),
    where('timestamp', '>=', startOfDay),
    orderBy('timestamp', 'desc')
  );

  try {
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, 'list', 'exercises');
    return [];
  }
};

export const logExercise = async (userId: string, data: { type: string; durationMinutes: number; caloriesBurned: number }) => {
  try {
    await addDoc(collection(db, 'exercises'), {
      ...data,
      userId,
      timestamp: serverTimestamp()
    });

    // Update Gamification
    const profileRef = doc(db, 'users', userId);
    const profileSnap = await getDoc(profileRef);
    if (profileSnap.exists()) {
      const profileData = profileSnap.data() as UserProfile;
      const now = new Date();
      const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      
      let newStreak = profileData.streak || 0;
      let newLastLogDate = profileData.lastLogDate;
      const currentXp = profileData.xp || 0;

      if (profileData.lastLogDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const ystr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
        
        if (profileData.lastLogDate === ystr) {
          newStreak += 1;
        } else {
          newStreak = 1; 
        }
        newLastLogDate = today;
      }

      const addedXp = 15; // 15 XP for logging exercise
      let newLeague = profileData.league || 'bronze';
      const totalXp = currentXp + addedXp;

      if (totalXp > 500) newLeague = 'diamond';
      else if (totalXp > 200) newLeague = 'gold';
      else if (totalXp > 50) newLeague = 'silver';

      await updateDoc(profileRef, {
        xp: totalXp,
        streak: newStreak,
        lastLogDate: newLastLogDate,
        league: newLeague
      });

      syncLeaderboardEntry({
        ...profileData,
        xp: totalXp,
        streak: newStreak,
        lastLogDate: newLastLogDate,
        league: newLeague
      });
    }

  } catch (error) {
    handleFirestoreError(error, 'create', 'exercises');
  }
};

export const getWeightHistory = async (userId: string): Promise<any[]> => {
  const q = query(
    collection(db, 'weightEntries'),
    where('userId', '==', userId),
    orderBy('date', 'asc') // or orderBy('timestamp', 'asc'), wait, date is string 'YYYY-MM-DD' so it sorts correctly alphabetically
  );
  try {
    const snap = await getDocs(q);
    return snap.docs.map(d => {
      const data = d.data();
      const dateObj = new Date(data.date);
      const dayStr = dateObj.toLocaleDateString('tr-TR', { weekday: 'short' });
      return {
        id: d.id,
        Day: dayStr,
        fullDate: data.date,
        kg: data.weight,
        timestamp: data.timestamp
      };
    });
  } catch (error) {
    handleFirestoreError(error, 'list', 'weightEntries');
    return [];
  }
};
