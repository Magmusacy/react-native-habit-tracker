import {
  client,
  DB_ID,
  HABITS_COMPLETIONS_TABLE_ID,
  HABITS_TABLE_ID,
  RealtimeResponse,
  tablesDB,
} from "@/lib/appwrite";
import { useAuth } from "@/lib/auth-context";
import { Habit, HabitCompletion } from "@/types/database.type";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { ID, Query } from "react-native-appwrite";
import { Swipeable } from "react-native-gesture-handler";
import { Button, Surface, Text } from "react-native-paper";

export default function Index() {
  const { user, signOut } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completions, setCompletions] = useState<string[]>([]);
  const swipeableRefs = useRef<{ [key: string]: Swipeable | null }>({});

  useEffect(() => {
    const fetchHabits = async () => {
      try {
        if (!user) return;
        const response = await tablesDB.listRows({
          databaseId: DB_ID,
          tableId: HABITS_TABLE_ID,
          queries: [Query.equal("user_id", user.$id)],
        });

        setHabits(response.rows as Habit[]);
      } catch (error) {
        console.error("Failed to fetch habits:", error);
      }
    };

    const fetchCompletedTodayHabits = async () => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      try {
        if (!user) return;
        const response = await tablesDB.listRows({
          databaseId: DB_ID,
          tableId: HABITS_COMPLETIONS_TABLE_ID,
          queries: [
            Query.equal("user_id", user.$id),
            Query.greaterThanEqual("$createdAt", today.toISOString()),
          ],
        });

        const completedHabits = response.rows as HabitCompletion[];
        setCompletions(completedHabits.map((habit) => habit.habit_id));
      } catch (error) {
        console.error("Failed to fetch habits:", error);
      }
    };

    const completionsChannel = `databases.${DB_ID}.tables.${HABITS_COMPLETIONS_TABLE_ID}.rows`;
    const completionsSubscription = client.subscribe(
      completionsChannel,
      (response: RealtimeResponse) => {
        if (response.events.includes("databases.*.tables.*.rows.*.create")) {
          fetchCompletedTodayHabits();
        }
      }
    );

    const habitsChannel = `databases.${DB_ID}.tables.${HABITS_TABLE_ID}.rows`;
    const habitsSubscription = client.subscribe(
      habitsChannel,
      (response: RealtimeResponse) => {
        if (response.events.includes("databases.*.tables.*.rows.*.create")) {
          fetchHabits();
        } else if (
          response.events.includes("databases.*.tables.*.rows.*.update")
        ) {
          fetchHabits();
        } else if (
          response.events.includes("databases.*.tables.*.rows.*.delete")
        ) {
          fetchHabits();
        }
      }
    );

    fetchCompletedTodayHabits();
    fetchHabits();

    return () => {
      habitsSubscription();
      completionsSubscription();
    };
  }, [user]);

  const handleDeleteHabit = async (habitId: string) => {
    try {
      await tablesDB.deleteRow({
        databaseId: DB_ID,
        tableId: HABITS_TABLE_ID,
        rowId: habitId,
      });
    } catch (error) {
      console.error(error);
    }
  };

  const handleCompleteHabit = async (habitId: string) => {
    if (!user || completions.includes(habitId)) return;
    try {
      const currentDate = new Date().toISOString();

      await tablesDB.createRow({
        databaseId: DB_ID,
        tableId: HABITS_COMPLETIONS_TABLE_ID,
        rowId: ID.unique(),
        data: {
          habit_id: habitId,
          user_id: user.$id,
          $createdAt: currentDate,
        },
      });

      const habit = habits.find((h) => h.$id === habitId);
      if (!habit) return;

      await tablesDB.updateRow({
        databaseId: DB_ID,
        tableId: HABITS_TABLE_ID,
        rowId: habitId,
        data: {
          streak_count: habit.streak_count + 1,
          last_completed: currentDate,
        },
      });
    } catch (error) {
      console.error(error);
    }
  };

  const renderLeftActions = (habitId: string) => (
    <View style={styles.swipeActionRight}>
      {isHabitCompleted(habitId) ? (
        <Text style={{ color: "#fff" }}>Completed</Text>
      ) : (
        <MaterialCommunityIcons
          name="check-circle-outline"
          size={32}
          color={"#fff"}
        />
      )}
    </View>
  );

  const renderRightActions = () => (
    <View style={styles.swipeActionLeft}>
      <MaterialCommunityIcons
        name="trash-can-outline"
        size={32}
        color={"#fff"}
      />
    </View>
  );

  const isHabitCompleted = (habitId: string) => completions.includes(habitId);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="headlineSmall" style={styles.title}>
          Today&#39;s Habits
        </Text>
        <Button mode="text" onPress={() => signOut()} icon={"logout"}>
          Sign Out
        </Button>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {habits.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No habits found</Text>
          </View>
        ) : (
          habits.map((habit) => (
            <Swipeable
              key={habit.$id}
              ref={(ref) => {
                swipeableRefs.current[habit.$id] = ref;
              }}
              overshootLeft={false}
              overshootRight={false}
              renderLeftActions={() => renderLeftActions(habit.$id)}
              renderRightActions={renderRightActions}
              onSwipeableOpen={(direction) => {
                if (direction === "right") {
                  handleDeleteHabit(habit.$id);
                  setHabits((prev) =>
                    prev.filter((oldHabit) => oldHabit.$id !== habit.$id)
                  );
                } else {
                  handleCompleteHabit(habit.$id);
                  swipeableRefs.current[habit.$id]?.close();
                }
              }}
            >
              <Surface
                style={[
                  styles.card,
                  isHabitCompleted(habit.$id) && styles.cardCompleted,
                ]}
                elevation={0}
              >
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{habit.title}</Text>
                  <Text style={styles.cardDescription}>
                    {habit.description}
                  </Text>
                  <View style={styles.cardFooter}>
                    <View style={styles.streakBadge}>
                      <MaterialCommunityIcons
                        name="fire"
                        size={18}
                        color={"#ff9800"}
                      />
                      <Text style={styles.streakText}>
                        {habit.streak_count} day streak
                      </Text>
                    </View>

                    <View style={styles.frequencyBadge}>
                      <Text style={styles.frequencyText}>
                        {habit.frequency.charAt(0).toUpperCase() +
                          habit.frequency.slice(1)}
                      </Text>
                    </View>
                  </View>
                </View>
              </Surface>
            </Swipeable>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
    backgroundColor: "#f5f5f5",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  title: {
    fontWeight: "bold",
  },
  card: {
    marginBottom: 18,
    borderRadius: 18,
    backgroundColor: "#f7f2fa",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  cardContent: {
    padding: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 4,
    color: "#22223b",
  },
  cardDescription: {
    fontSize: 15,
    marginBottom: 16,
    color: "#6c6c80",
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff3e0",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  streakText: {
    marginLeft: 6,
    color: "#ff9800",
    fontWeight: "bold",
    fontSize: 14,
  },
  frequencyBadge: {
    backgroundColor: "#ede7f6",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  frequencyText: {
    color: "#7c4dff",
    fontWeight: "bold",
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyStateText: {
    color: "#666",
  },
  swipeActionLeft: {
    justifyContent: "center",
    alignItems: "flex-end",
    flex: 1,
    backgroundColor: "#e53935",
    borderRadius: 18,
    marginBottom: 18,
    marginTop: 2,
    paddingRight: 16,
  },
  swipeActionRight: {
    backgroundColor: "#4caf50",
    justifyContent: "center",
    alignItems: "flex-start",
    flex: 1,
    borderRadius: 18,
    marginBottom: 18,
    marginTop: 2,
    paddingLeft: 16,
  },
  cardCompleted: {
    opacity: 0.6,
  },
});
