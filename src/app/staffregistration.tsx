import { Picker } from "@react-native-picker/picker";
import * as DocumentPicker from "expo-document-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  User,
} from "firebase/auth";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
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
import { auth, db, storage } from "../fireBaseConfig";

// Cloudinary Configuration - Replace with your actual values
const CLOUD_NAME = "dpljhbbf6"; // TODO: Replace with your Cloudinary cloud name
const UPLOAD_PRESET = "stylist_portfolio_upload"; // TODO: Replace with your upload preset

type SpecialtyType =
  | ""
  | "hairstyling"
  | "makeup"
  | "nailart"
  | "facial"
  | "mehndi"
  | "Other";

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

export default function StaffRegistrationForm() {
  const router = useRouter();

  // Form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rePassword, setRePassword] = useState("");
  const [phone, setPhone] = useState("");
  const [speciality, setSpeciality] = useState<SpecialtyType>("");
  const [otherSpeciality, setOtherSpeciality] = useState("");

  // PDF state
  const [pdfFile, setPdfFile] = useState<any>(null);
  const [uploadProgress, setUploadProgress] = useState(false);

  // Error states
  const [nameError, setNameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [rePasswordError, setRePasswordError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [specialityError, setSpecialityError] = useState("");
  const [pdfError, setPdfError] = useState("");

  // UI state
  const [showPassword, setShowPassword] = useState(false);
  const [showRePassword, setShowRePassword] = useState(false);
  const [countryCode, setCountryCode] = useState<CountryCode>("PK");
  const [callingCode, setCallingCode] = useState("92");
  const [focusField, setFocusField] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  // Animation refs
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // Blink animation for button
  const blinkAnim = useRef(new Animated.Value(1)).current;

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

  const onPressIn = () =>
    Animated.spring(scaleAnim, {
      toValue: 1.05,
      useNativeDriver: true,
    }).start();
  const onPressOut = () =>
    Animated.spring(scaleAnim, {
      toValue: 1,
      friction: 4,
      useNativeDriver: true,
    }).start();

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

  const validateSpeciality = (): boolean => {
    if (!speciality) {
      setSpecialityError("Please select your speciality");
      return false;
    }
    if (speciality === "Other" && !otherSpeciality.trim()) {
      setSpecialityError("Please specify your speciality");
      return false;
    }
    setSpecialityError("");
    return true;
  };

  const validatePDF = (): boolean => {
    if (!pdfFile) {
      setPdfError("Please upload your CV (PDF)");
      return false;
    }
    setPdfError("");
    return true;
  };

  const validateAllFields = (): boolean => {
    const isNameValid = validateName();
    const isEmailValid = validateEmail();
    const isPasswordValid = validatePassword();
    const isRePasswordValid = validateRePassword();
    const isPhoneValid = validatePhone();
    const isSpecialityValid = validateSpeciality();
    const isPDFValid = validatePDF();

    return (
      isNameValid &&
      isEmailValid &&
      isPasswordValid &&
      isRePasswordValid &&
      isPhoneValid &&
      isSpecialityValid &&
      isPDFValid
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
      case "speciality":
        setSpecialityError("");
        break;
      case "pdf":
        setPdfError("");
        break;
    }
  };

  // PDF Picker
  const pickPDF = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: "application/pdf",
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        setPdfFile(result.assets[0]);
        clearFieldError("pdf");
        showAlert(
          "success",
          "PDF Selected",
          `${result.assets[0].name} has been selected successfully`,
        );
      }
    } catch (error) {
      showAlert("error", "Error", "Failed to pick PDF file");
    }
  };

  // 🔥 PDF Upload to Cloudinary
  // 🔥 PDF Upload to Firebase Storage (UPDATED)
  const uploadPDF = async (file: any) => {
    setUploadProgress(true);

    try {
      // Unique file name
      const fileName = `cv_${Date.now()}_${file.name}`;

      // Create reference
      const storageRef = ref(storage, `cvs/${fileName}`);

      // Convert file to blob
      const response = await fetch(file.uri);
      const blob = await response.blob();

      // Upload file
      await uploadBytes(storageRef, blob);

      // Get download URL
      const downloadURL = await getDownloadURL(storageRef);

      setUploadProgress(false);

      return downloadURL; // 🔥 Firebase URL
    } catch (error) {
      setUploadProgress(false);
      console.log("Upload Error", error);
      throw error;
    }
  };

  // 🔥 Updated handleRegister with PDF upload
  const handleRegister = async () => {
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
      // 🔥 STEP 1: Upload PDF first to Cloudinary
      showAlert("info", "Uploading", "Please wait while we upload your CV...");
      const pdfUrl = await uploadPDF(pdfFile);

      // 🔥 STEP 2: Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );

      const user: User = userCredential.user;

      // 🔥 STEP 3: Send Email Verification
      await sendEmailVerification(user);

      // 🔥 STEP 4: Save user data with CV URL in Firestore
      await setDoc(doc(db, "users", user.uid), {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: `+${callingCode}${phone.trim()}`,
        role: "stylist",
        specialty: speciality === "Other" ? otherSpeciality.trim() : speciality,
        createdAt: serverTimestamp(),

        // 🔥 NEW FIELDS
        cvUrl: pdfUrl, // Cloudinary URL
        cvInfo: {
          name: pdfFile.name,
          size: pdfFile.size,
          mimeType: pdfFile.mimeType,
        },
        status: "pending", // Admin approval pending
      });

      showAlert(
        "success",
        "Registration Submitted",
        "Your CV has been uploaded successfully.\n\nVerification link has been sent to your email.\n\nAfter verifying, your account will be reviewed by admin before activation.",
      );

      setTimeout(() => {
        router.push("/login");
      }, 3000);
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
      } else if (
        error.message?.includes("Cloudinary") ||
        error.message?.includes("upload")
      ) {
        errorTitle = "Upload Failed";
        errorMessage = "Failed to upload CV. Please try again later.";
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

  const handleCountrySelect = (country: Country) => {
    setCountryCode(country.cca2);
    setCallingCode(country.callingCode[0]);
  };

  const getEyeIconSource = (show: boolean): ImageSourcePropType =>
    show
      ? require("../assets/images/eye-open.png")
      : require("../assets/images/eye-close.png");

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
          <Text style={styles.heading}>Staff Registration</Text>
          <Text style={styles.subHeading}>Create your staff account</Text>

          {/* Name */}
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
              onChangeText={(text) => {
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

          {/* Email */}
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
              onChangeText={(t) => {
                setEmail(t);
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

          {/* Password */}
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
              onChangeText={(text) => {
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

          {/* Re Password */}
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
              onChangeText={(text) => {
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

          {/* Phone */}
          <View
            style={[
              styles.inputContainer,
              phoneError ? styles.errorInput : null,
            ]}
          >
            <CountryPicker
              countryCode={countryCode}
              withFlag
              withCallingCode
              onSelect={handleCountrySelect}
              containerButtonStyle={{ marginRight: 10 }}
            />
            <Text style={{ marginRight: 10, color: "#000" }}>
              +{callingCode}
            </Text>
            <TextInput
              placeholder="Phone Number"
              value={phone}
              onChangeText={(text) => {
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

          {/* Specialty */}
          <View
            style={[
              styles.inputContainer,
              specialityError ? styles.errorInput : null,
            ]}
          >
            <Picker
              selectedValue={speciality}
              onValueChange={(itemValue: SpecialtyType) => {
                setSpeciality(itemValue);
                clearFieldError("speciality");
                if (itemValue !== "Other") setOtherSpeciality("");
              }}
              style={styles.picker}
              dropdownIconColor="#6A3C17"
              enabled={!isLoading}
            >
              <Picker.Item label="Select Speciality" value="" />
              <Picker.Item label="Hair Stylist" value="hairstyling" />
              <Picker.Item label="Makeup Artist" value="makeup" />
              <Picker.Item label="Nail Technician" value="nailart" />
              <Picker.Item label="Facial" value="facial" />
              <Picker.Item label="Mehndi" value="mehndi" />
              <Picker.Item label="Other" value="Other" />
            </Picker>
          </View>
          {specialityError ? (
            <Text style={styles.error}>{specialityError}</Text>
          ) : null}

          {speciality === "Other" && (
            <View
              style={[
                styles.inputContainer,
                specialityError ? styles.errorInput : null,
              ]}
            >
              <TextInput
                placeholder="Please specify your speciality"
                value={otherSpeciality}
                onChangeText={(text) => {
                  setOtherSpeciality(text);
                  if (specialityError) clearFieldError("speciality");
                }}
                style={styles.input}
                placeholderTextColor="#888"
                onBlur={validateSpeciality}
                editable={!isLoading}
              />
            </View>
          )}

          {/* PDF Upload Section */}
          <TouchableOpacity
            style={[
              styles.inputContainer,
              styles.pdfContainer,
              pdfError ? styles.errorInput : null,
              (isLoading || uploadProgress) && styles.disabledButton,
            ]}
            onPress={pickPDF}
            disabled={isLoading || uploadProgress}
            activeOpacity={0.7}
          >
            <Image
              source={require("../assets/images/pdf-icon.png")}
              style={styles.pdfIcon}
            />
            <View style={styles.pdfTextContainer}>
              {uploadProgress ? (
                <View style={styles.uploadingContainer}>
                  <ActivityIndicator size="small" color="#6A3C17" />
                  <Text style={styles.uploadingText}>Uploading...</Text>
                </View>
              ) : pdfFile ? (
                <>
                  <Text style={styles.pdfFileName} numberOfLines={1}>
                    {pdfFile.name}
                  </Text>
                  <Text style={styles.pdfFileSize}>
                    ({(pdfFile.size / 1024).toFixed(1)} KB)
                  </Text>
                </>
              ) : (
                <Text style={styles.pdfPlaceholder}>Upload CV (PDF)</Text>
              )}
            </View>
          </TouchableOpacity>

          {pdfError ? <Text style={styles.error}>{pdfError}</Text> : null}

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

          {/* Gradient Button with Blink Effect */}
          <Animated.View
            style={{ transform: [{ scale: scaleAnim }], opacity: blinkAnim }}
          >
            <TouchableOpacity
              onPress={handleButtonPress}
              onPressIn={onPressIn}
              onPressOut={onPressOut}
              activeOpacity={0.9}
              disabled={isLoading || uploadProgress}
            >
              <LinearGradient
                colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[
                  styles.btn,
                  (isLoading || uploadProgress) && styles.btnDisabled,
                ]}
              >
                {isLoading || uploadProgress ? (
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
  bg: { flex: 1, justifyContent: "center", alignItems: "center" },
  heading: {
    fontSize: 30,
    fontWeight: "800",
    color: "#6A3C17",
    marginBottom: 6,
  },
  subHeading: { fontSize: 14, color: "#333", marginBottom: 20 },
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
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 10,
  },
  errorInput: {
    borderColor: "red",
    borderWidth: 1.5,
  },
  icon: { width: 20, height: 20, marginRight: 10 },
  input: { flex: 1, color: "#000" },
  picker: { flex: 1, color: "#000" },
  eyeIcon: { position: "absolute", right: 12 },
  loginContainer: { flexDirection: "row", marginTop: 10 },
  text: { color: "#000", fontSize: 12 },
  link: { color: "#007BFF", fontSize: 14, textDecorationLine: "underline" },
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
  // PDF Upload Styles
  pdfContainer: {
    justifyContent: "flex-start",
    paddingVertical: 0,
  },
  pdfIcon: {
    width: 20,
    height: 20,
    marginRight: 10,
  },
  pdfTextContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  pdfPlaceholder: {
    color: "#888",
    fontSize: 14,
  },
  pdfFileName: {
    color: "#6A3C17",
    fontSize: 14,
    fontWeight: "500",
    flex: 1,
  },
  pdfFileSize: {
    color: "#888",
    fontSize: 12,
  },
  uploadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  uploadingText: {
    color: "#6A3C17",
    fontSize: 14,
  },
  disabledButton: {
    opacity: 0.5,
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
