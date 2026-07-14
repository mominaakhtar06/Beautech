import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import * as Speech from "expo-speech";
import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Dimensions,
  Platform,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

export default function FaceCameraScreen() {
  const cameraRef = useRef<CameraView | null>(null);
  const router = useRouter();

  const [permission, requestPermission] = useCameraPermissions();
  const [capturing, setCapturing] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Voice guide function for button press
  const startVoiceAndCapture = () => {
    if (!cameraRef.current || capturing) return;

    setCapturing(true);
    setIsSpeaking(true);

    const message =
      "Your picture will be captured in 3 seconds. Please wait. Ensure proper lighting and keep your face centered in the circle.";

    Speech.stop(); // previous speech stop (important)

    Speech.speak(message, {
      language: "en-US",
      pitch: 1.0,
      rate: 0.9,
      onDone: () => {
        // Speech completed, now start countdown
        setIsSpeaking(false);
        startCountdown();
      },
      onError: () => {
        // If speech fails, still start countdown
        setIsSpeaking(false);
        startCountdown();
      },
    });
  };

  // Countdown function
  const startCountdown = () => {
    let counter = 3;
    setCountdown(counter);

    const countdownInterval = setInterval(() => {
      counter--;
      setCountdown(counter);

      // Speak the number
      Speech.speak(counter.toString(), {
        rate: 1.0,
        onDone: () => {
          // Optional: Do something after each number
        },
      });

      if (counter === 0) {
        clearInterval(countdownInterval);
        setCountdown(null);
        // Take picture ONLY after countdown completes
        setTimeout(() => {
          takePhoto();
        }, 100); // Small delay to ensure last number finishes
      }
    }, 1000);
  };

  // Camera open hotay hi voice chalao (optional - remove if you don't want auto voice)
  useEffect(() => {
    if (cameraReady) {
      // Optional: You can add a welcome voice here if needed
      // startWelcomeVoice();
    }
  }, [cameraReady]);

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <LinearGradient
        colors={["#6A3C17", "#8a5424"]}
        style={styles.permissionContainer}
      >
        <View style={styles.permissionCard}>
          <View style={styles.permissionIconContainer}>
            <Ionicons name="camera" size={50} color="#F5EFE6" />
          </View>
          <Text style={styles.permissionTitle}>Camera Permission Required</Text>
          <Text style={styles.permissionText}>
            We need camera access to capture your face for virtual makeup try-on
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>Allow Camera</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  // -------------------------
  // BACKEND FACE VALIDATION
  // -------------------------

  const validateFace = async (uri: string) => {
    const formData = new FormData();

    formData.append("file", {
      uri,
      name: "face.jpg",
      type: "image/jpeg",
    } as any);

    try {
      const response = await fetch("http://192.168.126.82:8000/validate-face", {
        method: "POST",
        body: formData,
      });

      const data = await response.json();

      if (!data.valid) {
        Alert.alert("Invalid Face", data.message);
        return false;
      }

      return true;
    } catch (error) {
      console.log(error);

      Alert.alert(
        "Connection Problem",
        "Unable to verify the photo right now. Please try again.",
      );

      return false;
    }
  };

  // -------------------------
  // CIRCLE CROP
  // -------------------------

  const cropFaceCircle = async (uri: string, width: number, height: number) => {
    const size = Math.min(width, height) * 0.6;

    // -------------------------
    // MOVE CLOSER VALIDATION
    // -------------------------

    if (size < 1000) {
      Alert.alert(
        "Move closer",
        "Please bring your face closer to the camera.",
      );

      return null;
    }

    const crop = {
      originX: width / 2 - size / 2,
      originY: height / 2 - size / 2,
      width: size,
      height: size,
    };

    const result = await ImageManipulator.manipulateAsync(uri, [{ crop }], {
      compress: 1,
      format: ImageManipulator.SaveFormat.JPEG,
    });

    return result.uri;
  };

  // -------------------------
  // CAPTURE PHOTO
  // -------------------------

  const takePhoto = async () => {
    if (!cameraRef.current) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 1,
        skipProcessing: false,
      });

      if (!photo?.uri) {
        Alert.alert("Capture failed");
        setCapturing(false);
        return;
      }

      const croppedUri = await cropFaceCircle(
        photo.uri,
        photo.width,
        photo.height,
      );

      if (!croppedUri) {
        setCapturing(false);
        return;
      }

      const valid = await validateFace(croppedUri);

      if (!valid) {
        setCapturing(false);
        return;
      }

      router.replace({
        pathname: "/(tabs)/tryon",
        params: { captured: croppedUri },
      });
    } catch (error) {
      console.log(error);
      Alert.alert("Camera error");
      setCapturing(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor="transparent"
        translucent
      />

      <CameraView
        style={styles.camera}
        facing="front"
        ref={cameraRef}
        onCameraReady={() => setCameraReady(true)}
      />

      {/* Header - WITHOUT FLASH BUTTON */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#F5EFE6" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Capture Your Face</Text>
        {/* Empty view for spacing - NO FLASH ICON */}
        <View style={styles.placeholder} />
      </View>

      {/* Face Guide Overlay */}
      <View style={styles.overlayContainer}>
        <View style={styles.guideCircle}>
          <View style={styles.guideCircleInner} />
        </View>
        <Text style={styles.guideText}>
          Position your face inside the circle
        </Text>
      </View>

      {/* Countdown Display */}
      {countdown !== null && (
        <View style={styles.countdownOverlay}>
          <View style={styles.countdownCircle}>
            <Text style={styles.countdownText}>{countdown}</Text>
          </View>
        </View>
      )}

      {/* Speaking Indicator */}
      {isSpeaking && (
        <View style={styles.speakingOverlay}>
          <View style={styles.speakingCard}>
            <Ionicons name="volume-high" size={40} color="#6A3C17" />
            <Text style={styles.speakingText}>
              Listening to instructions...
            </Text>
          </View>
        </View>
      )}

      {/* Capture Button */}
      <View style={styles.captureContainer}>
        <TouchableOpacity
          style={[
            styles.captureButton,
            (capturing || isSpeaking) && styles.captureButtonDisabled,
          ]}
          onPress={startVoiceAndCapture}
          disabled={capturing || isSpeaking || !cameraReady}
        >
          <LinearGradient
            colors={["#6A3C17", "#8a5424"]}
            style={styles.captureGradient}
          >
            <View style={styles.captureInner} />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Instructions */}
      <View style={styles.instructionsContainer}>
        <View style={styles.instructionItem}>
          <View style={styles.instructionIcon}>
            <Ionicons name="checkmark-circle" size={20} color="#F5EFE6" />
          </View>
          <Text style={styles.instructionText}>Full face required</Text>
        </View>
        <View style={styles.instructionItem}>
          <View style={styles.instructionIcon}>
            <Ionicons name="checkmark-circle" size={20} color="#F5EFE6" />
          </View>
          <Text style={styles.instructionText}>Look straight</Text>
        </View>
        <View style={styles.instructionItem}>
          <View style={styles.instructionIcon}>
            <Ionicons name="checkmark-circle" size={20} color="#F5EFE6" />
          </View>
          <Text style={styles.instructionText}>Good lighting</Text>
        </View>
      </View>

      {/* Capturing Overlay (during processing) */}
      {capturing && !isSpeaking && countdown === null && (
        <View style={styles.capturingOverlay}>
          <View style={styles.capturingCard}>
            <Ionicons name="camera" size={50} color="#F5EFE6" />
            <Text style={styles.capturingText}>Processing...</Text>
            <Text style={styles.capturingSubtext}>Please wait</Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  camera: {
    flex: 1,
  },
  header: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 30,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    zIndex: 10,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(106,60,23,0.8)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(245,239,230,0.3)",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#F5EFE6",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  placeholder: {
    width: 44,
    height: 44,
  },
  overlayContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  guideCircle: {
    width: SCREEN_WIDTH * 0.7,
    height: SCREEN_WIDTH * 0.7,
    borderRadius: SCREEN_WIDTH * 0.35,
    borderWidth: 3,
    borderColor: "#F5EFE6",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "transparent",
  },
  guideCircleInner: {
    width: "90%",
    height: "90%",
    borderRadius: "100%",
    borderWidth: 2,
    borderColor: "rgba(245,239,230,0.5)",
    borderStyle: "dashed",
  },
  guideText: {
    color: "#F5EFE6",
    fontSize: 16,
    fontWeight: "600",
    marginTop: 20,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  captureContainer: {
    position: "absolute",
    bottom: 100,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    overflow: "hidden",
    borderWidth: 4,
    borderColor: "#F5EFE6",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  captureButtonDisabled: {
    opacity: 0.5,
  },
  captureGradient: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#F5EFE6",
    borderWidth: 2,
    borderColor: "#6A3C17",
  },
  instructionsContainer: {
    position: "absolute",
    bottom: 180,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 20,
    paddingHorizontal: 20,
  },
  instructionItem: {
    alignItems: "center",
    gap: 4,
  },
  instructionIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(106,60,23,0.8)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(245,239,230,0.3)",
  },
  instructionText: {
    color: "#F5EFE6",
    fontSize: 12,
    fontWeight: "500",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  capturingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  capturingCard: {
    backgroundColor: "#fff",
    padding: 30,
    borderRadius: 20,
    alignItems: "center",
    gap: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 2,
    borderColor: "#6A3C17",
    width: SCREEN_WIDTH - 80,
  },
  capturingText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#6A3C17",
    marginTop: 10,
  },
  capturingSubtext: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
  },
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  permissionCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    width: "100%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  permissionIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#6A3C17",
    marginBottom: 10,
    textAlign: "center",
  },
  permissionText: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
    marginBottom: 25,
    lineHeight: 20,
  },
  permissionButton: {
    backgroundColor: "#6A3C17",
    paddingVertical: 14,
    paddingHorizontal: 30,
    borderRadius: 12,
    width: "100%",
    alignItems: "center",
  },
  permissionButtonText: {
    color: "#F5EFE6",
    fontSize: 16,
    fontWeight: "700",
  },
  countdownOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 100,
  },
  countdownCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "rgba(106,60,23,0.9)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#F5EFE6",
  },
  countdownText: {
    fontSize: 60,
    fontWeight: "bold",
    color: "#F5EFE6",
  },
  speakingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    zIndex: 100,
  },
  speakingCard: {
    backgroundColor: "#fff",
    padding: 30,
    borderRadius: 20,
    alignItems: "center",
    gap: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    borderWidth: 2,
    borderColor: "#6A3C17",
    width: SCREEN_WIDTH - 80,
  },
  speakingText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#6A3C17",
    textAlign: "center",
  },
});
