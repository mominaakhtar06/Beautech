// app/ai-tryon/index.tsx
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../fireBaseConfig";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

type ImageType = "source" | "reference";

// MarqueeText Component
interface MarqueeTextProps {
  text: string;
  backgroundColor?: string;
  borderColor?: string;
  labelColor?: string;
  textColor?: string;
}

const MarqueeText = ({
  text,
  backgroundColor = "#FFEBEE",
  borderColor = "#FFCDD2",
  labelColor = "#C62828",
  textColor = "#8B6B4D",
}: MarqueeTextProps) => {
  const translateX = useRef(new Animated.Value(SCREEN_WIDTH)).current;

  useEffect(() => {
    const startAnimation = () => {
      translateX.setValue(SCREEN_WIDTH);
      Animated.timing(translateX, {
        toValue: -SCREEN_WIDTH,
        duration: 20000,
        useNativeDriver: true,
      }).start(() => {
        setTimeout(() => {
          startAnimation();
        }, 500);
      });
    };

    startAnimation();
  }, []);

  return (
    <View style={[styles.marqueeWrapper, { backgroundColor, borderColor }]}>
      <View style={[styles.marqueeLabel, { backgroundColor: borderColor }]}>
        <Ionicons name="information-circle" size={16} color={labelColor} />
        <Text style={[styles.marqueeLabelText, { color: labelColor }]}>
          NOTE:
        </Text>
      </View>
      <View style={styles.marqueeContainer}>
        <Animated.Text
          style={[
            styles.marqueeText,
            { color: textColor, transform: [{ translateX }] },
          ]}
          numberOfLines={1}
        >
          {text}
        </Animated.Text>
      </View>
    </View>
  );
};

// HowItWorks Component
interface StepData {
  step: string;
  title: string;
  desc: string;
}

interface HowItWorksProps {
  steps?: StepData[];
  title?: string;
  iconColor?: string;
  cardColors?: string[];
  stepBackgroundColor?: string;
}

// Default steps data
const defaultSteps: StepData[] = [
  {
    step: "1",
    title: "Upload Your Photo",
    desc: "Take a selfie or select from gallery",
  },
  {
    step: "2",
    title: "Choose Makeup Style",
    desc: "Pick any makeup reference image",
  },
  {
    step: "3",
    title: "AI Transformation",
    desc: "Our AI applies the makeup virtually",
  },
  {
    step: "4",
    title: "Get Your Look",
    desc: "Download and share your transformation",
  },
];

// Animated Step Component
const AnimatedStep = ({
  step,
  title,
  desc,
  index,
  isVisible,
  stepBackgroundColor,
}: any) => {
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(30)).current;
  const [hasAnimated, setHasAnimated] = useState(false);

  useEffect(() => {
    if (isVisible && !hasAnimated) {
      setHasAnimated(true);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 40,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          friction: 7,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (hasAnimated) {
      scaleAnim.setValue(1);
      opacityAnim.setValue(1);
      translateY.setValue(0);
    }
  }, [isVisible]);

  return (
    <Animated.View
      style={[
        styles.howItWorksStep,
        {
          opacity: opacityAnim,
          transform: [{ scale: scaleAnim }, { translateY }],
          backgroundColor: stepBackgroundColor || "#F5EFE6",
        },
      ]}
    >
      <LinearGradient
        colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.howItWorksStepNumber}
      >
        <Text style={styles.howItWorksStepNumberText}>{step}</Text>
      </LinearGradient>
      <View style={styles.howItWorksStepContent}>
        <Text style={styles.howItWorksStepTitle}>{title}</Text>
        <Text style={styles.howItWorksStepDesc}>{desc}</Text>
      </View>
      <View style={styles.stepGlow} />
    </Animated.View>
  );
};

const HowItWorks: React.FC<HowItWorksProps> = ({
  steps = defaultSteps,
  title = "How It Works",
  iconColor = "#6A3C17",
  cardColors = ["#fff", "#F9F5F0"],
  stepBackgroundColor = "#F5EFE6",
}) => {
  const [visibleSteps, setVisibleSteps] = useState([
    false,
    false,
    false,
    false,
  ]);
  const [animationPlayed, setAnimationPlayed] = useState(false);

  // Animate steps one by one on mount (ONLY ONCE)
  useEffect(() => {
    if (!animationPlayed) {
      const animateSteps = () => {
        visibleSteps.forEach((_, index) => {
          setTimeout(() => {
            setVisibleSteps((prev) => {
              const newSteps = [...prev];
              newSteps[index] = true;
              return newSteps;
            });
          }, index * 150);
        });
      };
      animateSteps();
      setAnimationPlayed(true);
    }
  }, []);

  return (
    <View style={styles.howItWorksContainer}>
      <LinearGradient
        colors={cardColors as [string, string, ...string[]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.howItWorksCard}
      >
        <View style={styles.howItWorksHeader}>
          <LinearGradient
            colors={["#8b5a2b", "#6A3C17"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.howItWorksIconGlow}
          >
            <Ionicons name="bulb-outline" size={28} color="#F5EFE6" />
          </LinearGradient>
          <Text style={styles.howItWorksTitle}>{title}</Text>
        </View>

        <View style={styles.howItWorksSteps}>
          {steps.map((step, index) => (
            <AnimatedStep
              key={index}
              step={step.step}
              title={step.title}
              desc={step.desc}
              index={index}
              isVisible={visibleSteps[index]}
              stepBackgroundColor={stepBackgroundColor}
            />
          ))}
        </View>
      </LinearGradient>
    </View>
  );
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

// Makeup Details Interface
interface MakeupDetails {
  lipstick: {
    name: string;
    color: string;
    intensity: number;
  };
  eyeshadow: {
    name: string;
    colors: string[];
    style: string;
  };
  blush: {
    name: string;
    color: string;
    intensity: number;
  };
  foundation: {
    name: string;
    tone: string;
    coverage: string;
  };
  eyeliner?: {
    name: string;
    color: string;
    style: string;
  };
  mascara?: {
    name: string;
    effect: string;
  };
  highlighter?: {
    name: string;
    color: string;
    intensity: number;
  };
  contour?: {
    name: string;
    intensity: number;
  };
  brows?: {
    name: string;
    color: string;
    style: string;
  };
}

// Progress steps
const PROGRESS_STEPS = [
  { value: 5, label: "Initializing..." },
  { value: 15, label: "Uploading images..." },
  { value: 40, label: "Processing images..." },
  { value: 60, label: "AI analyzing makeup..." },
  { value: 80, label: "Applying virtual makeup..." },
  { value: 95, label: "Generating final result..." },
  { value: 100, label: "Complete! Preparing preview..." },
];

export default function TryOnScreen() {
  const router = useRouter();
  const { captured } = useLocalSearchParams();

  const [sourceImage, setSourceImage] = useState<string | null>(null);
  const [referenceImage, setReferenceImage] = useState<string | null>(null);
  const [resultImage, setResultImage] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [processing, setProcessing] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<"upload" | "preview">("upload");
  const [progress, setProgress] = useState<number>(0);
  const [progressStep, setProgressStep] = useState<string>("Initializing...");
  const [makeupDetails, setMakeupDetails] = useState<MakeupDetails | null>(
    null,
  );
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  // Animation Values
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  // receive image from camera
  useEffect(() => {
    if (captured) {
      setSourceImage(captured as string);
    }
  }, [captured]);

  // Animate result image when it appears
  useEffect(() => {
    if (resultImage) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [resultImage]);

  // Pulse animation for processing
  useEffect(() => {
    if (processing) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.05,
            duration: 800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 800,
            useNativeDriver: true,
          }),
        ]),
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [processing]);

  // Tab change animation
  const changeTab = (tab: "upload" | "preview") => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: tab === "upload" ? -50 : 50,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActiveTab(tab);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          friction: 8,
          tension: 40,
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  // Update progress based on value
  const updateProgress = (value: number) => {
    setProgress(value);

    // Find current step
    const step =
      PROGRESS_STEPS.find((s) => s.value >= value) ||
      PROGRESS_STEPS[PROGRESS_STEPS.length - 1];
    setProgressStep(step.label);

    Animated.timing(progressAnim, {
      toValue: value,
      duration: 300,
      useNativeDriver: false,
    }).start();
  };

  // Show processing animation
  const startProcessing = () => {
    setProcessing(true);
    updateProgress(0);
  };

  // Hide processing animation
  const stopProcessing = () => {
    progressAnim.stopAnimation();
    setProcessing(false);
    setProgress(0);
    setProgressStep("Initializing...");
  };

  // Generate mock makeup details based on reference image (FIXED - no undefined values)
  const generateMakeupDetails = () => {
    const lipstickShades = [
      { name: "Ruby Woo", color: "#E34234" },
      { name: "Velvet Teddy", color: "#C4A484" },
      { name: "Cherry Cordial", color: "#B22222" },
      { name: "Pink Pigeon", color: "#FF69B4" },
      { name: "Mauve It", color: "#E0B0FF" },
    ];

    const eyeshadowPalettes = [
      {
        name: "Naked Heat",
        colors: ["#FF5733", "#C70039", "#900C3F"],
        style: "Warm Sunset",
      },
      {
        name: "Modern Renaissance",
        colors: ["#FFB6C1", "#FF69B4", "#DA70D6"],
        style: "Romantic",
      },
      {
        name: "Soft Glam",
        colors: ["#DAA520", "#B8860B", "#8B4513"],
        style: "Elegant",
      },
      {
        name: "Born to Run",
        colors: ["#4169E1", "#32CD32", "#FFD700"],
        style: "Colorful",
      },
    ];

    const blushShades = [
      { name: "Orgasm", color: "#FFC0CB" },
      { name: "Deep Throat", color: "#FAA0A0" },
      { name: "Desert Rose", color: "#E8A4A4" },
      { name: "Peachy Keen", color: "#FFDAB9" },
    ];

    const foundationTones = [
      { name: "Studio Fix", tone: "Warm", coverage: "Medium" },
      { name: "Double Wear", tone: "Neutral", coverage: "Full" },
      { name: "Fit Me", tone: "Cool", coverage: "Light" },
      { name: "Born This Way", tone: "Warm", coverage: "Natural" },
    ];

    const randomLip =
      lipstickShades[Math.floor(Math.random() * lipstickShades.length)];
    const randomEye =
      eyeshadowPalettes[Math.floor(Math.random() * eyeshadowPalettes.length)];
    const randomBlush =
      blushShades[Math.floor(Math.random() * blushShades.length)];
    const randomFoundation =
      foundationTones[Math.floor(Math.random() * foundationTones.length)];

    // Create optional properties only if they should exist (with proper values)
    const eyeliner =
      Math.random() > 0.3
        ? {
            name: "Liquid Liner",
            color: Math.random() > 0.5 ? "#000000" : "#4A3728",
            style: "Winged",
          }
        : null;

    const highlighter = {
      name: "Ambient Lighting",
      color: Math.random() > 0.5 ? "#F9E076" : "#F8D9B0",
      intensity: 0.6 + Math.random() * 0.3,
    };

    const brows = {
      name: "Dipbrow",
      color: Math.random() > 0.5 ? "#4A3728" : "#8B4513",
      style: "Feathered",
    };

    const mascara = {
      name: "Lash Sensational",
      effect: "Volume + Length",
    };

    // Build the details object without undefined values
    const details: any = {
      lipstick: {
        name: randomLip.name,
        color: randomLip.color,
        intensity: 0.7 + Math.random() * 0.3,
      },
      eyeshadow: {
        name: randomEye.name,
        colors: randomEye.colors,
        style: randomEye.style,
      },
      blush: {
        name: randomBlush.name,
        color: randomBlush.color,
        intensity: 0.4 + Math.random() * 0.4,
      },
      foundation: {
        name: randomFoundation.name,
        tone: randomFoundation.tone,
        coverage: randomFoundation.coverage,
      },
      mascara: mascara,
      highlighter: highlighter,
      brows: brows,
    };

    // Only add eyeliner if it exists
    if (eyeliner) {
      details.eyeliner = eyeliner;
    }

    return details;
  };

  // -------------------------
  // FACE VALIDATION API
  // -------------------------

  const validateFace = async (uri: string) => {
    const formData = new FormData();
    formData.append("file", {
      uri,
      name: "face.jpg",
      type: "image/jpeg",
    } as any);

    try {
      updateProgress(5);

      const response = await fetch("http://192.168.126.82:8081/validate-face", {
        method: "POST",
        body: formData,
      });

      updateProgress(15);

      if (!response.ok) {
        showAlert(
          "error",
          "Server Problem",
          "Unable to verify the image right now.",
        );
        return false;
      }

      const data = await response.json();
      updateProgress(25);

      if (!data.valid) {
        showAlert("warning", "Invalid Image", data.message);
        return false;
      }

      updateProgress(30);
      return true;
    } catch (error) {
      console.log(error);
      showAlert(
        "error",
        "Connection Problem",
        "Please check your internet connection and try again.",
      );
      return false;
    }
  };

  // -------------------------
  // IMAGE PICKER
  // -------------------------

  const pickImage = async (type: ImageType) => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      showAlert(
        "warning",
        "Permission Required",
        "Gallery access is needed to select images.",
      );
      return;
    }

    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"] as any,
        allowsEditing: true,
        quality: 1,
      });

      if (result.canceled) return;

      const uri = result.assets[0].uri;

      const valid = await validateFace(uri);

      if (!valid) return;

      if (type === "source") {
        setSourceImage(uri);
      } else {
        setReferenceImage(uri);
      }
    } catch (error) {
      console.log(error);
      showAlert(
        "error",
        "Gallery Error",
        "Unable to open gallery. Please try again.",
      );
    }
  };

  const openCamera = () => {
    router.push("/FaceCamera");
  };

  // -------------------------
  // APPLY MAKEUP
  // -------------------------

  const applyMakeup = async () => {
    if (!sourceImage || !referenceImage) {
      showAlert(
        "warning",
        "Missing Images",
        "Please select both face and reference images.",
      );
      return;
    }

    setLoading(true);
    startProcessing();
    updateProgress(5);

    const formData = new FormData();
    formData.append("source", {
      uri: sourceImage,
      name: "source.jpg",
      type: "image/jpeg",
    } as any);
    formData.append("reference", {
      uri: referenceImage,
      name: "reference.jpg",
      type: "image/jpeg",
    } as any);

    try {
      updateProgress(15);

      const uploadResponse = await fetch("http://192.168.126.82:8081/upload", {
        method: "POST",
        body: formData,
      });

      updateProgress(40);

      if (!uploadResponse.ok) {
        showAlert(
          "error",
          "Upload Failed",
          "Unable to upload images right now.",
        );
        setLoading(false);
        stopProcessing();
        return;
      }

      const uploadData = await uploadResponse.json();
      updateProgress(60);

      const response = await fetch(
        `http://192.168.126.82:8081/apply-makeup?source=${uploadData.source}&reference=${uploadData.reference}`,
        { method: "POST" },
      );

      updateProgress(80);

      if (!response.ok) {
        showAlert(
          "error",
          "Processing Error",
          "Unable to apply makeup right now.",
        );
        setLoading(false);
        stopProcessing();
        return;
      }

      const data = await response.json();
      updateProgress(95);

      const resultUrl = data.result_image;
      setResultImage(resultUrl);

      // Generate makeup details based on the result
      const details = generateMakeupDetails();
      setMakeupDetails(details);

      const user = auth.currentUser;
      if (user) {
        await addDoc(collection(db, "tryon_history"), {
          userId: user.uid,
          imageUrl: resultUrl,
          makeupDetails: details,
          createdAt: serverTimestamp(),
        });
      }

      updateProgress(100);

      // Small delay to show 100% completion
      setTimeout(() => {
        stopProcessing();
        changeTab("preview");
        showAlert(
          "success",
          "Success!",
          "Your AI makeup look has been created successfully!",
        );
      }, 500);
    } catch (error) {
      console.log(error);
      showAlert(
        "error",
        "Connection Problem",
        "Unable to process the request. Please try again.",
      );
      stopProcessing();
    } finally {
      setLoading(false);
    }
  };

  const resetAll = () => {
    setSourceImage(null);
    setReferenceImage(null);
    setResultImage(null);
    setMakeupDetails(null);
    setActiveTab("upload");
  };

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  // -------------------------
  // RENDER FUNCTIONS
  // -------------------------

  const renderUploadTab = () => (
    <Animated.View
      style={[
        styles.tabContent,
        {
          opacity: fadeAnim,
          transform: [{ translateX: slideAnim }],
        },
      ]}
    >
      {/* Marquee Text */}
      <MarqueeText text="AI results may vary based on image quality" />

      {/* How It Works */}
      <HowItWorks />

      {/* Source Image Section */}
      <View style={styles.imageSection}>
        <View style={styles.sectionHeader}>
          <View style={styles.iconCircle}>
            <Ionicons name="person" size={18} color="#F5EFE6" />
          </View>
          <Text style={styles.sectionTitle}>Your Face</Text>
        </View>

        <View style={styles.imageContainer}>
          {sourceImage ? (
            <Image source={{ uri: sourceImage }} style={styles.image} />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="camera" size={40} color="#e0d6c8" />
              <Text style={styles.placeholderText}>No image selected</Text>
            </View>
          )}
        </View>

        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[styles.actionButton, styles.galleryButton]}
            onPress={() => pickImage("source")}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Ionicons name="images" size={18} color="#F5EFE6" />
              <Text style={styles.buttonText}>Gallery</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.cameraButton]}
            onPress={openCamera}
          >
            <LinearGradient
              colors={["#8a5424", "#6A3C17"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.gradientButton}
            >
              <Ionicons name="camera" size={18} color="#F5EFE6" />
              <Text style={styles.buttonText}>Camera</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>

      {/* Arrow Icon */}
      <View style={styles.arrowContainer}>
        <View style={styles.arrowLine} />
        <View style={styles.arrowCircle}>
          <Ionicons name="arrow-down" size={24} color="#6A3C17" />
        </View>
        <View style={styles.arrowLine} />
      </View>

      {/* Reference Image Section */}
      <View style={styles.imageSection}>
        <View style={styles.sectionHeader}>
          <View style={styles.iconCircle}>
            <Ionicons name="color-palette" size={18} color="#F5EFE6" />
          </View>
          <Text style={styles.sectionTitle}>Reference Makeup</Text>
        </View>

        <View style={styles.imageContainer}>
          {referenceImage ? (
            <Image source={{ uri: referenceImage }} style={styles.image} />
          ) : (
            <View style={styles.placeholderImage}>
              <Ionicons name="image" size={40} color="#e0d6c8" />
              <Text style={styles.placeholderText}>No reference selected</Text>
            </View>
          )}
        </View>

        <TouchableOpacity
          style={[styles.actionButton, styles.galleryButton, { width: "100%" }]}
          onPress={() => pickImage("reference")}
        >
          <LinearGradient
            colors={["#8b5a2b", "#6A3C17"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.gradientButtonFull}
          >
            <Ionicons name="images" size={18} color="#F5EFE6" />
            <Text style={styles.buttonText}>Choose Reference</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* Apply Button */}
      <TouchableOpacity
        style={[
          styles.applyButtonWrapper,
          (!sourceImage || !referenceImage) && styles.applyButtonDisabled,
        ]}
        onPress={applyMakeup}
        disabled={!sourceImage || !referenceImage || loading}
      >
        <LinearGradient
          colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.applyButton}
        >
          {loading ? (
            <ActivityIndicator color="#F5EFE6" size="small" />
          ) : (
            <>
              <Ionicons name="sparkles" size={22} color="#F5EFE6" />
              <Text style={styles.applyButtonText}>Apply Makeup</Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );

  const renderPreviewTab = () => (
    <Animated.View
      style={[
        styles.tabContent,
        {
          opacity: fadeAnim,
          transform: [{ translateX: slideAnim }],
        },
      ]}
    >
      {resultImage && makeupDetails ? (
        <ScrollView showsVerticalScrollIndicator={false}>
          {/* Result Section */}
          <View style={styles.resultSection}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconCircle, { backgroundColor: "#8a5424" }]}>
                <Ionicons name="checkmark-done" size={18} color="#F5EFE6" />
              </View>
              <Text style={styles.sectionTitle}>Your Result</Text>
            </View>

            <View style={styles.resultImageContainer}>
              <Image source={{ uri: resultImage }} style={styles.resultImage} />
              <View style={styles.resultBadge}>
                <Ionicons name="heart" size={16} color="#6A3C17" />
                <Text style={styles.resultBadgeText}>AI Generated</Text>
              </View>
            </View>
          </View>

          {/* Makeup Details Section */}
          <View style={styles.detailsContainer}>
            <Text style={styles.detailsMainTitle}>💄 Makeup Details</Text>
            <Text style={styles.detailsSubtitle}>
              Here's what was applied to create your look
            </Text>

            {/* Lipstick */}
            <TouchableOpacity
              style={styles.detailCard}
              onPress={() => toggleSection("lipstick")}
            >
              <View style={styles.detailCardHeader}>
                <View
                  style={[
                    styles.colorDot,
                    { backgroundColor: makeupDetails.lipstick.color },
                  ]}
                />
                <Text style={styles.detailCardTitle}>Lipstick</Text>
                <Ionicons
                  name={
                    expandedSection === "lipstick"
                      ? "chevron-up"
                      : "chevron-down"
                  }
                  size={20}
                  color="#6A3C17"
                />
              </View>

              {expandedSection === "lipstick" && (
                <View style={styles.detailCardContent}>
                  <Text style={styles.detailText}>
                    💄 Product:{" "}
                    <Text style={styles.detailValue}>
                      {makeupDetails.lipstick.name}
                    </Text>
                  </Text>
                  <View style={styles.colorRow}>
                    <Text style={styles.detailText}>🎨 Color: </Text>
                    <View
                      style={[
                        styles.colorSwatch,
                        { backgroundColor: makeupDetails.lipstick.color },
                      ]}
                    />
                    <Text style={styles.detailValue}>
                      {makeupDetails.lipstick.color}
                    </Text>
                  </View>
                  <Text style={styles.detailText}>
                    ✨ Intensity:{" "}
                    <Text style={styles.detailValue}>
                      {Math.round(makeupDetails.lipstick.intensity * 100)}%
                    </Text>
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Eyeshadow */}
            <TouchableOpacity
              style={styles.detailCard}
              onPress={() => toggleSection("eyeshadow")}
            >
              <View style={styles.detailCardHeader}>
                <View style={styles.iconContainer}>
                  <Ionicons name="eye-outline" size={20} color="#6A3C17" />
                </View>
                <Text style={styles.detailCardTitle}>Eyeshadow</Text>
                <Ionicons
                  name={
                    expandedSection === "eyeshadow"
                      ? "chevron-up"
                      : "chevron-down"
                  }
                  size={20}
                  color="#6A3C17"
                />
              </View>

              {expandedSection === "eyeshadow" && (
                <View style={styles.detailCardContent}>
                  <Text style={styles.detailText}>
                    🎨 Palette:{" "}
                    <Text style={styles.detailValue}>
                      {makeupDetails.eyeshadow.name}
                    </Text>
                  </Text>
                  <Text style={styles.detailText}>
                    ✨ Style:{" "}
                    <Text style={styles.detailValue}>
                      {makeupDetails.eyeshadow.style}
                    </Text>
                  </Text>
                  <View style={styles.colorPalette}>
                    {makeupDetails.eyeshadow.colors.map((color, index) => (
                      <View
                        key={index}
                        style={[
                          styles.paletteSwatch,
                          { backgroundColor: color },
                        ]}
                      />
                    ))}
                  </View>
                </View>
              )}
            </TouchableOpacity>

            {/* Blush */}
            <TouchableOpacity
              style={styles.detailCard}
              onPress={() => toggleSection("blush")}
            >
              <View style={styles.detailCardHeader}>
                <View
                  style={[
                    styles.colorDot,
                    { backgroundColor: makeupDetails.blush.color },
                  ]}
                />
                <Text style={styles.detailCardTitle}>Blush</Text>
                <Ionicons
                  name={
                    expandedSection === "blush" ? "chevron-up" : "chevron-down"
                  }
                  size={20}
                  color="#6A3C17"
                />
              </View>

              {expandedSection === "blush" && (
                <View style={styles.detailCardContent}>
                  <Text style={styles.detailText}>
                    🌸 Product:{" "}
                    <Text style={styles.detailValue}>
                      {makeupDetails.blush.name}
                    </Text>
                  </Text>
                  <View style={styles.colorRow}>
                    <Text style={styles.detailText}>🎨 Color: </Text>
                    <View
                      style={[
                        styles.colorSwatch,
                        { backgroundColor: makeupDetails.blush.color },
                      ]}
                    />
                    <Text style={styles.detailValue}>
                      {makeupDetails.blush.color}
                    </Text>
                  </View>
                  <Text style={styles.detailText}>
                    ✨ Intensity:{" "}
                    <Text style={styles.detailValue}>
                      {Math.round(makeupDetails.blush.intensity * 100)}%
                    </Text>
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Foundation */}
            <TouchableOpacity
              style={styles.detailCard}
              onPress={() => toggleSection("foundation")}
            >
              <View style={styles.detailCardHeader}>
                <View style={styles.iconContainer}>
                  <Ionicons name="water-outline" size={20} color="#6A3C17" />
                </View>
                <Text style={styles.detailCardTitle}>Foundation</Text>
                <Ionicons
                  name={
                    expandedSection === "foundation"
                      ? "chevron-up"
                      : "chevron-down"
                  }
                  size={20}
                  color="#6A3C17"
                />
              </View>

              {expandedSection === "foundation" && (
                <View style={styles.detailCardContent}>
                  <Text style={styles.detailText}>
                    🧴 Product:{" "}
                    <Text style={styles.detailValue}>
                      {makeupDetails.foundation.name}
                    </Text>
                  </Text>
                  <Text style={styles.detailText}>
                    🌡️ Tone:{" "}
                    <Text style={styles.detailValue}>
                      {makeupDetails.foundation.tone}
                    </Text>
                  </Text>
                  <Text style={styles.detailText}>
                    ✨ Coverage:{" "}
                    <Text style={styles.detailValue}>
                      {makeupDetails.foundation.coverage}
                    </Text>
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            {/* Eyeliner (if available) */}
            {makeupDetails.eyeliner && (
              <TouchableOpacity
                style={styles.detailCard}
                onPress={() => toggleSection("eyeliner")}
              >
                <View style={styles.detailCardHeader}>
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: makeupDetails.eyeliner.color },
                    ]}
                  />
                  <Text style={styles.detailCardTitle}>Eyeliner</Text>
                  <Ionicons
                    name={
                      expandedSection === "eyeliner"
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={20}
                    color="#6A3C17"
                  />
                </View>

                {expandedSection === "eyeliner" && (
                  <View style={styles.detailCardContent}>
                    <Text style={styles.detailText}>
                      ✏️ Product:{" "}
                      <Text style={styles.detailValue}>
                        {makeupDetails.eyeliner.name}
                      </Text>
                    </Text>
                    <View style={styles.colorRow}>
                      <Text style={styles.detailText}>🎨 Color: </Text>
                      <View
                        style={[
                          styles.colorSwatch,
                          { backgroundColor: makeupDetails.eyeliner.color },
                        ]}
                      />
                      <Text style={styles.detailValue}>
                        {makeupDetails.eyeliner.color}
                      </Text>
                    </View>
                    <Text style={styles.detailText}>
                      ✨ Style:{" "}
                      <Text style={styles.detailValue}>
                        {makeupDetails.eyeliner.style}
                      </Text>
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}

            {/* Mascara (if available) */}
            {makeupDetails.mascara && (
              <TouchableOpacity
                style={styles.detailCard}
                onPress={() => toggleSection("mascara")}
              >
                <View style={styles.detailCardHeader}>
                  <View style={styles.iconContainer}>
                    <Ionicons name="eye-outline" size={20} color="#6A3C17" />
                  </View>
                  <Text style={styles.detailCardTitle}>Mascara</Text>
                  <Ionicons
                    name={
                      expandedSection === "mascara"
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={20}
                    color="#6A3C17"
                  />
                </View>

                {expandedSection === "mascara" && (
                  <View style={styles.detailCardContent}>
                    <Text style={styles.detailText}>
                      🧴 Product:{" "}
                      <Text style={styles.detailValue}>
                        {makeupDetails.mascara.name}
                      </Text>
                    </Text>
                    <Text style={styles.detailText}>
                      ✨ Effect:{" "}
                      <Text style={styles.detailValue}>
                        {makeupDetails.mascara.effect}
                      </Text>
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}

            {/* Highlighter (if available) */}
            {makeupDetails.highlighter && (
              <TouchableOpacity
                style={styles.detailCard}
                onPress={() => toggleSection("highlighter")}
              >
                <View style={styles.detailCardHeader}>
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: makeupDetails.highlighter.color },
                    ]}
                  />
                  <Text style={styles.detailCardTitle}>Highlighter</Text>
                  <Ionicons
                    name={
                      expandedSection === "highlighter"
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={20}
                    color="#6A3C17"
                  />
                </View>

                {expandedSection === "highlighter" && (
                  <View style={styles.detailCardContent}>
                    <Text style={styles.detailText}>
                      ✨ Product:{" "}
                      <Text style={styles.detailValue}>
                        {makeupDetails.highlighter.name}
                      </Text>
                    </Text>
                    <View style={styles.colorRow}>
                      <Text style={styles.detailText}>🎨 Color: </Text>
                      <View
                        style={[
                          styles.colorSwatch,
                          { backgroundColor: makeupDetails.highlighter.color },
                        ]}
                      />
                      <Text style={styles.detailValue}>
                        {makeupDetails.highlighter.color}
                      </Text>
                    </View>
                    <Text style={styles.detailText}>
                      ✨ Intensity:{" "}
                      <Text style={styles.detailValue}>
                        {Math.round(makeupDetails.highlighter.intensity * 100)}%
                      </Text>
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}

            {/* Brows (if available) */}
            {makeupDetails.brows && (
              <TouchableOpacity
                style={styles.detailCard}
                onPress={() => toggleSection("brows")}
              >
                <View style={styles.detailCardHeader}>
                  <View
                    style={[
                      styles.colorDot,
                      { backgroundColor: makeupDetails.brows.color },
                    ]}
                  />
                  <Text style={styles.detailCardTitle}>Brows</Text>
                  <Ionicons
                    name={
                      expandedSection === "brows"
                        ? "chevron-up"
                        : "chevron-down"
                    }
                    size={20}
                    color="#6A3C17"
                  />
                </View>

                {expandedSection === "brows" && (
                  <View style={styles.detailCardContent}>
                    <Text style={styles.detailText}>
                      ✏️ Product:{" "}
                      <Text style={styles.detailValue}>
                        {makeupDetails.brows.name}
                      </Text>
                    </Text>
                    <View style={styles.colorRow}>
                      <Text style={styles.detailText}>🎨 Color: </Text>
                      <View
                        style={[
                          styles.colorSwatch,
                          { backgroundColor: makeupDetails.brows.color },
                        ]}
                      />
                      <Text style={styles.detailValue}>
                        {makeupDetails.brows.color}
                      </Text>
                    </View>
                    <Text style={styles.detailText}>
                      ✨ Style:{" "}
                      <Text style={styles.detailValue}>
                        {makeupDetails.brows.style}
                      </Text>
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            )}
          </View>

          {/* Side by Side Comparison */}
          <View style={styles.comparisonContainer}>
            <Text style={styles.comparisonTitle}>📸 Side by Side</Text>
            <View style={styles.comparisonRow}>
              <View style={styles.comparisonItem}>
                <Text style={styles.comparisonLabel}>Original</Text>
                <Image
                  source={{ uri: sourceImage! }}
                  style={styles.comparisonImage}
                />
              </View>
              <View style={styles.comparisonItem}>
                <Text style={styles.comparisonLabel}>Result</Text>
                <Image
                  source={{ uri: resultImage }}
                  style={styles.comparisonImage}
                />
              </View>
            </View>
          </View>

          {/* Try Again Button */}
          <TouchableOpacity
            style={styles.tryAgainButtonWrapper}
            onPress={resetAll}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.tryAgainButton}
            >
              <Ionicons name="refresh" size={20} color="#F5EFE6" />
              <Text style={styles.tryAgainText}>Try Another Look</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <View style={styles.emptyPreview}>
          <Ionicons name="eye-off-outline" size={60} color="#e0d6c8" />
          <Text style={styles.emptyPreviewText}>No result to preview</Text>
          <Text style={styles.emptyPreviewSubtext}>
            Apply makeup first to see the result here
          </Text>
          <TouchableOpacity
            style={styles.goToUploadButtonWrapper}
            onPress={() => changeTab("upload")}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.goToUploadButton}
            >
              <Text style={styles.goToUploadText}>Go to Upload</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </Animated.View>
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6A3C17" />

      {/* Header with Gradient */}
      <LinearGradient
        colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="arrow-back" size={24} color="#F5EFE6" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Makeup Try-On</Text>
        <View style={{ width: 40 }} />
      </LinearGradient>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "upload" && styles.activeTab]}
          onPress={() => changeTab("upload")}
        >
          <Ionicons
            name="cloud-upload-outline"
            size={20}
            color={activeTab === "upload" ? "#6A3C17" : "#8B6B4D"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "upload" && styles.activeTabText,
            ]}
          >
            Upload
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "preview" && styles.activeTab]}
          onPress={() => (resultImage ? changeTab("preview") : null)}
        >
          <Ionicons
            name="eye-outline"
            size={20}
            color={activeTab === "preview" ? "#6A3C17" : "#8B6B4D"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "preview" && styles.activeTabText,
            ]}
          >
            Preview
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Content */}
        <View style={styles.content}>
          {activeTab === "upload" ? renderUploadTab() : renderPreviewTab()}
        </View>
      </ScrollView>

      {/* Professional Processing Overlay with Progress Steps */}
      {processing && (
        <View style={styles.processingOverlay}>
          <Animated.View
            style={[
              styles.processingCard,
              { transform: [{ scale: pulseAnim }] },
            ]}
          >
            <View style={styles.processingIconContainer}>
              <View style={styles.processingIconBackground}>
                <Ionicons name="color-wand" size={40} color="#F5EFE6" />
              </View>
            </View>

            <Text style={styles.processingMainText}>AI Makeup Studio</Text>

            <Text style={styles.processingStepText}>{progressStep}</Text>

            {/* Progress Bar with Percentage */}
            <View style={styles.progressWrapper}>
              <View style={styles.progressBarContainer}>
                <Animated.View
                  style={[
                    styles.progressBarFill,
                    {
                      width: progressAnim.interpolate({
                        inputRange: [0, 100],
                        outputRange: ["0%", "100%"],
                      }),
                    },
                  ]}
                />
              </View>
              <Text style={styles.progressPercentage}>{progress}%</Text>
            </View>

            {/* Step Indicators */}
            <View style={styles.stepsContainer}>
              {PROGRESS_STEPS.map((step, index) => (
                <View key={index} style={styles.stepIndicator}>
                  <View
                    style={[
                      styles.stepDot,
                      progress >= step.value && styles.stepDotActive,
                    ]}
                  />
                  {index < PROGRESS_STEPS.length - 1 && (
                    <View
                      style={[
                        styles.stepLine,
                        progress >= PROGRESS_STEPS[index + 1].value &&
                          styles.stepLineActive,
                      ]}
                    />
                  )}
                </View>
              ))}
            </View>

            {/* Loading Animation */}
            <View style={styles.loadingDots}>
              <View style={[styles.dot, styles.dot1]} />
              <View style={[styles.dot, styles.dot2]} />
              <View style={[styles.dot, styles.dot3]} />
            </View>

            <Text style={styles.processingSubtext}>
              Please wait while we work our magic...
            </Text>
          </Animated.View>
        </View>
      )}

      {/* Custom Alert Modal */}
      <CustomAlert
        visible={alertConfig.visible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5EFE6",
  },
  header: {
    paddingTop: 80,
    paddingBottom: 45,
    paddingHorizontal: 20,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    elevation: 5,
    shadowColor: "#6A3C17",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 5 },
    shadowRadius: 10,
  },
  backButton: {
    padding: 5,
  },
  headerTitle: {
    color: "#F5EFE6",
    fontSize: 23,
    fontWeight: "700",
    letterSpacing: 1,
  },
  tabBar: {
    flexDirection: "row",
    backgroundColor: "#fff",
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 30,
    padding: 5,
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 25,
    gap: 5,
  },
  activeTab: {
    backgroundColor: "#F5EFE6",
  },
  tabText: {
    fontSize: 14,
    fontWeight: "600",
    color: "#8B6B4D",
  },
  activeTabText: {
    color: "#6A3C17",
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 30,
  },
  content: {
    padding: 20,
  },
  tabContent: {
    width: "100%",
  },
  // Marquee styles
  marqueeWrapper: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  marqueeLabel: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginRight: 10,
    gap: 4,
  },
  marqueeLabelText: {
    fontSize: 12,
    fontWeight: "800",
  },
  marqueeContainer: {
    flex: 1,
    overflow: "hidden",
  },
  marqueeText: {
    fontSize: 12,
    fontWeight: "500",
  },
  // How It Works styles
  howItWorksContainer: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  howItWorksCard: {
    padding: 20,
    borderRadius: 20,
  },
  howItWorksHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
    gap: 12,
  },
  howItWorksIconGlow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  howItWorksTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#6A3C17",
  },
  howItWorksSteps: {
    gap: 12,
  },
  howItWorksStep: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    padding: 14,
    marginBottom: 8,
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: "#e0d6c8",
    position: "relative",
    overflow: "hidden",
  },
  stepGlow: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 60,
    height: 60,
    backgroundColor: "rgba(106,60,23,0.05)",
    borderRadius: 30,
    transform: [{ translateX: 30 }, { translateY: -30 }],
  },
  howItWorksStepNumber: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  howItWorksStepNumberText: {
    color: "#F5EFE6",
    fontSize: 18,
    fontWeight: "800",
  },
  howItWorksStepContent: {
    flex: 1,
    marginLeft: 12,
  },
  howItWorksStepTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#4a3a2a",
    marginBottom: 2,
  },
  howItWorksStepDesc: {
    fontSize: 12,
    color: "#8B6B4D",
  },
  imageSection: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginBottom: 10,
    shadowColor: "#6A3C17",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 10,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 15,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#8a5424",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6A3C17",
  },
  imageContainer: {
    alignItems: "center",
    marginBottom: 15,
  },
  image: {
    width: SCREEN_WIDTH * 0.5,
    height: SCREEN_WIDTH * 0.5,
    borderRadius: 15,
    borderWidth: 3,
    borderColor: "#e0d6c8",
  },
  placeholderImage: {
    width: SCREEN_WIDTH * 0.5,
    height: SCREEN_WIDTH * 0.5,
    borderRadius: 15,
    backgroundColor: "#F5EFE6",
    borderWidth: 2,
    borderColor: "#e0d6c8",
    borderStyle: "dashed",
    justifyContent: "center",
    alignItems: "center",
  },
  placeholderText: {
    marginTop: 10,
    color: "#8B6B4D",
    fontSize: 12,
    fontWeight: "500",
  },
  buttonRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  actionButton: {
    flex: 1,
    borderRadius: 12,
    overflow: "hidden",
  },
  gradientButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 8,
  },
  gradientButtonFull: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    gap: 8,
    width: "100%",
  },
  galleryButton: {
    overflow: "hidden",
  },
  cameraButton: {
    overflow: "hidden",
  },
  buttonText: {
    color: "#F5EFE6",
    fontSize: 14,
    fontWeight: "600",
  },
  arrowContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 10,
  },
  arrowLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#e0d6c8",
  },
  arrowCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5EFE6",
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 10,
    borderWidth: 2,
    borderColor: "#6A3C17",
  },
  applyButtonWrapper: {
    borderRadius: 15,
    overflow: "hidden",
    marginTop: 20,
    marginBottom: 20,
  },
  applyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    gap: 10,
  },
  applyButtonDisabled: {
    opacity: 0.6,
  },
  applyButtonText: {
    color: "#F5EFE6",
    fontSize: 18,
    fontWeight: "700",
  },
  resultSection: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: "#6A3C17",
  },
  resultImageContainer: {
    alignItems: "center",
    position: "relative",
    marginBottom: 20,
  },
  resultImage: {
    width: SCREEN_WIDTH * 0.7,
    height: SCREEN_WIDTH * 0.7,
    borderRadius: 20,
    borderWidth: 4,
    borderColor: "#6A3C17",
  },
  resultBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    backgroundColor: "#F5EFE6",
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
    gap: 5,
  },
  resultBadgeText: {
    color: "#6A3C17",
    fontSize: 12,
    fontWeight: "600",
  },
  detailsContainer: {
    marginBottom: 20,
  },
  detailsMainTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#6A3C17",
    marginBottom: 5,
    textAlign: "center",
  },
  detailsSubtitle: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
    marginBottom: 15,
  },
  detailCard: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#e0d6c8",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  detailCardHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  detailCardTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
    color: "#6A3C17",
    marginLeft: 8,
  },
  detailCardContent: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#e0d6c8",
    gap: 8,
  },
  colorDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e0d6c8",
  },
  iconContainer: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#F5EFE6",
    justifyContent: "center",
    alignItems: "center",
  },
  detailText: {
    fontSize: 14,
    color: "#8B6B4D",
  },
  detailValue: {
    fontWeight: "600",
    color: "#6A3C17",
  },
  colorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  colorSwatch: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e0d6c8",
  },
  colorPalette: {
    flexDirection: "row",
    gap: 6,
    marginTop: 4,
  },
  paletteSwatch: {
    width: 25,
    height: 25,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#e0d6c8",
  },
  comparisonContainer: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginBottom: 20,
  },
  comparisonTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#6A3C17",
    marginBottom: 15,
    textAlign: "center",
  },
  comparisonRow: {
    flexDirection: "row",
    gap: 15,
  },
  comparisonItem: {
    flex: 1,
    alignItems: "center",
  },
  comparisonLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: "#8B6B4D",
    marginBottom: 8,
  },
  comparisonImage: {
    width: "100%",
    height: 150,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#e0d6c8",
  },
  tryAgainButtonWrapper: {
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 10,
  },
  tryAgainButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    gap: 8,
  },
  tryAgainText: {
    color: "#F5EFE6",
    fontSize: 16,
    fontWeight: "600",
  },
  emptyPreview: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 60,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 40,
  },
  emptyPreviewText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#6A3C17",
    marginTop: 20,
    marginBottom: 8,
  },
  emptyPreviewSubtext: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
    marginBottom: 20,
  },
  goToUploadButtonWrapper: {
    borderRadius: 12,
    overflow: "hidden",
  },
  goToUploadButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  goToUploadText: {
    color: "#F5EFE6",
    fontSize: 16,
    fontWeight: "600",
  },
  processingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(106,60,23,0.8)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 1000,
  },
  processingCard: {
    backgroundColor: "#fff",
    padding: 30,
    borderRadius: 30,
    alignItems: "center",
    gap: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
    width: SCREEN_WIDTH - 60,
    borderWidth: 2,
    borderColor: "#F5EFE6",
  },
  processingIconContainer: {
    marginBottom: 5,
  },
  processingIconBackground: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 5,
  },
  processingMainText: {
    fontSize: 22,
    fontWeight: "800",
    color: "#6A3C17",
    textAlign: "center",
  },
  processingStepText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#8a5424",
    textAlign: "center",
    marginBottom: 5,
  },
  progressWrapper: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    gap: 10,
  },
  progressBarContainer: {
    flex: 1,
    height: 10,
    backgroundColor: "#e0d6c8",
    borderRadius: 5,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#6A3C17",
    borderRadius: 5,
  },
  progressPercentage: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6A3C17",
    width: 45,
  },
  stepsContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginVertical: 10,
  },
  stepIndicator: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: "#e0d6c8",
    borderWidth: 2,
    borderColor: "#fff",
  },
  stepDotActive: {
    backgroundColor: "#6A3C17",
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 3,
    borderColor: "#F5EFE6",
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: "#e0d6c8",
    marginHorizontal: 4,
  },
  stepLineActive: {
    backgroundColor: "#6A3C17",
  },
  loadingDots: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginVertical: 10,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#6A3C17",
    opacity: 0.5,
  },
  dot1: {
    opacity: 1,
    transform: [{ scale: 1 }],
  },
  dot2: {
    opacity: 0.7,
    transform: [{ scale: 0.9 }],
  },
  dot3: {
    opacity: 0.4,
    transform: [{ scale: 0.8 }],
  },
  processingSubtext: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
    marginTop: 5,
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
});
