import { useAuth } from "@/lib/auth-context";
import { StyleSheet, Text, View } from "react-native";
import { Button } from "react-native-paper";

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});

export default function Index() {
  const { user, signOut } = useAuth();

  return (
    <View style={styles.container}>
      <Text>{user ? user.email : "No user logged in"}</Text>
      <Button mode="text" onPress={() => signOut()} icon={"logout"}>
        Sign Out
      </Button>
    </View>
  );
}
