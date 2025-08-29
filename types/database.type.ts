import { Models } from "react-native-appwrite";

export interface Habit extends Models.DefaultRow {
  user_id: string;
  title: string;
  description: string;
  frequency: "daily" | "weekly" | "monthly";
  streak_count: number;
  last_completed: string;
}

export interface HabitCompletion extends Models.DefaultRow {
  user_id: string;
  habit_id: string;
}
