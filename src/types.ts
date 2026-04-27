
export type ActiveTab = 'dash' | 'progress' | 'log' | 'coach' | 'profile';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  age: number;
  gender: 'male' | 'female';
  height: number;
  weight: number;
  targetWeight: number;
  goalType: 'lose' | 'maintain' | 'gain';
  activityLevel: 'sedentary' | 'moderate' | 'active';
  dailyCalorieTarget: number;
  onboarded: boolean;
  language: 'en' | 'tr';
  xp: number;
  streak: number;
  lastLogDate: string | null;
  league: 'bronze' | 'silver' | 'gold' | 'diamond';
  reminders?: {
    breakfastTime?: string;
    lunchTime?: string;
    dinnerTime?: string;
    workoutTime?: string;
    waterIntervalMinutes?: number;
    smartNudgesEnabled?: boolean;
  };
}

export interface FoodLog {
  id: string;
  userId: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  timestamp: any;
}

export interface ExerciseLog {
  id: string;
  userId: string;
  type: string;
  durationMinutes: number;
  caloriesBurned: number;
  timestamp: any;
}
