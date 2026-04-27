export type GoalType = 'lose' | 'maintain' | 'gain';

export interface UserProfile {
  uid: string;
  displayName: string | null;
  email: string | null;
  age: number | null;
  gender: 'male' | 'female' | 'other' | null;
  height: number | null; // cm
  weight: number | null; // kg
  targetWeight: number | null;
  goalType: GoalType;
  activityLevel: 1.2 | 1.375 | 1.55 | 1.725 | 1.9; // Sedentary to Extra Active
  dailyCalorieTarget: number;
  macrosTarget: {
    protein: number;
    carbs: number;
    fats: number;
  };
  onboarded: boolean;
  createdAt: number;
}

export interface FoodEntry {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
  servingSize: string;
  servingAmount: number;
  timestamp: number;
  mealType: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  userId: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFats: number;
  waterIntake: number; // ml
  steps: number;
  foodEntries: FoodEntry[];
}

export interface WeightEntry {
  id: string;
  userId: string;
  weight: number;
  timestamp: number;
}
