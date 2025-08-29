import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, SegmentedButtons, TextInput } from "react-native-paper";

const FREQUENCIES = ["daily", "weekly", "monthly"];

export default function AddHabitScreen() {
  const [value, setValue] = useState<string>("");

  return (
    <View style={styles.container}>
      <TextInput style={styles.input} label="Title" mode="outlined" />
      <TextInput style={styles.input} label="Description" mode="outlined" />
      <View style={styles.frequencyContainer}>
        <SegmentedButtons
          value={value}
          onValueChange={setValue}
          buttons={FREQUENCIES.map((frequency) => ({
            value: frequency,
            label: frequency.charAt(0).toUpperCase() + frequency.slice(1),
          }))}
        />
      </View>

      <Button mode="contained">Add Habit</Button>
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
