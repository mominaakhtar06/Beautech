// src/app/StylistProfile.tsx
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
  updatePassword,
} from "firebase/auth";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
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

type SpecialtyType =
  | ""
  | "hairstyling"
  | "makeup"
  | "nailart"
  | "facial"
  | "mehndi"
  | "bridal"
  | "hairColor"
  | "hairCut"
  | "manicure"
  | "pedicure"
  | "waxing"
  | "threading"
  | "Other";

interface EditModeState {
  email: boolean;
  firstName: boolean;
  lastName: boolean;
  phone: boolean;
  address: boolean;
  salonName: boolean;
  bio: boolean;
  experience: boolean;
  languages: boolean;
  specialty: boolean;
  instagram: boolean;
  facebook: boolean;
  website: boolean;
  whatsapp: boolean;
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

// Logout Confirmation Modal
const LogoutConfirmModal = ({ visible, onClose, onConfirm }: any) => {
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

  return (
    <Modal transparent visible={visible} animationType="none">
      <Animated.View style={[styles.alertOverlay, { opacity: fadeAnim }]}>
        <Animated.View
          style={[styles.alertContainer, { transform: [{ scale: scaleAnim }] }]}
        >
          <View
            style={[
              styles.alertIconContainer,
              { backgroundColor: "#ff980020" },
            ]}
          >
            <Text style={[styles.alertIconEmoji, { color: "#ff9800" }]}>⚠</Text>
          </View>
          <Text style={styles.alertTitle}>Logout</Text>
          <Text style={styles.alertMessage}>
            Are you sure you want to logout?
          </Text>
          <View style={{ flexDirection: "row", gap: 12, width: "100%" }}>
            <TouchableOpacity
              style={styles.logoutCancelButton}
              onPress={onClose}
            >
              <Text style={styles.logoutCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.logoutConfirmButtonWrapper}
              onPress={onConfirm}
            >
              <LinearGradient
                colors={["#c0392b", "#e74c3c"]}
                style={styles.logoutConfirmButton}
              >
                <Text style={styles.logoutConfirmText}>Logout</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

export default function StylistProfile() {
  const user = auth.currentUser;

  const [loading, setLoading] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  // Basic Info
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState(user?.email || "");
  const [originalEmail, setOriginalEmail] = useState(user?.email || "");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("PK");
  const [callingCode, setCallingCode] = useState("92");

  // Professional Info
  const [salonName, setSalonName] = useState("");
  const [specialty, setSpecialty] = useState<SpecialtyType>("");
  const [otherSpecialty, setOtherSpecialty] = useState("");
  const [bio, setBio] = useState("");
  const [experience, setExperience] = useState("");
  const [languages, setLanguages] = useState("");

  // Location
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");

  // Social Media
  const [instagram, setInstagram] = useState("");
  const [facebook, setFacebook] = useState("");
  const [website, setWebsite] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  // Personal
  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");

  const [dobPickerVisible, setDobPickerVisible] = useState(false);

  // Modal states for password confirmation
  const [passwordPopup, setPasswordPopup] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");

  // Modal for change password
  const [changePasswordModal, setChangePasswordModal] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Edit mode states for inputs
  const [editMode, setEditMode] = useState<EditModeState>({
    email: false,
    firstName: false,
    lastName: false,
    phone: false,
    address: false,
    salonName: false,
    bio: false,
    experience: false,
    languages: false,
    specialty: false,
    instagram: false,
    facebook: false,
    website: false,
    whatsapp: false,
  });

  // Refs for inputs
  const emailRef = useRef<TextInput>(null);
  const firstNameRef = useRef<TextInput>(null);
  const lastNameRef = useRef<TextInput>(null);
  const phoneRef = useRef<TextInput>(null);
  const addressRef = useRef<TextInput>(null);
  const salonNameRef = useRef<TextInput>(null);
  const bioRef = useRef<TextInput>(null);
  const experienceRef = useRef<TextInput>(null);
  const languagesRef = useRef<TextInput>(null);
  const instagramRef = useRef<TextInput>(null);
  const facebookRef = useRef<TextInput>(null);
  const websiteRef = useRef<TextInput>(null);
  const whatsappRef = useRef<TextInput>(null);
  const otherSpecRef = useRef<TextInput>(null);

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
      setLoading(true);
      if (!user) {
        router.replace("/login");
        return;
      }

      const docRef = doc(db, "users", user.uid);
      const snap = await getDoc(docRef);

      if (snap.exists()) {
        const data = snap.data();

        if (data.profileImage) setProfileImage(data.profileImage);

        if (data.name) {
          const arr = data.name.split(" ");
          setFirstName(arr[0] || "");
          setLastName(arr.slice(1).join(" ") || "");
        }

        setPhone(data.phone || "");
        if (data.email) {
          setEmail(data.email);
          setOriginalEmail(data.email);
        }

        setSalonName(data.salonName || "");
        setBio(data.bio || "");
        setExperience(data.experience || "");
        setLanguages(data.languages || "");

        // Fixed specialty handling
        if (data.specialty) {
          const specialties = [
            "hairstyling",
            "makeup",
            "nailart",
            "facial",
            "mehndi",
            "bridal",
            "hairColor",
            "hairCut",
            "manicure",
            "pedicure",
            "waxing",
            "threading",
          ];
          if (specialties.includes(data.specialty)) {
            setSpecialty(data.specialty as SpecialtyType);
          } else {
            setSpecialty("Other");
            setOtherSpecialty(data.specialty);
          }
        }

        setCity(data.city || "");
        setAddress(data.address || "");
        setInstagram(data.instagram || "");
        setFacebook(data.facebook || "");
        setWebsite(data.website || "");

        if (data.whatsapp) {
          const whatsappStr = data.whatsapp.startsWith("+")
            ? data.whatsapp.slice(1)
            : data.whatsapp;
          setWhatsapp(whatsappStr.slice(2));
        }

        setGender(data.gender || "");
        setDob(data.dob || "");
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
        setTimeout(() => {
          switch (field) {
            case "email":
              emailRef.current?.focus();
              break;
            case "firstName":
              firstNameRef.current?.focus();
              break;
            case "lastName":
              lastNameRef.current?.focus();
              break;
            case "phone":
              phoneRef.current?.focus();
              break;
            case "address":
              addressRef.current?.focus();
              break;
            case "salonName":
              salonNameRef.current?.focus();
              break;
            case "bio":
              bioRef.current?.focus();
              break;
            case "experience":
              experienceRef.current?.focus();
              break;
            case "languages":
              languagesRef.current?.focus();
              break;
            case "instagram":
              instagramRef.current?.focus();
              break;
            case "facebook":
              facebookRef.current?.focus();
              break;
            case "website":
              websiteRef.current?.focus();
              break;
            case "whatsapp":
              whatsappRef.current?.focus();
              break;
            default:
              break;
          }
        }, 100);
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
      showAlert("success", "Success", "Email updated. Verification sent!");
      setPasswordPopup(false);
      setCurrentPassword("");
      saveProfile(false);
    } catch (error: any) {
      console.log("Email update error:", error);
      showAlert("error", "Error", error.message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleChangePassword = async () => {
    try {
      if (newPassword !== confirmPassword) {
        showAlert("error", "Error", "Passwords do not match");
        return;
      }
      if (newPassword.length < 6) {
        showAlert("error", "Error", "Password must be at least 6 characters");
        return;
      }
      if (!user) return;

      await updatePassword(user, newPassword);
      showAlert("success", "Success", "Password updated successfully!");
      setChangePasswordModal(false);
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      showAlert("error", "Error", error.message);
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

      const docRef = doc(db, "users", user.uid);
      const updateData: any = {
        name: `${firstName} ${lastName}`.trim(),
        phone: `+${callingCode}${phone}`,
        salonName,
        bio,
        experience,
        languages,
        specialty: specialty === "Other" ? otherSpecialty : specialty,
        city,
        address,
        instagram,
        facebook,
        website,
        gender,
        dob,
        updatedAt: new Date().toISOString(),
      };

      if (whatsapp) updateData.whatsapp = `+${callingCode}${whatsapp}`;
      if (profileImage) updateData.profileImage = profileImage;

      await updateDoc(docRef, updateData);

      if (checkEmail)
        showAlert("success", "Success", "Profile updated successfully!");

      setEditMode({
        email: false,
        firstName: false,
        lastName: false,
        phone: false,
        address: false,
        salonName: false,
        bio: false,
        experience: false,
        languages: false,
        specialty: false,
        instagram: false,
        facebook: false,
        website: false,
        whatsapp: false,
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
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
          style={styles.loadingCard}
        >
          <ActivityIndicator size="large" color="#F5EFE6" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <>
      <ScrollView style={{ flex: 1, backgroundColor: "#F5EFE6" }}>
        {/* Header with Gradient */}
        <LinearGradient
          colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.header}
        >
          <TouchableOpacity
            onPress={handleImagePick}
            style={styles.imageContainer}
            disabled={uploadingImage}
          >
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={styles.profilePic} />
            ) : (
              <LinearGradient
                colors={["#8b5a2b", "#6A3C17"]}
                style={styles.imagePlaceholder}
              >
                <Ionicons name="camera-outline" size={50} color="#fff" />
              </LinearGradient>
            )}
            {uploadingImage && (
              <View style={styles.uploadingOverlay}>
                <ActivityIndicator size="large" color="#fff" />
              </View>
            )}
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17"]}
              style={styles.editBadge}
            >
              <Ionicons name="camera" size={20} color="#fff" />
            </LinearGradient>
          </TouchableOpacity>
          <Text style={styles.username}>
            {firstName || "Stylist"} {lastName}
          </Text>
          <Text style={styles.userEmail}>{email}</Text>
        </LinearGradient>

        <View style={styles.container}>
          <Text style={styles.pageHeading}>Stylist Profile</Text>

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
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Personal Information Section */}
          <Text style={styles.sectionTitle}>Personal Information</Text>

          {/* FIRST NAME */}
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
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* LAST NAME */}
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
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* PHONE */}
          <View style={styles.inputBox}>
            <CountryPicker
              countryCode={countryCode as any}
              withFlag
              withCallingCode
              onSelect={(country: CountryType) => {
                setCountryCode(country.cca2);
                setCallingCode(country.callingCode[0]);
              }}
              containerButtonStyle={{ marginRight: 5 }}
            />
            <Text style={{ marginHorizontal: 5, fontSize: 16, color: "#333" }}>
              +{callingCode}
            </Text>
            <TextInput
              ref={phoneRef}
              placeholder="Phone Number"
              style={[styles.input, { flex: 1, marginLeft: 0 }]}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              editable={editMode.phone}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("phone")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* GENDER */}
          <Text style={[styles.sectionSubTitle, { marginBottom: 10 }]}>
            Gender
          </Text>
          <View style={styles.radioGroup}>
            {["Male", "Female", "Other"].map((item) => (
              <TouchableOpacity
                key={item}
                style={styles.radioRow}
                onPress={() => setGender(item)}
                disabled={uploadingImage}
              >
                <View style={styles.radioOuter}>
                  {gender === item && <View style={styles.radioInner} />}
                </View>
                <Text style={styles.radioLabel}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* DATE OF BIRTH */}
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

          {/* Professional Information */}
          <Text style={styles.sectionTitle}>Professional Information</Text>

          {/* SALON NAME */}
          <View style={styles.inputBox}>
            <Ionicons name="business-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={salonNameRef}
              placeholder="Salon/Business Name"
              style={styles.input}
              value={salonName}
              onChangeText={setSalonName}
              editable={editMode.salonName}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("salonName")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* SPECIALTY - Fixed Spelling */}
          <Text style={styles.sectionSubTitle}>Specialty</Text>
          <View style={styles.pickerBox}>
            <Picker
              selectedValue={specialty}
              onValueChange={(v: SpecialtyType) => setSpecialty(v)}
              dropdownIconColor="#8f6b4f"
              style={{ color: specialty ? "#333" : "#999" }}
              enabled={editMode.specialty && !uploadingImage}
            >
              <Picker.Item label="Select Specialty" value="" />
              <Picker.Item label="Hair Stylist" value="hairstyling" />
              <Picker.Item label="Hair Color" value="hairColor" />
              <Picker.Item label="Hair Cut" value="hairCut" />
              <Picker.Item label="Makeup Artist" value="makeup" />
              <Picker.Item label="Bridal Makeup" value="bridal" />
              <Picker.Item label="Nail Technician" value="nailart" />
              <Picker.Item label="Manicure" value="manicure" />
              <Picker.Item label="Pedicure" value="pedicure" />
              <Picker.Item label="Facial" value="facial" />
              <Picker.Item label="Waxing" value="waxing" />
              <Picker.Item label="Threading" value="threading" />
              <Picker.Item label="Mehndi Artist" value="mehndi" />
              <Picker.Item label="Other" value="Other" />
            </Picker>
          </View>

          {/* Edit button for specialty */}
          <TouchableOpacity
            onPress={() => toggleEdit("specialty")}
            style={styles.specialtyEditBtn}
            disabled={uploadingImage}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17"]}
              style={styles.specialtyEditGradient}
            >
              <Ionicons name="pencil" size={14} color="#fff" />
              <Text style={styles.specialtyEditText}>
                {editMode.specialty ? "Done Editing" : "Edit Specialty"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          {specialty === "Other" && editMode.specialty && (
            <View style={styles.inputBox}>
              <TextInput
                ref={otherSpecRef}
                placeholder="Specify Specialty"
                style={styles.input}
                value={otherSpecialty}
                onChangeText={setOtherSpecialty}
                editable={editMode.specialty && !uploadingImage}
              />
            </View>
          )}

          {/* BIO */}
          <View style={styles.inputBox}>
            <Ionicons
              name="information-circle-outline"
              size={20}
              color="#8f6b4f"
            />
            <TextInput
              ref={bioRef}
              placeholder="About Me / Bio"
              style={[styles.input, { minHeight: 60 }]}
              value={bio}
              onChangeText={setBio}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
              editable={editMode.bio}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("bio")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* EXPERIENCE */}
          <View style={styles.inputBox}>
            <Ionicons name="briefcase-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={experienceRef}
              placeholder="Experience (e.g., 5 years)"
              style={styles.input}
              value={experience}
              onChangeText={setExperience}
              editable={editMode.experience}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("experience")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* LANGUAGES */}
          <View style={styles.inputBox}>
            <Ionicons name="language-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={languagesRef}
              placeholder="Languages (e.g., English, Urdu)"
              style={styles.input}
              value={languages}
              onChangeText={setLanguages}
              editable={editMode.languages}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("languages")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Location Section */}
          <Text style={styles.sectionTitle}>Location Details</Text>

          {/* CITY DROPDOWN */}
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

          {/* ADDRESS */}
          <View style={styles.inputBox}>
            <Ionicons name="location-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={addressRef}
              placeholder="Address"
              style={styles.input}
              value={address}
              onChangeText={setAddress}
              editable={editMode.address}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("address")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Social Media */}
          <Text style={styles.sectionTitle}>Social Media</Text>

          {/* WHATSAPP */}
          <View style={styles.inputBox}>
            <Ionicons name="logo-whatsapp" size={20} color="#25D366" />
            <Text style={{ marginHorizontal: 5, fontSize: 16, color: "#333" }}>
              +{callingCode}
            </Text>
            <TextInput
              ref={whatsappRef}
              placeholder="WhatsApp Number"
              style={[styles.input, { flex: 1, marginLeft: 0 }]}
              keyboardType="phone-pad"
              value={whatsapp}
              onChangeText={setWhatsapp}
              editable={editMode.whatsapp}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("whatsapp")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* INSTAGRAM */}
          <View style={styles.inputBox}>
            <Ionicons name="logo-instagram" size={20} color="#E4405F" />
            <TextInput
              ref={instagramRef}
              placeholder="Instagram Username"
              style={styles.input}
              value={instagram}
              onChangeText={setInstagram}
              autoCapitalize="none"
              editable={editMode.instagram}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("instagram")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* FACEBOOK */}
          <View style={styles.inputBox}>
            <Ionicons name="logo-facebook" size={20} color="#1877F2" />
            <TextInput
              ref={facebookRef}
              placeholder="Facebook Page URL"
              style={styles.input}
              value={facebook}
              onChangeText={setFacebook}
              autoCapitalize="none"
              editable={editMode.facebook}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("facebook")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* WEBSITE */}
          <View style={styles.inputBox}>
            <Ionicons name="globe-outline" size={20} color="#8f6b4f" />
            <TextInput
              ref={websiteRef}
              placeholder="Website (optional)"
              style={styles.input}
              value={website}
              onChangeText={setWebsite}
              autoCapitalize="none"
              editable={editMode.website}
            />
            <TouchableOpacity
              onPress={() => toggleEdit("website")}
              style={styles.pencilBtn}
              disabled={uploadingImage}
            >
              <Ionicons name="pencil" size={18} color="#8f6b4f" />
            </TouchableOpacity>
          </View>

          {/* Change Password Button with Gradient */}
          <TouchableOpacity
            style={styles.passwordBtnWrapper}
            onPress={() => setChangePasswordModal(true)}
            disabled={uploadingImage}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
              style={styles.passwordBtn}
            >
              <Ionicons name="lock-closed-outline" size={20} color="#fff" />
              <Text style={styles.passwordBtnText}>Change Password</Text>
            </LinearGradient>
          </TouchableOpacity>

          {/* SAVE BUTTON with Gradient */}
          <TouchableOpacity
            style={styles.saveBtnWrapper}
            onPress={() => saveProfile()}
            disabled={uploadingImage}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
              style={styles.saveBtn}
            >
              {uploadingImage ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.saveText}>Save Changes</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>

          {/* LOGOUT BUTTON with Gradient */}
          <TouchableOpacity
            style={styles.logoutBtnWrapper}
            onPress={handleLogout}
            disabled={uploadingImage}
          >
            <LinearGradient
              colors={["#c0392b", "#e74c3c"]}
              style={styles.logoutBtn}
            >
              <Ionicons name="log-out-outline" size={20} color="#fff" />
              <Text style={styles.logoutText}>Logout</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* PASSWORD MODAL for email change */}
      {passwordPopup && (
        <View style={styles.modalOverlay}>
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
                style={[styles.modalBtn, styles.cancelModalBtn]}
                onPress={() => {
                  setPasswordPopup(false);
                  setCurrentPassword("");
                  setEmail(originalEmail);
                }}
              >
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.confirmModalBtnWrapper]}
                onPress={handleEmailUpdate}
                disabled={!currentPassword}
              >
                <LinearGradient
                  colors={["#8b5a2b", "#6A3C17"]}
                  style={styles.confirmModalBtn}
                >
                  <Text style={{ color: "#fff" }}>Confirm</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Change Password Modal */}
      {changePasswordModal && (
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Change Password</Text>
            <TextInput
              placeholder="New password (min 6 characters)"
              secureTextEntry
              style={styles.modalInput}
              value={newPassword}
              onChangeText={setNewPassword}
            />
            <TextInput
              placeholder="Confirm new password"
              secureTextEntry
              style={[styles.modalInput, { marginTop: 10 }]}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={[styles.modalBtn, styles.cancelModalBtn]}
                onPress={() => {
                  setChangePasswordModal(false);
                  setNewPassword("");
                  setConfirmPassword("");
                }}
              >
                <Text>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, styles.confirmModalBtnWrapper]}
                onPress={handleChangePassword}
              >
                <LinearGradient
                  colors={["#8b5a2b", "#6A3C17"]}
                  style={styles.confirmModalBtn}
                >
                  <Text style={{ color: "#fff" }}>Update</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Logout Confirmation Modal */}
      <LogoutConfirmModal
        visible={showLogoutConfirm}
        onClose={() => setShowLogoutConfirm(false)}
        onConfirm={confirmLogout}
      />

      {/* Custom Alert Modal */}
      <CustomAlert
        visible={alertConfig.visible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
      />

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
    paddingTop: 30,
    paddingBottom: 20,
    justifyContent: "center",
    alignItems: "center",
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  imageContainer: { position: "relative", marginBottom: 10 },
  profilePic: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: "#fff",
  },
  imagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  editBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    borderRadius: 20,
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
  username: { fontSize: 22, color: "#fff", fontWeight: "bold" },
  userEmail: { fontSize: 14, color: "#fff", opacity: 0.9, marginTop: 5 },
  container: { padding: 20 },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5EFE6",
  },
  loadingCard: { padding: 30, borderRadius: 20, alignItems: "center", gap: 15 },
  loadingText: { fontSize: 16, fontWeight: "600", color: "#F5EFE6" },
  pageHeading: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#5f4033",
    marginBottom: 20,
    alignSelf: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#5f4033",
    marginBottom: 10,
    marginTop: 15,
  },
  sectionSubTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#7a5a43",
    marginBottom: 8,
    marginTop: 5,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#d6c4b8",
  },
  pickerBox: {
    backgroundColor: "#fff",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#d6c4b8",
    marginBottom: 10,
    overflow: "hidden",
  },
  input: { marginLeft: 10, flex: 1, fontSize: 16, color: "#333", padding: 0 },
  pencilBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  radioGroup: { flexDirection: "row", marginBottom: 15, gap: 20 },
  radioRow: { flexDirection: "row", alignItems: "center", gap: 6 },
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
  radioLabel: { fontSize: 16, color: "#5f4033" },
  specialtyEditBtn: {
    borderRadius: 20,
    overflow: "hidden",
    marginTop: 5,
    marginBottom: 10,
    alignSelf: "flex-start",
  },
  specialtyEditGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 6,
    gap: 6,
  },
  specialtyEditText: { color: "#fff", fontSize: 12, fontWeight: "600" },
  passwordBtnWrapper: { borderRadius: 12, overflow: "hidden", marginTop: 20 },
  passwordBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 15,
    gap: 8,
  },
  passwordBtnText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  saveBtnWrapper: { borderRadius: 15, overflow: "hidden", marginTop: 20 },
  saveBtn: { padding: 15, alignItems: "center" },
  saveText: { color: "white", fontSize: 16, fontWeight: "bold" },
  logoutBtnWrapper: {
    borderRadius: 15,
    overflow: "hidden",
    marginTop: 15,
    marginBottom: 30,
  },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 15,
    gap: 8,
  },
  logoutText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  disabledBtn: { opacity: 0.6 },
  modalOverlay: {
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
    textAlign: "center",
    color: "#6A3C17",
  },
  modalSubtitle: {
    fontSize: 14,
    color: "#666",
    marginBottom: 15,
    textAlign: "center",
  },
  modalInput: {
    borderWidth: 1,
    borderColor: "#d6c4b8",
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  modalButtons: { flexDirection: "row", gap: 10, marginTop: 20 },
  modalBtn: {
    flex: 1,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  cancelModalBtn: { backgroundColor: "#ddd", padding: 12 },
  confirmModalBtnWrapper: { flex: 1, borderRadius: 8, overflow: "hidden" },
  confirmModalBtn: { padding: 12, alignItems: "center" },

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
  alertIconEmoji: { fontSize: 45, fontWeight: "bold" },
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
  alertButtonWrapper: { width: "auto", minWidth: 100 },
  alertButton: {
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: "center",
  },
  alertButtonText: { color: "#fff", fontSize: 16, fontWeight: "600" },
  logoutCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 25,
    alignItems: "center",
    backgroundColor: "#ddd",
  },
  logoutCancelText: { color: "#333", fontSize: 16, fontWeight: "600" },
  logoutConfirmButtonWrapper: { flex: 1, overflow: "hidden", borderRadius: 25 },
  logoutConfirmButton: {
    paddingVertical: 12,
    alignItems: "center",
    width: "100%",
  },
  logoutConfirmText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
