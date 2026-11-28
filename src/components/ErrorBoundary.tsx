import { Component, type ReactNode } from "react";
import { ScrollView, Text, View } from "react-native";

/** Shows the real error on screen instead of Expo Go's generic "Something went wrong". */
export default class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: "#7f1d1d", padding: 24, paddingTop: 64 }}>
        <Text style={{ color: "#fff", fontSize: 20, fontWeight: "800" }}>LifeLine hit an error</Text>
        <ScrollView style={{ marginTop: 16 }}>
          <Text selectable style={{ color: "#fecaca", fontSize: 13 }}>
            {error.message}
            {"\n\n"}
            {error.stack}
          </Text>
        </ScrollView>
      </View>
    );
  }
}
