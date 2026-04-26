// src/app/ProfileScreen.tsx
import { Ionicons } from "@expo/vector-icons";
import { Picker } from "@react-native-picker/picker";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  updateEmail,
} from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import CountryPicker from "react-native-country-picker-modal";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { auth, db } from "../../fireBaseConfig";
import { uploadImageToCloudinary } from "../../utils/uploadToCloudinary";

interface EditModeState {
  email: boolean;
  firstName: boolean;
  lastName: boolean;
  phone: boolean;
  address: boolean;
}

type CountryType = {
  cca2: string;
  callingCode: string[];
};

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

export default function ProfileScreen() {
  const user = auth.currentUser;

  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("PK");
  const [callingCode, setCallingCode] = useState("92");
  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [originalEmail, setOriginalEmail] = useState(user?.email || "");
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const [dobPickerVisible, setDobPickerVisible] = useState(false);
  const [passwordPopup, setPasswordPopup] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  const [editMode, setEditMode] = useState<EditModeState>({
    email: false,
    firstName: false,
    lastName: false,
    phone: false,
    address: false,
  });

  const emailRef = useRef<TextInput>(null);
  const firstNameRef = useRef<TextInput>(null);
  const lastNameRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const addressRef = useRef<TextInput>(null);

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  const pakistanCities = [
    "Karachi",
    "Lahore",
    "Islamabad",
    "Rawalpindi",
    "Faisalabad",
    "Multan",
    "Peshawar",
    "Quetta",
    "Hyderabad",
    "Sargodha",
    "Gujranwala",
  ];

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      if (!user) {
        router.replace("/login");
        return;
      }

      const docRef = doc(db, "users", user.uid);
      const snap = await getDoc(docRef);

      if (snap.exists()) {
        const data = snap.data();
        if (data.name) {
          const arr = data.name.split(" ");
          setFirstName(arr[0] || "");
          setLastName(arr.slice(1).join(" ") || "");
        }
        setPhone(data.phone || "");
        setGender(data.gender || "");
        setDob(data.dob || "");
        setCity(data.city || "");
        setAddress(data.address || "");
        if (data.email) {
          setEmail(data.email);
          setOriginalEmail(data.email);
        }
        if (data.profileImage) {
          setProfileImage(data.profileImage);
        }
      }
      setLoading(false);
    } catch (e) {
      console.log("Fetch profile error:", e);
      showAlert("error", "Error", "Failed to load profile data");
      setLoading(false);
    }
  };

  const handleImagePick = async () => {
    try {
      const { status } =
        await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (status !== "granted") {
        showAlert(
          "warning",
          "Permission Needed",
          "Please grant gallery permission to upload profile picture.",
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
      });

      if (!result.canceled && user) {
        const uri = result.assets[0].uri;
        setProfileImage(uri);
        setUploadingImage(true);

        try {
          const uploadedURL = await uploadImageToCloudinary(uri);
          await updateDoc(doc(db, "users", user.uid), {
            profileImage: uploadedURL,
          });
          setProfileImage(uploadedURL);
          showAlert(
            "success",
            "Success",
            "Profile picture updated successfully!",
          );
        } catch (err) {
          console.log("Upload error:", err);
          setProfileImage(profileImage);
          showAlert(
            "error",
            "Error",
            "Failed to upload profile image. Please try again.",
          );
        } finally {
          setUploadingImage(false);
        }
      }
    } catch (err) {
      console.log("Image picker error:", err);
      showAlert("error", "Error", "Failed to pick image. Please try again.");
    }
  };

  const toggleEdit = (field: keyof EditModeState) => {
    setEditMode((prev) => {
      const newEditState = !prev[field];
      if (newEditState) {
        switch (field) {
          case "email":
            setEmail("");
            setTimeout(() => emailRef.current?.focus(), 100);
            break;
          case "firstName":
            setFirstName("");
            setTimeout(() => firstNameRef.current?.focus(), 100);
            break;
          case "lastName":
            setLastName("");
            setTimeout(() => lastNameRef.current?.focus(), 100);
            break;
          case "phone":
            setPhone("");
            setTimeout(() => phoneRef.current?.focus(), 100);
            break;
          case "address":
            setAddress("");
            setTimeout(() => addressRef.current?.focus(), 100);
            break;
        }
      }
      return { ...prev, [field]: newEditState };
    });
  };

  const handleEmailUpdate = async () => {
    try {
      if (!user || !user.email) return;

      setUploadingImage(true);
      const credential = EmailAuthProvider.credential(
        user.email,
        currentPassword,
      );
      await reauthenticateWithCredential(user, credential);
      await updateEmail(user, email);
      await sendEmailVerification(user);
      await updateDoc(doc(db, "users", user.uid), { email });
      setOriginalEmail(email);
      showAlert(
        "success",
        "Success",
        "Email updated successfully! Please verify your new email.",
      );
      setPasswordPopup(false);
      setCurrentPassword("");
      await saveProfile(false);
    } catch (error: any) {
      console.log("Email update error:", error);
      showAlert("error", "Error", error.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const saveProfile = async (checkEmail = true) => {
    try {
      if (!user) return;

      setUploadingImage(true);

      if (
        checkEmail &&
        email.trim().toLowerCase() !== originalEmail.trim().toLowerCase()
      ) {
        setPasswordPopup(true);
        setUploadingImage(false);
        return;
      }

      const updateData: any = {
        name: `${firstName} ${lastName}`.trim(),
        phone,
        gender,
        dob,
        city,
        address,
        updatedAt: new Date().toISOString(),
      };

      if (profileImage) {
        updateData.profileImage = profileImage;
      }

      await updateDoc(doc(db, "users", user.uid), updateData);

      if (checkEmail) {
        showAlert("success", "Success", "Profile updated successfully!");
      }

      setEditMode({
        email: false,
        firstName: false,
        lastName: false,
        phone: false,
        address: false,
      });
    } catch (err) {
      console.log("Save profile error:", err);
      showAlert(
        "error",
        "Error",
        "Failed to update profile. Please try again.",
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleLogout = () => {
    setShowLogoutConfirm(true);
  };

  const confirmLogout = async () => {
    try {
      await auth.signOut();
      router.replace("/login");
    } catch (err) {
      console.log("Logout error:", err);
      showAlert("error", "Error", "Failed to logout. Please try again.");
    } finally {
      setShowLogoutConfirm(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#8f6b4f" />
        <Text style={{ marginTop: 10, color: "#5f4033" }}>
          Loading profile...
        </Text>
      </View>
    );
  }

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: "#F5EFE6" }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header with Gradient */}
        <LinearGradient
          colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.header}
        >
          <TouchableOpacity
            onPress={handleImagePick}
            disabled={uploadingImage}
            style={styles.imageContainer}
          >
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.profilePic} />
            ) : (
              <View style={[styles.profilePic, styles.placeholderImage]}>
                <Ionicons name="camera-outline" size={50} color="#fff" />
              </View>
            )}
            {uploadingImage && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="large" color="#fff" />
              </View>
            )}
            <View style={styles.cameraIcon}>
              <Ionicons name="camera" size={20} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.username}>
            {firstName || "User"} {lastName}
          </Text>
        </LinearGradient>

        <View style={styles.container}>
          <Text style={styles.pageHeading}>Profile</Text>

          {/* Email Section */}
          <Text style={styles.sectionTitle}>Email</Text>
          <View style={styles.inputBox}>
            <Ionicons name="mail-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={emailRef}
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="Email"
              placeholderTextColor="#999"
              editable={editMode.email}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("email")}
              style={styles.pencilBtn}
              activeOpacity={0.7}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Personal Info */}
          <Text style={styles.sectionTitle}>Personal Information</Text>

          {/* First Name */}
          <View style={styles.inputBox}>
            <Ionicons name="person-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={firstNameRef}
              placeholder="First Name"
              style={styles.input}
              value={firstName}
              onChangeText={setFirstName}
              editable={editMode.firstName}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("firstName")}
              style={styles.pencilBtn}
              activeOpacity={0.7}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Last Name */}
          <View style={styles.inputBox}>
            <Ionicons name="person-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={lastNameRef}
              placeholder="Last Name"
              style={styles.input}
              value={lastName}
              onChangeText={setLastName}
              editable={editMode.lastName}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("lastName")}
              style={styles.pencilBtn}
              activeOpacity={0.7}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Phone */}
          <View style={styles.inputBox}>
            <CountryPicker
              countryCode={countryCode as any}
              withFlag
              withCallingCode
              withFilter
              onSelect={(country: CountryType) => {
                setCountryCode(country.cca2);
                setCallingCode(country.callingCode[0]);
              }}
              containerButtonStyle={{ marginRight: 10 }}
            />
            <Text style={{ marginRight: 10, fontSize: 16, color: "#333" }}>
              +{callingCode}
            </Text>
            <TextInput
              ref={phoneRef}
              placeholder="Phone Number"
              style={[styles.input, { flex: 1 }]}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              editable={editMode.phone}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("phone")}
              style={styles.pencilBtn}
              activeOpacity={0.7}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Gender */}
          <Text style={[styles.sectionSubTitle, { marginBottom: 10 }]}>
            Gender
          </Text>
          <View style={styles.radioGroup}>
            {["Male", "Female", "Other"].map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.radioRow}
                onPress={() => setGender(item)}
                activeOpacity={0.7}
                disabled={uploadingImage}
              >
                <View style={styles.radioOuter}>
                  {gender === item && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.radioLabel}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* DOB */}
          <Text style={styles.sectionSubTitle}>Date of Birth</Text>
          <View style={[styles.inputBox, { justifyContent: "flex-start" }]}>
            <Ionicons name="calendar-outline" size={20} color="#8f6b4f" />
            <TouchableOpacity
              style={{ flex: 1, marginLeft: 12 }}
              onPress={() => setDobPickerVisible(true)}
              disabled={uploadingImage}
            >
              <Text style={{ fontSize: 16, color: dob ? "#333" : "#999" }}>
                {dob || "Select Date of Birth"}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Location */}
          <Text style={styles.sectionTitle}>Location Details</Text>
          <View style={styles.pickerBox}>
            <Picker
              selectedValue={city}
              onValueChange={(v: string) => setCity(v)}
              dropdownIconColor="#8f6b4f"
              style={{ color: city ? "#333" : "#999" }}
              enabled={!uploadingImage}
            >
              <Picker.Item label="Select City" value="" />
              {pakistanCities.map((c) => (
                <Picker.Item label={c} value={c} key={c} />
              ))}
            </Picker>
          </View>

          <View style={styles.inputBox}>
            <Ionicons name="home-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={addressRef}
              placeholder="Address"
              style={styles.input}
              value={address}
              onChangeText={setAddress}
              editable={editMode.address && !uploadingImage}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("address")}
              style={styles.pencilBtn}
              activeOpacity={0.7}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Save Button with Gradient */}
          <TouchableOpacity
            style={[uploadingImage && styles.disabledBtn]}
            onPress={() => saveProfile()}
            disabled={uploadingImage}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.saveBtn}
            >
              {uploadingImage ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveText}>Save Changes</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* Logout Button with Gradient */}
          <TouchableOpacity
            style={[uploadingImage && styles.disabledBtn]}
            onPress={handleLogout}
            disabled={uploadingImage}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.logoutBtn}
            >
              <Text style={styles.logoutText}>Logout</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Password modal */}
      {passwordPopup && (
        <View style={styles.passwordModal}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Confirm Password</Text>
            <Text style={styles.modalSubtitle}>
              Please enter your current password to update email
            </Text>
            <TextInput
              placeholder="Enter current password"
              secureTextEntry
              style={styles.modalInput}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              autoCapitalize="none"
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => {
                  setPasswordPopup(false);
                  setCurrentPassword("");
                  setEmail(originalEmail);
                }}
              >
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.confirmBtn]}
                onPress={handleEmailUpdate}
                disabled={!currentPassword}
              >
                <LinearGradient
                  colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.confirmGradient}
                >
                  <Text style={styles.confirmText}>Confirm</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Logout Confirmation Modal */}
      <Modal transparent visible={showLogoutConfirm} animationType="fade">
        <View style={styles.logoutModalOverlay}>
          <View style={styles.logoutModalContainer}>
            <View
              style={[
                styles.alertIconContainer,
                { backgroundColor: "#ff980020" },
              ]}
            >
              <Text style={[styles.alertIconEmoji, { color: "#ff9800" }]}>
                ⚠
              </Text>
            </View>
            <Text style={styles.logoutModalTitle}>Logout</Text>
            <Text style={styles.logoutModalMessage}>
              Are you sure you want to logout?
            </Text>
            <View style={styles.logoutModalButtons}>
              <TouchableOpacity
                style={styles.logoutCancelButton}
                onPress={() => setShowLogoutConfirm(false)}
              >
                <Text style={styles.logoutCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.logoutConfirmButtonWrapper}
                onPress={confirmLogout}
              >
                <LinearGradient
                  colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.logoutConfirmButton}
                >
                  <Text style={styles.logoutConfirmText}>Logout</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Regular Alert Modal */}
      {alertConfig.visible && (
        <CustomAlert
          visible={alertConfig.visible}
          type={alertConfig.type}
          title={alertConfig.title}
          message={alertConfig.message}
          onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
        />
      )}

      <DateTimePickerModal
        isVisible={dobPickerVisible}
        mode="date"
        onConfirm={(date: Date) => {
          setDob(date.toDateString());
          setDobPickerVisible(false);
        }}
        onCancel={() => setDobPickerVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingTop: 50,
    paddingBottom: 30,
    justifyContent: "center",
    alignItems: "center",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  imageContainer: {
    position: "relative",
  },
  profilePic: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: "#fff",
  },
  placeholderImage: {
    backgroundColor: "#8f6b4f",
    justifyContent: "center",
    alignItems: "center",
  },
  cameraIcon: {
    position: "absolute",
    bottom: 0,
    right: 0,
    backgroundColor: "#8f6b4f",
    borderRadius: 15,
    width: 30,
    height: 30,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  uploadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
  },
  username: {
    fontSize: 22,
    color: "#fff",
    fontWeight: "bold",
    marginTop: 10,
  },
  container: {
    padding: 20,
  },
  centerContent: {
    justifyContent: "center",
    alignItems: "center",
  },
  pageHeading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#5f4033",
    marginBottom: 10,
    alignSelf: "center",
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#5f4033",
    marginBottom: 12,
    marginTop: 5,
  },
  sectionSubTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#7a5a43",
    marginBottom: 8,
    marginTop: 15,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#d6c4b8",
  },
  pickerBox: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d6c4b8",
    marginBottom: 12,
  },
  input: {
    marginLeft: 10,
    flex: 1,
    fontSize: 16,
    color: "#333",
  },
  pencilBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  radioGroup: {
    flexDirection: "row",
    marginBottom: 15,
    gap: 20,
  },
  radioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: "#8f6b4f",
    justifyContent: "center",
    alignItems: "center",
  },
  radioInner: {
    width: 10,
    height: 10,
    backgroundColor: "#8f6b4f",
    borderRadius: 5,
  },
  radioLabel: {
    fontSize: 16,
    color: "#5f4033",
  },
  saveBtn: {
    padding: 15,
    borderRadius: 15,
    marginTop: 30,
    alignItems: "center",
  },
  saveText: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
  },
  logoutBtn: {
    padding: 15,
    borderRadius: 15,
    marginTop: 15,
    alignItems: "center",
    marginBottom: 50,
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
  },
  disabledBtn: {
    opacity: 0.6,
  },
  passwordModal: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  modalBox: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 20,
    width: "80%",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 5,
    color: "#333",
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 15,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#ccc",
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  modalBtn: {
    flex: 1,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  cancelBtn: {
    backgroundColor: "#ddd",
    padding: 12,
  },
  confirmBtn: {
    overflow: "hidden",
  },
  confirmGradient: {
    padding: 12,
    alignItems: "center",
    width: "100%",
  },
  cancelText: {
    color: "#333",
    fontWeight: "600",
  },
  confirmText: {
    color: "#fff",
    fontWeight: "600",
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
  // Logout Modal Styles
  logoutModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10000,
  },
  logoutModalContainer: {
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
  logoutModalTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 8,
    textAlign: "center",
  },
  logoutModalMessage: {
    fontSize: 14,
    color: "#666",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  logoutModalButtons: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  logoutCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: "center",
    backgroundColor: "#ddd",
  },
  logoutCancelText: {
    color: "#333",
    fontSize: 16,
    fontWeight: "600",
  },
  logoutConfirmButtonWrapper: {
    flex: 1,
    overflow: "hidden",
    borderRadius: 25,
  },
  logoutConfirmButton: {
    paddingVertical: 12,
    alignItems: "center",
    width: "100%",
  },
  logoutConfirmText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "600",
  },
});
