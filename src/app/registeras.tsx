import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  ImageBackground,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";

export default function RegisterAs() {
  const router = useRouter();

  // Fade + slide animation for entire content
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;

  // Button scale animations
  const scaleAnim1 = useRef(new Animated.Value(1)).current;
  const scaleAnim2 = useRef(new Animated.Value(1)).current;

  // Blink animations for buttons
  const blinkAnim1 = useRef(new Animated.Value(1)).current;
  const blinkAnim2 = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 900,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 900,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const animateIn = (anim: Animated.Value) => {
    Animated.spring(anim, {
      toValue: 1.05,
      useNativeDriver: true,
    }).start();
  };

  const animateOut = (anim: Animated.Value) => {
    Animated.spring(anim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  // Blink effect function for Staff button
  const handleStaffPress = () => {
    Animated.sequence([
      Animated.timing(blinkAnim1, {
        toValue: 0.5,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(blinkAnim1, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      router.push("/staffregistration");
    });
  };

  // Blink effect function for Customer button
  const handleCustomerPress = () => {
    Animated.sequence([
      Animated.timing(blinkAnim2, {
        toValue: 0.5,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(blinkAnim2, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start(() => {
      router.push("/registration");
    });
  };

  return (
    <>
      <StatusBar translucent backgroundColor="transparent" />

      <ImageBackground
        source={require("../assets/images/splash.png")}
        style={styles.bg}
        resizeMode="cover"
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            alignItems: "center",
          }}
        >
          <Text style={styles.heading}>Register As</Text>
          <Text style={styles.subHeading}>Choose your account type</Text>

          {/* Staff Button with Blink Effect */}
          <Animated.View
            style={{ transform: [{ scale: scaleAnim1 }], opacity: blinkAnim1 }}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPressIn={() => animateIn(scaleAnim1)}
              onPressOut={() => animateOut(scaleAnim1)}
              onPress={handleStaffPress}
            >
              <LinearGradient
                colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.btn}
              >
                <Text style={styles.btnText}>Staff</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          {/* Customer Button with Blink Effect */}
          <Animated.View
            style={{
              transform: [{ scale: scaleAnim2 }],
              opacity: blinkAnim2,
              marginTop: 15,
            }}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPressIn={() => animateIn(scaleAnim2)}
              onPressOut={() => animateOut(scaleAnim2)}
              onPress={handleCustomerPress}
            >
              <LinearGradient
                colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.btn}
              >
                <Text style={styles.btnText}>Customer</Text>
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>
      </ImageBackground>
    </>
  );
}

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  heading: {
    fontSize: 36,
    fontWeight: "800",
    color: "#6A3C17",
    marginBottom: 6,
  },

  subHeading: {
    fontSize: 16,
    color: "#333",
    marginBottom: 30,
  },

  btn: {
    width: 260,
    paddingVertical: 14,
    borderRadius: 26,
    alignItems: "center",
    elevation: 6,
  },

  btnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
