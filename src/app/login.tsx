import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { signInWithEmailAndPassword } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  ImageBackground,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import ConfettiCannon from "react-native-confetti-cannon";
import { auth, db } from "../fireBaseConfig";

type UserRole = "admin" | "customer" | "stylist";

// Custom Alert Component
const CustomAlert = ({
  visible,
  type,
  title,
  message,
  onClose,
}: {
  visible: boolean;
  type: "success" | "error" | "warning" | "info";
  title: string;
  message: string;
  onClose: () => void;
}) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  const getIcon = () => {
    switch (type) {
      case "success":
        return { emoji: "✓", color: "#4CAF50", bgColor: "#4CAF5020" };
      case "error":
        return { emoji: "✗", color: "#f44336", bgColor: "#f4433620" };
      case "warning":
        return { emoji: "⚠", color: "#ff9800", bgColor: "#ff980020" };
      case "info":
        return { emoji: "ℹ", color: "#2196F3", bgColor: "#2196F320" };
      default:
        return { emoji: "ℹ", color: "#6A3C17", bgColor: "#6A3C1720" };
    }
  };

  const icon = getIcon();

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View style={[styles.alertOverlay, { opacity: fadeAnim }]}>
        <Animated.View
          style={[styles.alertContainer, { transform: [{ scale: scaleAnim }] }]}
        >
          <View
            style={[
              styles.alertIconContainer,
              { backgroundColor: icon.bgColor },
            ]}
          >
            <Text style={[styles.alertIconEmoji, { color: icon.color }]}>
              {icon.emoji}
            </Text>
          </View>
          <Text style={styles.alertTitle}>{title}</Text>
          <Text style={styles.alertMessage}>{message}</Text>
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.8}
            style={styles.alertButtonWrapper}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.alertButton}
            >
              <Text style={styles.alertButtonText}>OK</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

export default function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [focusField, setFocusField] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const blinkAnim = useRef(new Animated.Value(1)).current;

  const onPressIn = () => {
    Animated.spring(scaleAnim, {
      toValue: 1.05,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = () => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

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

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  const handleLogin = async () => {
    if (!email || !password) {
      showAlert(
        "warning",
        "Missing Information",
        "Please enter both email and password",
      );
      return;
    }

    setLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );

      const user = userCredential.user;

      // Reload user to get updated verification status
      await user.reload();

      if (!user.emailVerified) {
        showAlert(
          "warning",
          "Email Not Verified",
          "Please verify your email first before logging in.",
        );
        await auth.signOut();
        setLoading(false);
        return;
      }

      const userSnap = await getDoc(doc(db, "users", user.uid));

      if (!userSnap.exists()) {
        showAlert(
          "error",
          "Account Error",
          "Record not found. Please sign up first.",
        );
        setLoading(false);
        return;
      }

      const userData = userSnap.data();
      const userRole = userData.role as UserRole;

      // Debug: Log the user data to see if isBlocked exists
      console.log(
        "User Data from Firestore:",
        JSON.stringify(userData, null, 2),
      );
      console.log("isBlocked value:", userData.isBlocked);
      console.log("isBlocked type:", typeof userData.isBlocked);

      // Check if user is blocked (strict check)
      const isBlocked = userData.isBlocked === true;

      console.log("Is user blocked?", isBlocked);

      if (isBlocked) {
        console.log("User is blocked, preventing login");
        showAlert(
          "warning",
          "Account Blocked",
          "Your account has been blocked by admin. Please contact support for assistance.",
        );
        await auth.signOut();
        setLoading(false);
        return;
      }

      // Check if stylist is approved
      if (userData.role === "stylist" && userData.status !== "approved") {
        showAlert(
          "warning",
          "Approval Pending",
          "Your account is under review. Please wait for admin approval.",
        );
        await auth.signOut();
        setLoading(false);
        return;
      }

      showAlert(
        "success",
        "Login Successful",
        "You have successfully logged in!",
      );
      setShowConfetti(true);

      setTimeout(() => {
        setShowConfetti(false);
        setLoading(false);

        if (userRole === "customer") router.push("/home");
        else if (userRole === "stylist") router.push("/stylist/dashboard");
      }, 3500);
    } catch (error: any) {
      let errorMessage = "An error occurred during login";
      let errorTitle = "Login Failed";

      if (error.code === "auth/invalid-email") {
        errorMessage = "Please enter a valid email address";
      } else if (error.code === "auth/user-not-found") {
        errorMessage = "No account found with this email";
      } else if (error.code === "auth/wrong-password") {
        errorMessage = "Incorrect password. Please try again";
      } else if (error.code === "auth/too-many-requests") {
        errorMessage = "Too many failed attempts. Please try again later";
      } else if (error.code === "auth/network-request-failed") {
        errorMessage = "Network error. Please check your internet connection";
      } else {
        errorMessage = error.message;
      }

      showAlert("error", errorTitle, errorMessage);
      setLoading(false);
    }
  };

  const handleButtonPress = () => {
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
      handleLogin();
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
        resizeMode="cover"
      >
        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            alignItems: "center",
          }}
        >
          <Text style={styles.heading}>Login</Text>
          <Text style={styles.subHeading}>Sign in to continue</Text>

          {/* Email */}
          <Animated.View
            style={[
              styles.inputContainer,
              focusField === "email" && styles.focusedInput,
            ]}
          >
            <Image
              source={require("../assets/images/email.png")}
              style={styles.icon}
            />
            <TextInput
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor="#888"
              onFocus={() => setFocusField("email")}
              onBlur={() => setFocusField(null)}
              editable={!loading}
            />
          </Animated.View>

          {/* Password */}
          <Animated.View
            style={[
              styles.inputContainer,
              focusField === "password" && styles.focusedInput,
            ]}
          >
            <Image
              source={require("../assets/images/lock.png")}
              style={styles.icon}
            />
            <TextInput
              placeholder="Password"
              value={password}
              onChangeText={setPassword}
              style={[styles.input, { paddingRight: 35 }]}
              secureTextEntry={!showPassword}
              placeholderTextColor="#888"
              onFocus={() => setFocusField("password")}
              onBlur={() => setFocusField(null)}
              editable={!loading}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowPassword(!showPassword)}
              disabled={loading}
            >
              <Image
                source={
                  showPassword
                    ? require("../assets/images/eye-open.png")
                    : require("../assets/images/eye-close.png")
                }
                style={{ width: 20, height: 14 }}
              />
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.forgotPasswordWrapper}>
            <TouchableOpacity
              onPress={() => router.replace("/forgetpassword")}
              disabled={loading}
            >
              <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
            </TouchableOpacity>
          </View>

          {/* Animated Button with Blink Effect */}
          <Animated.View
            style={{ transform: [{ scale: scaleAnim }], opacity: blinkAnim }}
          >
            <TouchableOpacity
              onPress={handleButtonPress}
              activeOpacity={0.9}
              onPressIn={onPressIn}
              onPressOut={onPressOut}
              disabled={loading}
            >
              <LinearGradient
                colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.btn, loading && styles.btnDisabled]}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.btnText}>Login</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.registerContainer}>
            <Text style={styles.text}>Don't have an account? </Text>
            <TouchableOpacity
              onPress={() => router.replace("/registeras")}
              disabled={loading}
            >
              <Text style={styles.link}>Register here</Text>
            </TouchableOpacity>
          </View>

          {showConfetti && (
            <View
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                width: "100%",
                height: "100%",
                overflow: "visible",
                zIndex: 9999,
                pointerEvents: "none",
              }}
            >
              <ConfettiCannon
                count={200}
                origin={{ x: 0, y: 0 }}
                explosionSpeed={450}
                fadeOut={true}
                fallSpeed={2000}
                colors={[
                  "#6A3C17",
                  "#D4AF37",
                  "#6A3C17",
                  "#D4AF37",
                  "#C1A46E",
                  "#6A3C17",
                ]}
                autoStart={true}
              />
            </View>
          )}
        </Animated.View>
      </ImageBackground>

      {/* Custom Alert Modal */}
      <CustomAlert
        visible={alertConfig.visible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
      />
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

  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.4,
    borderColor: "#6A3C17",
    borderRadius: 14,
    marginBottom: 15,
    width: 260,
    height: 52,
    paddingHorizontal: 12,
    backgroundColor: "#fff",
    elevation: 3,
  },

  focusedInput: {
    borderColor: "#8b5a2b",
    borderWidth: 3,
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 10,
  },

  icon: { width: 20, height: 20, marginRight: 10 },
  input: { flex: 1, color: "#000" },
  eyeIcon: { position: "absolute", right: 12 },

  forgotPasswordWrapper: {
    width: 260,
    alignItems: "flex-end",
    marginBottom: 15,
  },

  forgotPasswordText: {
    color: "#007BFF",
    fontSize: 13,
    textDecorationLine: "underline",
  },

  registerContainer: {
    flexDirection: "row",
    marginTop: 18,
  },

  text: { color: "#000", fontSize: 12 },

  link: {
    color: "#007BFF",
    fontSize: 14,
    textDecorationLine: "underline",
  },

  btn: {
    width: 260,
    paddingVertical: 14,
    borderRadius: 26,
    alignItems: "center",
    elevation: 6,
  },

  btnDisabled: {
    opacity: 0.7,
  },

  btnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },

  alertOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10000,
  },
  alertContainer: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 24,
    width: "80%",
    maxWidth: 320,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  alertIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  alertIconEmoji: {
    fontSize: 45,
    fontWeight: "bold",
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
    textAlign: "center",
  },
  alertMessage: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  alertButtonWrapper: {
    width: "auto",
    minWidth: 100,
  },
  alertButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: "center",
  },
  alertButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
