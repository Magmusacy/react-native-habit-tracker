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
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Query } from "react-native-appwrite";
import { ScrollView } from "react-native-gesture-handler";
import { Card, Text } from "react-native-paper";

export default function StreaksScreen() {
  const { user } = useAuth();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [completions, setCompletions] = useState<HabitCompletion[]>([]);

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

    const fetchCompletedHabits = async () => {
      try {
        if (!user) return;
        const response = await tablesDB.listRows({
          databaseId: DB_ID,
          tableId: HABITS_COMPLETIONS_TABLE_ID,
          queries: [Query.equal("user_id", user.$id)],
        });

        const completedHabits = response.rows as HabitCompletion[];
        setCompletions(completedHabits);
      } catch (error) {
        console.error("Failed to fetch habits:", error);
      }
    };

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

    const completionsChannel = `databases.${DB_ID}.tables.${HABITS_COMPLETIONS_TABLE_ID}.rows`;
    const completionsSubscription = client.subscribe(
      completionsChannel,
      (response: RealtimeResponse) => {
        if (response.events.includes("databases.*.tables.*.rows.*.create")) {
          fetchCompletedHabits();
        }
      }
    );

    fetchCompletedHabits();
    fetchHabits();

    return () => {
      habitsSubscription();
      completionsSubscription();
    };
  }, [user]);

  interface StreakData {
    streak: number;
    bestStreak: number;
    total: number;
  }

  const getStreakData = (habitId: string): StreakData => {
    const habitCompletions = completions
      .filter((c) => c.habit_id === habitId)
      .sort(
        (a, b) =>
          new Date(a.$createdAt).getTime() - new Date(b.$createdAt).getTime()
      );

    if (habitCompletions.length === 0) {
      return {
        streak: 0,
        bestStreak: 0,
        total: 0,
      };
    }

    let streak = 1;
    let bestStreak = 1;
    let total = habitCompletions.length;

    let lastDate: Date | null = null;
    let currentStreak = 1;

    habitCompletions.forEach((c) => {
      const date = new Date(c.$createdAt);
      if (lastDate) {
        const diff =
          (lastDate.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
        if (diff <= 1.5) {
          currentStreak += 1;
          bestStreak = Math.max(bestStreak, currentStreak);
        } else {
          currentStreak = 1;
        }
      } else {
        currentStreak = 1;
      }
      streak = Math.max(streak, currentStreak);
      bestStreak = Math.max(bestStreak, currentStreak);
      lastDate = date;
    });

    return { streak, bestStreak, total };
  };

  const habitsStreaks = habits.map((habit) => {
    const { streak, bestStreak, total } = getStreakData(habit.$id);
    return { habit, bestStreak, streak, total };
  });

  const rankedHabits = habitsStreaks.sort(
    (a, b) => b.bestStreak - a.bestStreak
  );

  const badgeStyles = [styles.badge1, styles.badge2, styles.badge3];
  return (
    <View style={styles.container}>
      <Text style={styles.title} variant="headlineSmall">
        Habit Streaks
      </Text>

      {rankedHabits.length > 0 ? (
        <View style={styles.rankingContainer}>
          <Text style={styles.rankingTitle}>🏅 Top Streaks</Text>
          {rankedHabits.slice(0, 3).map((element, idx) => (
            <View key={element.habit.$id} style={styles.rankingRow}>
              <View style={[styles.rankingBadge, badgeStyles[idx]]}>
                <Text style={styles.rankingBadgeText}>{idx + 1} </Text>
              </View>
              <Text style={styles.rankingHabit}> {element.habit.title}</Text>
              <Text style={styles.rankingStreak}> {element.bestStreak}</Text>
            </View>
          ))}
        </View>
      ) : (
        ""
      )}

      {habits.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyStateText}>No habits found</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          style={styles.container}
        >
          {rankedHabits.map(({ habit, streak, bestStreak, total }, idx) => (
            <Card
              key={habit.$id}
              style={[styles.card, idx === 0 && styles.firstCard]}
            >
              <Card.Content>
                <Text variant="titleMedium">{habit.title}</Text>
                <Text style={styles.habitDescription}>{habit.description}</Text>
                <View style={styles.statsRow}>
                  <View style={styles.statBadge}>
                    <Text style={styles.statBadgeText}> 🔥 {streak}</Text>
                    <Text style={styles.statBadgeLabel}> Current </Text>
                  </View>
                  <View style={styles.statBadgeGold}>
                    <Text style={styles.statBadgeText}> 🏆 {bestStreak}</Text>
                    <Text style={styles.statBadgeLabel}> Best Streak </Text>
                  </View>
                  <View style={styles.statBadgeGreen}>
                    <Text style={styles.statBadgeText}> ✅ {total}</Text>
                    <Text style={styles.statBadgeLabel}> Total </Text>
                  </View>
                </View>
              </Card.Content>
            </Card>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
    padding: 16,
  },
  emptyState: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyStateText: {
    color: "#666",
  },
  title: {
    fontWeight: "bold",
    marginBottom: 16,
  },
  card: {
    marginBottom: 18,
    borderRadius: 16,
    backgroundColor: "#fff",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  firstCard: {
    borderWidth: 2,
    borderColor: "#7c4dff",
  },
  habitTitle: {
    fontWeight: "bold",
    fontSize: 18,
    marginBottom: 2,
  },
  habitDescription: {
    marginBottom: 8,
    color: "#6c6c80",
  },
  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 8,
  },
  statBadge: {
    backgroundColor: "#fff3e0",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    minWidth: 60,
  },
  statBadgeGold: {
    backgroundColor: "#fffde7",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    minWidth: 60,
  },
  statBadgeGreen: {
    backgroundColor: "#e8f5e9",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
    minWidth: 60,
  },
  statBadgeText: {
    fontWeight: "bold",
    fontSize: 15,
    color: "#22223b",
  },
  statBadgeLabel: {
    fontSize: 11,
    color: "#888",
    marginTop: 2,
    fontWeight: "500",
  },
  rankingContainer: {
    marginBottom: 24,
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 16,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: "#f0f0f0",
  },
  rankingTitle: {
    fontWeight: "bold",
    fontSize: 18,
    marginBottom: 12,
    color: "#7c4dff",
    letterSpacing: 0.5,
  },
  rankingRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
    paddingBottom: 8,
  },
  rankingBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
    backgroundColor: "#e0e0e0",
  },
  badge1: {
    backgroundColor: "#ffd700",
  },
  badge2: {
    backgroundColor: "#c0c0c0",
  },
  badge3: {
    backgroundColor: "#cd7f32",
  },
  rankingBadgeText: {
    fontWeight: "bold",
    color: "#fff",
    fontSize: 15,
  },
  rankingHabit: {
    flex: 1,
    fontSize: 15,
    color: "#333",
    fontWeight: "600",
  },
  rankingStreak: {
    fontSize: 14,
    color: "#7c4dff",
    fontWeight: "bold",
  },
});
