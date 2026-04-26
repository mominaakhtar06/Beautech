import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  ImageBackground,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";

type RootStackParamList = {
  Login: undefined;
  // Add other screens here as needed
};

const Intro = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const blinkAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 4000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        speed: 1,
        bounciness: 2,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handlePress = () => {
    // Blink effect - button flash karega
    Animated.sequence([
      Animated.timing(blinkAnim, {
        toValue: 0.5,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(blinkAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      router.replace("/login");
    });
  };

  return (
    <>
      <StatusBar
        translucent
        backgroundColor="transparent"
        barStyle="dark-content"
      />

      <ImageBackground
        source={require("../assets/images/splash.png")}
        style={styles.bg}
      >
        <Animated.Text
          style={[
            styles.title,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          BEAUTECH
        </Animated.Text>

        <Text style={styles.txt}>
          Step into a world of personalized services that enhance your beauty
          and well-being.
        </Text>

        {/* Button with Blink Effect - Same size as other pages */}
        <TouchableOpacity
          activeOpacity={1}
          style={styles.btn}
          onPress={handlePress}
        >
          <Animated.View
            style={{
              opacity: blinkAnim,
            }}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.btnGradient}
            >
              <Text style={styles.btnText}>Let's Started</Text>
            </LinearGradient>
          </Animated.View>
        </TouchableOpacity>
      </ImageBackground>
    </>
  );
};

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  title: {
    fontSize: 40,
    color: "#000",
    fontWeight: "400" as const,
    marginTop: -50,
  },
  txt: {
    marginTop: 150,
    textAlign: "center" as const,
    fontSize: 15,
    marginHorizontal: 40,
  },
  btn: {
    position: "absolute" as const,
    bottom: 100,
    width: 260, // Changed from 250 to 260 (same as other pages)
    borderRadius: 26, // Changed from 20 to 26 (same as other pages)
    overflow: "hidden",
  },
  btnGradient: {
    paddingVertical: 14, // Changed from 12 to 14 (same as other pages)
    alignItems: "center" as const,
  },
  btnText: {
    fontSize: 16, // Changed from 15 to 16 (same as other pages)
    color: "#fff",
    fontWeight: "700" as const, // Changed from 500 to 700 (same as other pages)
    letterSpacing: 0.5, // Added (same as other pages)
  },
});

export default Intro;
