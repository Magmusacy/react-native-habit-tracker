import { DB_ID, HABITS_TABLE_ID, tablesDB } from "@/lib/appwrite";
import { useAuth } from "@/lib/auth-context";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { ID } from "react-native-appwrite";
import {
  Button,
  SegmentedButtons,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";

const FREQUENCIES = ["daily", "weekly", "monthly"] as const;
type Frequency = (typeof FREQUENCIES)[number];

export default function AddHabitScreen() {
  const [frequency, setFrequency] = useState<Frequency>("daily");
  const [title, setTitle] = useState<string>("");
  const [description, setDescription] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();
  const router = useRouter();
  const theme = useTheme();

  const handleSubmit = async () => {
    if (!user) return;

    try {
      await tablesDB.createRow(DB_ID, HABITS_TABLE_ID, ID.unique(), {
        title,
        description,
        frequency,
        user_id: user.$id,
        streak_count: 0,
        last_completed: new Date().toISOString(),
      });

      router.back();
      setTitle("");
      setDescription("");
      setFrequency("daily");
    } catch (error) {
      if (error instanceof Error) {
        setError(error.message);
      }
      setError("An unexpected error occurred.");
    }
  };

  return (
    <View style={styles.container}>
      <TextInput
        style={styles.input}
        label="Title"
        mode="outlined"
        value={title}
        onChangeText={setTitle}
      />
      <TextInput
        style={styles.input}
        label="Description"
        mode="outlined"
        value={description}
        onChangeText={setDescription}
      />
      <View style={styles.frequencyContainer}>
        <SegmentedButtons
          value={frequency}
          onValueChange={setFrequency}
          buttons={FREQUENCIES.map((frequency) => ({
            value: frequency,
            label: frequency.charAt(0).toUpperCase() + frequency.slice(1),
          }))}
        />
      </View>

      <Button
        mode="contained"
        onPress={handleSubmit}
        disabled={!title || !description}
      >
        Add Habit
      </Button>
      {error && <Text style={{ color: theme.colors.error }}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f5f5f5",
  },
  input: { marginBottom: 16 },
  frequencyContainer: { marginBottom: 24 },
});
