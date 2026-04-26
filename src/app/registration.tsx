import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  User,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  ImageBackground,
  ImageSourcePropType,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import CountryPicker, {
  Country,
  CountryCode,
} from "react-native-country-picker-modal";
import { auth, db } from "../fireBaseConfig";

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
          <TouchableOpacity onPress={onClose} activeOpacity={0.8}>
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

export default function RegistrationForm() {
  const router = useRouter();

  // Form state
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [rePassword, setRePassword] = useState<string>("");
  const [phone, setPhone] = useState<string>("");

  // Error states
  const [nameError, setNameError] = useState<string>("");
  const [emailError, setEmailError] = useState<string>("");
  const [passwordError, setPasswordError] = useState<string>("");
  const [rePasswordError, setRePasswordError] = useState<string>("");
  const [phoneError, setPhoneError] = useState<string>("");

  // UI state
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [showRePassword, setShowRePassword] = useState<boolean>(false);
  const [countryCode, setCountryCode] = useState<CountryCode>("PK");
  const [callingCode, setCallingCode] = useState<string>("92");
  const [focusField, setFocusField] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  // Animation refs
  const fadeAnim = useRef<Animated.Value>(new Animated.Value(0)).current;
  const slideAnim = useRef<Animated.Value>(new Animated.Value(40)).current;
  const scaleAnim = useRef<Animated.Value>(new Animated.Value(1)).current;

  // Blink animation for button
  const blinkAnim = useRef<Animated.Value>(new Animated.Value(1)).current;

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
  }, [fadeAnim, slideAnim]);

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  const onPressIn = (): void => {
    Animated.spring(scaleAnim, {
      toValue: 1.05,
      useNativeDriver: true,
    }).start();
  };

  const onPressOut = (): void => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();
  };

  // Validation functions
  const validateName = (): boolean => {
    if (!name.trim()) {
      setNameError("Name is required");
      return false;
    } else if (name.trim().length < 3) {
      setNameError("Name must be at least 3 characters");
      return false;
    } else if (!/^[a-zA-Z\s]+$/.test(name)) {
      setNameError("Name can only contain letters and spaces");
      return false;
    }
    setNameError("");
    return true;
  };

  const validateEmail = (): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email) {
      setEmailError("Email is required");
      return false;
    } else if (!emailRegex.test(email)) {
      setEmailError("Invalid email format");
      return false;
    }
    setEmailError("");
    return true;
  };

  const validatePassword = (): boolean => {
    if (!password) {
      setPasswordError("Password is required");
      return false;
    } else if (password.length < 6) {
      setPasswordError("Password must be at least 6 characters");
      return false;
    } else if (!/[A-Z]/.test(password)) {
      setPasswordError("Password must contain at least one uppercase letter");
      return false;
    } else if (!/[a-z]/.test(password)) {
      setPasswordError("Password must contain at least one lowercase letter");
      return false;
    } else if (!/[0-9]/.test(password)) {
      setPasswordError("Password must contain at least one number");
      return false;
    } else if (!/[!@#$%^&*]/.test(password)) {
      setPasswordError(
        "Password must contain at least one special character (!@#$%^&*)",
      );
      return false;
    }
    setPasswordError("");
    return true;
  };

  const validateRePassword = (): boolean => {
    if (!rePassword) {
      setRePasswordError("Please re-enter your password");
      return false;
    } else if (password !== rePassword) {
      setRePasswordError("Passwords don't match");
      return false;
    }
    setRePasswordError("");
    return true;
  };

  const validatePhone = (): boolean => {
    const phoneRegex = /^\d{10,12}$/;
    if (!phone) {
      setPhoneError("Phone number is required");
      return false;
    } else if (!phoneRegex.test(phone)) {
      setPhoneError("Phone number must be 10-12 digits");
      return false;
    }
    setPhoneError("");
    return true;
  };

  const validateAllFields = (): boolean => {
    const isNameValid = validateName();
    const isEmailValid = validateEmail();
    const isPasswordValid = validatePassword();
    const isRePasswordValid = validateRePassword();
    const isPhoneValid = validatePhone();

    return (
      isNameValid &&
      isEmailValid &&
      isPasswordValid &&
      isRePasswordValid &&
      isPhoneValid
    );
  };

  const clearFieldError = (field: string): void => {
    switch (field) {
      case "name":
        setNameError("");
        break;
      case "email":
        setEmailError("");
        break;
      case "password":
        setPasswordError("");
        break;
      case "repassword":
        setRePasswordError("");
        break;
      case "phone":
        setPhoneError("");
        break;
    }
  };

  const handleRegister = async (): Promise<void> => {
    if (!validateAllFields()) {
      showAlert(
        "warning",
        "Validation Error",
        "Please check all fields and try again.",
      );
      return;
    }

    setIsLoading(true);

    try {
      // Step 1: Create user
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );

      const user: User = userCredential.user;

      // Step 2: Send Email Verification
      await sendEmailVerification(user);

      // Step 3: Save user data in Firestore
      await setDoc(doc(db, "users", user.uid), {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: `+${callingCode}${phone}`,
        role: "customer",
        createdAt: serverTimestamp(),
      });

      showAlert(
        "success",
        "Verification Email Sent",
        "Verification link has been sent to your email.\n\nAfter verifying, please come back and login to Beautech app.",
      );

      setTimeout(() => {
        router.replace("/login");
      }, 2500);
    } catch (error: any) {
      let errorMessage = "An error occurred during registration";
      let errorTitle = "Registration Failed";

      // Handle specific Firebase errors
      if (error.code === "auth/email-already-in-use") {
        errorMessage = "An account already exists with this email address";
      } else if (error.code === "auth/invalid-email") {
        errorMessage = "Please enter a valid email address";
      } else if (error.code === "auth/weak-password") {
        errorMessage = "Password is too weak. Please use a stronger password";
      } else if (error.code === "auth/network-request-failed") {
        errorMessage = "Network error. Please check your internet connection";
      } else {
        errorMessage = error.message;
      }

      showAlert("error", errorTitle, errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Blink effect function for Register button
  const handleButtonPress = () => {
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
      handleRegister();
    });
  };

  const handleCountrySelect = (country: Country): void => {
    setCountryCode(country.cca2);
    setCallingCode(country.callingCode[0]);
  };

  const getEyeIconSource = (show: boolean): ImageSourcePropType => {
    return show
      ? require("../assets/images/eye-open.png")
      : require("../assets/images/eye-close.png");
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
          <Text style={styles.heading}>Register</Text>
          <Text style={styles.subHeading}>Create your account</Text>

          {/* Name Input */}
          <View
            style={[
              styles.inputContainer,
              focusField === "name" && styles.focusedInput,
              nameError ? styles.errorInput : null,
            ]}
          >
            <Image
              source={require("../assets/images/user.png")}
              style={styles.icon}
            />
            <TextInput
              placeholder="Name"
              value={name}
              onChangeText={(text: string) => {
                setName(text);
                clearFieldError("name");
              }}
              style={styles.input}
              placeholderTextColor="#888"
              onFocus={() => setFocusField("name")}
              onBlur={() => {
                setFocusField(null);
                validateName();
              }}
              editable={!isLoading}
            />
          </View>
          {nameError ? <Text style={styles.error}>{nameError}</Text> : null}

          {/* Email Input */}
          <View
            style={[
              styles.inputContainer,
              focusField === "email" && styles.focusedInput,
              emailError ? styles.errorInput : null,
            ]}
          >
            <Image
              source={require("../assets/images/email.png")}
              style={styles.icon}
            />
            <TextInput
              placeholder="Email"
              value={email}
              onChangeText={(text: string) => {
                setEmail(text);
                clearFieldError("email");
              }}
              style={styles.input}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholderTextColor="#888"
              onBlur={validateEmail}
              onFocus={() => setFocusField("email")}
              editable={!isLoading}
            />
          </View>
          {emailError ? <Text style={styles.error}>{emailError}</Text> : null}

          {/* Password Input */}
          <View
            style={[
              styles.inputContainer,
              focusField === "password" && styles.focusedInput,
              passwordError ? styles.errorInput : null,
            ]}
          >
            <Image
              source={require("../assets/images/lock.png")}
              style={styles.icon}
            />
            <TextInput
              placeholder="Password"
              value={password}
              onChangeText={(text: string) => {
                setPassword(text);
                clearFieldError("password");
                if (rePassword) setRePasswordError("");
              }}
              style={[styles.input, { paddingRight: 35 }]}
              secureTextEntry={!showPassword}
              placeholderTextColor="#888"
              onFocus={() => setFocusField("password")}
              onBlur={() => {
                setFocusField(null);
                validatePassword();
              }}
              editable={!isLoading}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowPassword(!showPassword)}
              disabled={isLoading}
            >
              <Image
                source={getEyeIconSource(showPassword)}
                style={{ width: 20, height: 14 }}
              />
            </TouchableOpacity>
          </View>
          {passwordError ? (
            <Text style={styles.error}>{passwordError}</Text>
          ) : null}

          {/* Re-enter Password Input */}
          <View
            style={[
              styles.inputContainer,
              focusField === "repassword" && styles.focusedInput,
              rePasswordError ? styles.errorInput : null,
            ]}
          >
            <Image
              source={require("../assets/images/lock.png")}
              style={styles.icon}
            />
            <TextInput
              placeholder="Re-enter Password"
              value={rePassword}
              onChangeText={(text: string) => {
                setRePassword(text);
                clearFieldError("repassword");
              }}
              style={[styles.input, { paddingRight: 35 }]}
              secureTextEntry={!showRePassword}
              placeholderTextColor="#888"
              onFocus={() => setFocusField("repassword")}
              onBlur={() => {
                setFocusField(null);
                validateRePassword();
              }}
              editable={!isLoading}
            />
            <TouchableOpacity
              style={styles.eyeIcon}
              onPress={() => setShowRePassword(!showRePassword)}
              disabled={isLoading}
            >
              <Image
                source={getEyeIconSource(showRePassword)}
                style={{ width: 20, height: 14 }}
              />
            </TouchableOpacity>
          </View>
          {rePasswordError ? (
            <Text style={styles.error}>{rePasswordError}</Text>
          ) : null}

          {/* Phone Input with Country Picker */}
          <View
            style={[
              styles.inputContainer,
              phoneError ? styles.errorInput : null,
            ]}
          >
            <CountryPicker
              countryCode={countryCode}
              withFlag={true}
              withCallingCode={true}
              onSelect={handleCountrySelect}
              containerButtonStyle={{ marginRight: 10 }}
            />
            <Text style={{ marginRight: 10, color: "#333" }}>
              +{callingCode}
            </Text>
            <TextInput
              placeholder="Phone Number"
              value={phone}
              onChangeText={(text: string) => {
                setPhone(text);
                clearFieldError("phone");
              }}
              style={styles.input}
              keyboardType="phone-pad"
              placeholderTextColor="#888"
              onBlur={validatePhone}
              editable={!isLoading}
            />
          </View>
          {phoneError ? <Text style={styles.error}>{phoneError}</Text> : null}

          {/* Login Link */}
          <View style={styles.loginContainer}>
            <Text style={styles.text}>Already have an account? </Text>
            <TouchableOpacity
              onPress={() => router.push("/login")}
              disabled={isLoading}
            >
              <Text style={styles.link}>Login here</Text>
            </TouchableOpacity>
          </View>

          {/* Gradient Button with Blink Effect - Exactly like Login page */}
          <Animated.View
            style={{ transform: [{ scale: scaleAnim }], opacity: blinkAnim }}
          >
            <TouchableOpacity
              activeOpacity={0.9}
              onPressIn={onPressIn}
              onPressOut={onPressOut}
              onPress={handleButtonPress}
              disabled={isLoading}
            >
              <LinearGradient
                colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.btn, isLoading && styles.btnDisabled]}
              >
                {isLoading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.btnText}>Register</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </Animated.View>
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
    marginBottom: 5,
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
  errorInput: {
    borderColor: "red",
    borderWidth: 1.5,
  },
  icon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  input: {
    flex: 1,
    color: "#000",
  },
  eyeIcon: {
    position: "absolute",
    right: 12,
  },
  loginContainer: {
    flexDirection: "row",
    marginTop: 18,
  },
  text: {
    color: "#000",
    fontSize: 12,
  },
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
    marginTop: 15,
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
  error: {
    color: "red",
    fontSize: 12,
    marginBottom: 10,
    alignSelf: "flex-start",
    marginLeft: 10,
    width: 260,
  },
  // Custom Alert Styles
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
  alertButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 25,
    minWidth: 120,
    alignItems: "center",
  },
  alertButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
