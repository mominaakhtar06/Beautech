import { useRouter } from "expo-router";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Image,
  ImageBackground,
  StatusBar,
  StyleSheet,
} from "react-native";

const Index = () => {
  const router = useRouter();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 4000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 5,
        useNativeDriver: true,
      }),
    ]).start();

    const timer = setTimeout(() => {
      router.replace("/intro");
    }, 4000);

    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <StatusBar
        backgroundColor="transparent"
        translucent
        barStyle="dark-content"
      />
      <ImageBackground
        source={require("../assets/images/splash.png")}
        style={styles.bg}
        resizeMode="cover"
      >
        <Image
          source={require("../assets/images/logo.png")}
          style={styles.logo}
        />

        <Animated.Text
          style={[
            styles.text,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          Welcome to Beautech
        </Animated.Text>
      </ImageBackground>
    </>
  );
};

const styles = StyleSheet.create({
  bg: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingBottom: 0,
    marginBottom: 0,
  },
  logo: {
    width: 250,
    height: 250,
    resizeMode: "contain",
    marginBottom: 20,
    borderRadius: 150,
  },
  text: {
    fontSize: 25,
    fontWeight: "600",
    color: "#000",
    marginTop: 100,
  },
});

export default Index;
