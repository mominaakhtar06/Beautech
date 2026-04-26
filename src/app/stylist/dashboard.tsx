import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../../fireBaseConfig";

const { width, height: SCREEN_HEIGHT } = Dimensions.get("window");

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

// Review Modal Component
const ReviewsModal = ({ visible, onClose, reviews, loading }: any) => {
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 65,
        friction: 11,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  return (
    <Modal transparent visible={visible} animationType="none">
      <Pressable style={styles.reviewOverlay} onPress={onClose}>
        <Animated.View
          style={[
            styles.reviewModalContainer,
            { transform: [{ translateY: slideAnim }] },
          ]}
        >
          <LinearGradient
            colors={["#F5EFE6", "#fff"]}
            style={styles.reviewModalContent}
          >
            <View style={styles.reviewModalHeader}>
              <Text style={styles.reviewModalTitle}>⭐ Customer Reviews</Text>
              <TouchableOpacity onPress={onClose} style={styles.reviewCloseBtn}>
                <Ionicons name="close" size={24} color="#6A3C17" />
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={styles.reviewLoadingContainer}>
                <ActivityIndicator size="large" color="#6A3C17" />
                <Text style={styles.reviewLoadingText}>Loading reviews...</Text>
              </View>
            ) : reviews.length === 0 ? (
              <View style={styles.noReviewsContainer}>
                <Ionicons name="star-outline" size={50} color="#e0d6c8" />
                <Text style={styles.noReviewsText}>No reviews yet</Text>
                <Text style={styles.noReviewsSubtext}>
                  Be the first to get reviewed by your customers!
                </Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {reviews.map((review: any, index: number) => (
                  <View key={index} style={styles.reviewCard}>
                    <View style={styles.reviewCardHeader}>
                      <View style={styles.reviewerAvatar}>
                        {review.profileImage ? (
                          <Image
                            source={{ uri: review.profileImage }}
                            style={styles.reviewerImage}
                          />
                        ) : (
                          <LinearGradient
                            colors={["#6A3C17", "#8B5A2B"]}
                            style={styles.reviewerAvatarPlaceholder}
                          >
                            <Text style={styles.reviewerInitial}>
                              {review.customerName?.charAt(0).toUpperCase() ||
                                "?"}
                            </Text>
                          </LinearGradient>
                        )}
                      </View>
                      <View style={styles.reviewCardInfo}>
                        <Text style={styles.reviewerName}>
                          {review.customerName}
                        </Text>
                        <View style={styles.reviewStars}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Ionicons
                              key={star}
                              name={
                                star <= review.rating ? "star" : "star-outline"
                              }
                              size={16}
                              color={
                                star <= review.rating ? "#F4B942" : "#e0d6c8"
                              }
                            />
                          ))}
                          <Text style={styles.reviewRatingText}>
                            {review.rating}.0
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.reviewDate}>
                        {review.createdAt?.toDate?.()?.toLocaleDateString() ||
                          "Recent"}
                      </Text>
                    </View>
                    {review.review && (
                      <Text style={styles.reviewText}>"{review.review}"</Text>
                    )}
                  </View>
                ))}
              </ScrollView>
            )}
          </LinearGradient>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

export default function StylistDashboard() {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const slideAnim = useRef(new Animated.Value(-300)).current;
  const [refreshing, setRefreshing] = useState(false);
  const [showReviews, setShowReviews] = useState(false);
  const [reviewsList, setReviewsList] = useState<any[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [cancelSlotId, setCancelSlotId] = useState<string | null>(null);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  const [stylistName, setStylistName] = useState("");
  const [stylistSpecialty, setStylistSpecialty] = useState("");
  const [stylistProfileImage, setStylistProfileImage] = useState<string | null>(
    null,
  );
  const [summary, setSummary] = useState({
    total: 0,
    today: 0,
    completed: 0,
    cancelled: 0,
  });
  const [todayBookings, setTodayBookings] = useState<any[]>([]);
  const [ratingData, setRatingData] = useState({
    average: "0.0",
    total: 0,
  });

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  // Animation values
  const bgCircleLargeX = useRef(new Animated.Value(0)).current;
  const bgCircleLargeY = useRef(new Animated.Value(0)).current;
  const bgCircleSmallX = useRef(new Animated.Value(0)).current;
  const bgCircleSmallY = useRef(new Animated.Value(0)).current;
  const bgCircleLastX = useRef(new Animated.Value(0)).current;
  const bgCircleLastY = useRef(new Animated.Value(0)).current;

  // Card animation values
  const cardAnimations = useRef<{ [key: string]: Animated.Value }>({}).current;

  // Welcome text animation
  const welcomeFadeAnim = useRef(new Animated.Value(0)).current;
  const welcomeSlideAnim = useRef(new Animated.Value(20)).current;

  // ---------------- FORMAT SPECIALTY ----------------
  const formatSpecialty = (specialty: string): string => {
    if (!specialty) return "Not specified";

    let formatted = specialty.replace(/[_-]/g, " ");
    formatted = formatted.replace(/([A-Z])/g, " $1");
    formatted = formatted
      .split(" ")
      .map((word: string) => {
        if (word.length > 0) {
          return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
        }
        return word;
      })
      .join(" ");

    return formatted.trim() || "Not specified";
  };

  // ---------------- FETCH ALL REVIEWS ----------------
  const fetchAllReviews = async (stylistId: string) => {
    setReviewsLoading(true);
    try {
      const q = query(
        collection(db, "ratings"),
        where("stylistId", "==", stylistId),
      );

      const querySnapshot = await getDocs(q);
      const reviews: any[] = [];

      for (const docSnapshot of querySnapshot.docs) {
        const data = docSnapshot.data();

        // Fetch customer details
        let customerName = "Unknown Customer";
        let profileImage = null;

        if (data.userId) {
          const userRef = doc(db, "users", data.userId);
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const userData = userSnap.data();
            customerName = userData.name || "Unknown Customer";
            profileImage = userData.profileImage || null;
          }
        }

        reviews.push({
          id: docSnapshot.id,
          customerName,
          profileImage,
          rating: data.rating,
          review: data.review || "",
          createdAt: data.createdAt,
        });
      }

      // Sort by newest first
      reviews.sort((a, b) => {
        const dateA = a.createdAt?.toDate?.() || new Date(0);
        const dateB = b.createdAt?.toDate?.() || new Date(0);
        return dateB - dateA;
      });

      setReviewsList(reviews);
    } catch (err) {
      console.log("Error fetching reviews:", err);
      showAlert("error", "Error", "Failed to load reviews");
    } finally {
      setReviewsLoading(false);
    }
  };

  // ---------------- FETCH RATINGS ----------------
  const fetchRatings = async (stylistId: string) => {
    try {
      const q = query(
        collection(db, "ratings"),
        where("stylistId", "==", stylistId),
      );

      const querySnapshot = await getDocs(q);

      let total = 0;

      querySnapshot.forEach((docSnapshot) => {
        total += docSnapshot.data().rating;
      });

      const avg =
        querySnapshot.size > 0
          ? (total / querySnapshot.size).toFixed(1)
          : "0.0";

      setRatingData({
        average: avg,
        total: querySnapshot.size,
      });
    } catch (err) {
      console.log("Rating fetch error:", err);
    }
  };

  // ---------------- ANIMATIONS ----------------
  useEffect(() => {
    // Welcome text animation
    Animated.parallel([
      Animated.timing(welcomeFadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(welcomeSlideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();

    // Background circle animations
    animateOscillation(bgCircleLargeX, bgCircleLargeY, 50, -50, 7000, 0);
    animateOscillation(bgCircleSmallX, bgCircleSmallY, -60, 60, 9000, 1000);
    animateOscillation(bgCircleLastX, bgCircleLastY, 40, 40, 8000, 500);
  }, []);

  function animateOscillation(
    animatedX: Animated.Value,
    animatedY: Animated.Value,
    offsetX = 20,
    offsetY = 20,
    duration = 4000,
    delay = 0,
  ) {
    Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(animatedX, {
            toValue: offsetX,
            duration: duration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
            delay,
          }),
          Animated.timing(animatedY, {
            toValue: offsetY,
            duration: duration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
            delay,
          }),
        ]),
        Animated.parallel([
          Animated.timing(animatedX, {
            toValue: 0,
            duration: duration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(animatedY, {
            toValue: 0,
            duration: duration / 2,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      ]),
    ).start();
  }

  // Animate card on mount
  const animateCard = (cardId: string) => {
    if (!cardAnimations[cardId]) {
      cardAnimations[cardId] = new Animated.Value(0);
    }
    Animated.spring(cardAnimations[cardId], {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
  };

  // ---------------- FETCH DATA WITH REAL-TIME UPDATES ----------------
  const fetchStylistData = useCallback(async () => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      // Fetch ratings for this stylist
      await fetchRatings(user.uid);

      // Stylist Name, Specialty and Profile Image
      const stylistDoc = await getDoc(doc(db, "users", user.uid));
      if (stylistDoc.exists()) {
        const data = stylistDoc.data();
        setStylistName(data.name || "Stylist");
        setStylistSpecialty(formatSpecialty(data.specialty || ""));
        setStylistProfileImage(data.profileImage || null);
      }

      const slotsRef = collection(db, "stylists", user.uid, "slots");

      const unsubscribe = onSnapshot(slotsRef, async (snapshot) => {
        const slots: any[] = [];
        snapshot.forEach((doc) => {
          slots.push({ id: doc.id, ...doc.data() });
        });

        const today = new Date();
        const todayStr = today.toISOString().split("T")[0];

        let total = slots.length;
        let todayCount = 0;
        let completed = 0;
        let cancelled = 0;
        const todayList: any[] = [];

        for (let slot of slots) {
          const slotDate = slot.date ? slot.date.split("T")[0] : "";

          if (slot.status === "completed") completed++;
          if (slot.status === "cancelled") cancelled++;

          if (slotDate === todayStr && slot.isBooked) {
            todayCount++;

            let customerName = "Unknown";
            let customerPhone = "";
            let profileImage = null;

            if (slot.customerId) {
              const userRef = doc(db, "users", slot.customerId);
              const userSnap = await getDoc(userRef);
              if (userSnap.exists()) {
                const userData = userSnap.data();
                customerName = userData.name || "Unknown";
                customerPhone = userData.phone || "";
                profileImage = userData.profileImage || null;
              }
            }

            todayList.push({
              ...slot,
              customer: {
                name: customerName,
                phone: customerPhone,
                profileImage,
              },
            });

            animateCard(slot.id);
          }
        }

        todayList.sort((a, b) => a.startTime.localeCompare(b.startTime));

        setSummary({ total, today: todayCount, completed, cancelled });
        setTodayBookings(todayList);
      });

      return unsubscribe;
    } catch (err) {
      console.log("Error fetching stylist data:", err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let unsubscribe: (() => void) | undefined;

      const setupListener = async () => {
        const result = await fetchStylistData();
        if (typeof result === "function") {
          unsubscribe = result;
        }
      };

      setupListener();

      return () => {
        if (unsubscribe) unsubscribe();
      };
    }, [fetchStylistData]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchStylistData();
    setRefreshing(false);
  }, [fetchStylistData]);

  const toggleDrawer = () => {
    if (drawerOpen) {
      Animated.timing(slideAnim, {
        toValue: -300,
        duration: 300,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }).start(() => setDrawerOpen(false));
    } else {
      setDrawerOpen(true);
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: false,
        easing: Easing.out(Easing.ease),
      }).start();
    }
  };

  const openReviews = async () => {
    const user = auth.currentUser;
    if (user) {
      await fetchAllReviews(user.uid);
      setShowReviews(true);
    }
  };

  const markDone = async (slotId: string) => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const slotRef = doc(db, "stylists", user.uid, "slots", slotId);
      await updateDoc(slotRef, { status: "completed" });
      showAlert("success", "Success", "Booking marked as completed!");
    } catch (err) {
      console.log("Error marking slot done:", err);
      showAlert("error", "Error", "Failed to mark booking as completed");
    }
  };

  const cancelBooking = async (slotId: string) => {
    try {
      const user = auth.currentUser;
      if (!user) return;

      const slotRef = doc(db, "stylists", user.uid, "slots", slotId);
      await updateDoc(slotRef, {
        status: "cancelled",
        isBooked: false,
        customerId: null,
      });
      showAlert("success", "Success", "Booking cancelled successfully!");
      setCancelSlotId(null);
    } catch (err) {
      console.log("Error cancelling booking:", err);
      showAlert("error", "Error", "Failed to cancel booking");
    }
  };

  const confirmCancel = (slotId: string) => {
    setCancelSlotId(slotId);
    showAlert(
      "warning",
      "Cancel Booking",
      "Are you sure you want to cancel this booking?",
    );
  };

  // Handle alert close for cancel confirmation
  const handleAlertClose = () => {
    if (
      alertConfig.type === "warning" &&
      alertConfig.title === "Cancel Booking" &&
      cancelSlotId
    ) {
      cancelBooking(cancelSlotId);
    }
    setAlertConfig({ ...alertConfig, visible: false });
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#6A3C17" barStyle="light-content" />

      {/* Background Circles */}
      <Animated.View
        style={[
          styles.bgCircle1,
          {
            transform: [
              { translateX: bgCircleLargeX },
              { translateY: bgCircleLargeY },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bgCircle2,
          {
            transform: [
              { translateX: bgCircleSmallX },
              { translateY: bgCircleSmallY },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bgCircle3,
          {
            transform: [
              { translateX: bgCircleLastX },
              { translateY: bgCircleLastY },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bgCircle4,
          {
            transform: [
              { translateX: bgCircleSmallX },
              { translateY: bgCircleSmallY },
            ],
          },
        ]}
      />

      {/* Drawer Hamburger - Now in normal flow */}
      {!drawerOpen && (
        <Animated.View
          style={[
            styles.headerContainer,
            {
              opacity: welcomeFadeAnim,
              transform: [{ translateY: welcomeSlideAnim }],
            },
          ]}
        >
          <TouchableOpacity
            onPress={toggleDrawer}
            style={styles.hamburgerBtn}
            activeOpacity={0.7}
          >
            <LinearGradient
              colors={["#fff", "#f5f5f5"]}
              style={styles.hamburgerGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <Ionicons name="menu-outline" size={32} color="#6A3C17" />
            </LinearGradient>
          </TouchableOpacity>

          <View style={styles.welcomeContainer}>
            <Text style={styles.welcomeGreeting}>Welcome back,</Text>
            <Text style={styles.welcomeName}>{stylistName}</Text>
            <View style={styles.specialtyBadge}>
              <Ionicons name="cut-outline" size={16} color="#fff" />
              <Text style={styles.specialtyBadgeText}>{stylistSpecialty}</Text>
            </View>
            <Text style={styles.dateText}>
              {new Date().toLocaleDateString("en-US", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </Text>
          </View>
        </Animated.View>
      )}

      {drawerOpen && (
        <Pressable style={styles.overlay} onPress={toggleDrawer}>
          <Animated.View style={[styles.overlayFade]} />
        </Pressable>
      )}

      <Animated.View style={[styles.drawer, { left: slideAnim }]}>
        <LinearGradient
          colors={["#F5EFE6", "#E8D5C0", "#F5EFE6"]}
          style={styles.drawerGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.drawerCurve1} />
          <View style={styles.drawerCurve2} />
          <View style={styles.drawerBottomShape} />

          <View style={styles.drawerProfile}>
            <View style={styles.drawerAvatarContainer}>
              {stylistProfileImage ? (
                <Image
                  source={{ uri: stylistProfileImage }}
                  style={styles.drawerAvatarImage}
                  defaultSource={require("../../assets/images/user.png")}
                />
              ) : (
                <LinearGradient
                  colors={["#6A3C17", "#8B5A2B"]}
                  style={styles.drawerAvatar}
                >
                  <Text style={styles.drawerAvatarText}>
                    {stylistName.charAt(0).toUpperCase()}
                  </Text>
                </LinearGradient>
              )}
            </View>
            <Text style={styles.drawerName}>{stylistName}</Text>
            <Text style={styles.drawerSpecialty}>{stylistSpecialty}</Text>
          </View>

          <View style={styles.drawerMenu}>
            <TouchableOpacity
              style={styles.drawerMenuItem}
              onPress={() => {
                router.push("/stylist/AddSlot");
                toggleDrawer();
              }}
            >
              <LinearGradient
                colors={["#6A3C17", "#8B5A2B"]}
                style={styles.drawerIconGradient}
              >
                <Ionicons name="time-outline" size={24} color="#fff" />
              </LinearGradient>
              <Text style={styles.drawerMenuText}>Manage Slots</Text>
              <Ionicons
                name="chevron-forward-outline"
                size={20}
                color="#6A3C17"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerMenuItem}
              onPress={() => {
                router.push("/stylist/appointments");
                toggleDrawer();
              }}
            >
              <LinearGradient
                colors={["#6A3C17", "#8B5A2B"]}
                style={styles.drawerIconGradient}
              >
                <Ionicons name="calendar-outline" size={24} color="#fff" />
              </LinearGradient>
              <Text style={styles.drawerMenuText}>Appointments</Text>
              <Ionicons
                name="chevron-forward-outline"
                size={20}
                color="#6A3C17"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerMenuItem}
              onPress={() => {
                router.push("/stylist/profile");
                toggleDrawer();
              }}
            >
              <LinearGradient
                colors={["#6A3C17", "#8B5A2B"]}
                style={styles.drawerIconGradient}
              >
                <Ionicons name="person-circle-outline" size={24} color="#fff" />
              </LinearGradient>
              <Text style={styles.drawerMenuText}>Profile</Text>
              <Ionicons
                name="chevron-forward-outline"
                size={20}
                color="#6A3C17"
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.drawerMenuItem}
              onPress={openReviews}
            >
              <LinearGradient
                colors={["#6A3C17", "#8B5A2B"]}
                style={styles.drawerIconGradient}
              >
                <Ionicons name="star-outline" size={24} color="#fff" />
              </LinearGradient>
              <Text style={styles.drawerMenuText}>My Reviews</Text>
              <Ionicons
                name="chevron-forward-outline"
                size={20}
                color="#6A3C17"
              />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.drawerLogout}
            onPress={() => router.push("/login")}
          >
            <LinearGradient
              colors={["#c0392b", "#e74c3c"]}
              style={styles.logoutGradient}
            >
              <Ionicons name="log-out-outline" size={24} color="#fff" />
              <Text style={styles.logoutText}>Logout</Text>
            </LinearGradient>
          </TouchableOpacity>
        </LinearGradient>
      </Animated.View>

      {/* MAIN CONTENT */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#6A3C17"]}
            tintColor="#6A3C17"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {/* Rating Card - Now Clickable */}
        <TouchableOpacity onPress={openReviews} activeOpacity={0.8}>
          <LinearGradient
            colors={["#FFD8B0", "#F5EFE6"]}
            style={styles.ratingCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.ratingCardLeft}>
              <Text style={styles.ratingTitle}>Your Rating</Text>
              <View style={styles.ratingValueContainer}>
                <Text style={styles.ratingValue}>⭐ {ratingData.average}</Text>
                <Text style={styles.ratingCount}>
                  ({ratingData.total}{" "}
                  {ratingData.total === 1 ? "review" : "reviews"})
                </Text>
              </View>
            </View>
            <View style={styles.ratingCardRight}>
              <LinearGradient
                colors={["#6A3C17", "#8B5A2B"]}
                style={styles.ratingIconContainer}
              >
                <Ionicons name="star" size={28} color="#FFD700" />
              </LinearGradient>
            </View>
          </LinearGradient>
        </TouchableOpacity>

        {/* Summary Grid */}
        <View style={styles.summaryGrid}>
          <LinearGradient
            colors={["#8F6B4F", "#A88B6E"]}
            style={styles.summaryCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.summaryIconContainer}>
              <Ionicons name="calendar-outline" size={24} color="#fff" />
            </View>
            <Text style={styles.summaryValue}>{summary.total}</Text>
            <Text style={styles.summaryLabel}>Total Bookings</Text>
          </LinearGradient>

          <LinearGradient
            colors={["#C19A6B", "#D4AF7A"]}
            style={styles.summaryCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.summaryIconContainer}>
              <Ionicons name="today-outline" size={24} color="#fff" />
            </View>
            <Text style={styles.summaryValue}>{summary.today}</Text>
            <Text style={styles.summaryLabel}>Today's Bookings</Text>
          </LinearGradient>

          <LinearGradient
            colors={["#27ae60", "#2ecc71"]}
            style={styles.summaryCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.summaryIconContainer}>
              <Ionicons
                name="checkmark-circle-outline"
                size={24}
                color="#fff"
              />
            </View>
            <Text style={styles.summaryValue}>{summary.completed}</Text>
            <Text style={styles.summaryLabel}>Completed</Text>
          </LinearGradient>

          <LinearGradient
            colors={["#c0392b", "#e74c3c"]}
            style={styles.summaryCard}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
          >
            <View style={styles.summaryIconContainer}>
              <Ionicons name="close-circle-outline" size={24} color="#fff" />
            </View>
            <Text style={styles.summaryValue}>{summary.cancelled}</Text>
            <Text style={styles.summaryLabel}>Cancelled</Text>
          </LinearGradient>
        </View>

        {/* Today's Bookings Section */}
        <View style={styles.sectionHeader}>
          <LinearGradient
            colors={["#6A3C17", "#8B5A2B"]}
            style={styles.sectionTitleGradient}
          >
            <Ionicons name="today-outline" size={24} color="#fff" />
            <Text style={styles.sectionTitle}>Today's Bookings</Text>
          </LinearGradient>
        </View>

        {todayBookings.length === 0 ? (
          <LinearGradient
            colors={["#fff", "#f8f8f8"]}
            style={styles.emptyState}
          >
            <Ionicons name="calendar-outline" size={50} color="#6A3C17" />
            <Text style={styles.emptyStateText}>No bookings for today</Text>
            <Text style={styles.emptyStateSubText}>
              Relax and enjoy your day!
            </Text>
          </LinearGradient>
        ) : (
          todayBookings.map((booking) => (
            <Animated.View
              key={booking.id}
              style={[
                styles.bookingCard,
                {
                  opacity: cardAnimations[booking.id] || 1,
                  transform: [
                    {
                      scale: (cardAnimations[booking.id] || 1).interpolate({
                        inputRange: [0, 1],
                        outputRange: [0.9, 1],
                      }),
                    },
                  ],
                },
              ]}
            >
              <LinearGradient
                colors={["#fff", "#fafafa"]}
                style={styles.bookingCardGradient}
              >
                {/* Customer Info Section with Profile Image */}
                <View style={styles.customerInfoSection}>
                  <View style={styles.customerHeader}>
                    <View style={styles.profileImageContainer}>
                      {booking.customer?.profileImage ? (
                        <Image
                          source={{ uri: booking.customer.profileImage }}
                          style={styles.profileImage}
                          defaultSource={require("../../assets/images/user.png")}
                        />
                      ) : (
                        <LinearGradient
                          colors={["#6A3C17", "#8B5A2B"]}
                          style={styles.profileImagePlaceholder}
                        >
                          <Text style={styles.profileImageText}>
                            {booking.customer?.name?.charAt(0).toUpperCase() ||
                              "?"}
                          </Text>
                        </LinearGradient>
                      )}
                    </View>

                    <View style={styles.customerDetails}>
                      <Text style={styles.customerNameLabel}>
                        CUSTOMER NAME
                      </Text>
                      <Text style={styles.customerName}>
                        {booking.customer?.name || "Unknown"}
                      </Text>
                    </View>
                  </View>

                  {/* Service Section */}
                  <View style={styles.serviceSection}>
                    <LinearGradient
                      colors={["#F5EFE6", "#E8D5C0"]}
                      style={styles.serviceBadge}
                    >
                      <Ionicons name="cut-outline" size={16} color="#6A3C17" />
                      <Text style={styles.serviceLabel}>SERVICE</Text>
                    </LinearGradient>
                    <Text style={styles.serviceName}>{stylistSpecialty}</Text>
                  </View>

                  {/* Time Section */}
                  <View style={styles.timeSection}>
                    <Ionicons name="time-outline" size={16} color="#6A3C17" />
                    <Text style={styles.timeText}>
                      {booking.startTime} - {booking.endTime}
                    </Text>
                  </View>

                  {booking.status === "cancelled" && (
                    <View style={styles.cancelledSection}>
                      <Ionicons name="alert-circle" size={20} color="#c0392b" />
                      <Text style={styles.cancelledSectionText}>Cancelled</Text>
                    </View>
                  )}
                </View>

                {/* Actions Section */}
                <View style={styles.actionsSection}>
                  {booking.status !== "cancelled" &&
                  booking.status !== "completed" ? (
                    <>
                      <View style={styles.actionRow}>
                        <TouchableOpacity
                          onPress={() => markDone(booking.id)}
                          style={styles.actionButton}
                          activeOpacity={0.8}
                        >
                          <LinearGradient
                            colors={["#27ae60", "#2ecc71"]}
                            style={styles.actionGradient}
                          >
                            <Ionicons
                              name="checkmark-outline"
                              size={20}
                              color="#fff"
                            />
                            <Text style={styles.actionText}>Done</Text>
                          </LinearGradient>
                        </TouchableOpacity>

                        <TouchableOpacity
                          onPress={() => confirmCancel(booking.id)}
                          style={styles.actionButton}
                          activeOpacity={0.8}
                        >
                          <LinearGradient
                            colors={["#c0392b", "#e74c3c"]}
                            style={styles.actionGradient}
                          >
                            <Ionicons
                              name="close-outline"
                              size={20}
                              color="#fff"
                            />
                            <Text style={styles.actionText}>Cancel</Text>
                          </LinearGradient>
                        </TouchableOpacity>
                      </View>

                      {booking.customer?.phone && (
                        <TouchableOpacity
                          onPress={() =>
                            Linking.openURL(`tel:${booking.customer.phone}`)
                          }
                          style={[styles.actionButton, styles.callButton]}
                          activeOpacity={0.8}
                        >
                          <LinearGradient
                            colors={["#6A3C17", "#8B5A2B"]}
                            style={[styles.actionGradient, styles.callGradient]}
                          >
                            <Ionicons
                              name="call-outline"
                              size={20}
                              color="#fff"
                            />
                            <Text style={styles.actionText}>Call Client</Text>
                          </LinearGradient>
                        </TouchableOpacity>
                      )}
                    </>
                  ) : booking.status === "completed" ? (
                    <LinearGradient
                      colors={["#27ae60", "#2ecc71"]}
                      style={styles.completedSection}
                    >
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={20}
                        color="#fff"
                      />
                      <Text style={styles.completedSectionText}>Completed</Text>
                    </LinearGradient>
                  ) : null}
                </View>
              </LinearGradient>
            </Animated.View>
          ))
        )}
      </ScrollView>

      {/* Reviews Modal */}
      <ReviewsModal
        visible={showReviews}
        onClose={() => setShowReviews(false)}
        reviews={reviewsList}
        loading={reviewsLoading}
      />

      {/* Custom Alert Modal */}
      <CustomAlert
        visible={alertConfig.visible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={handleAlertClose}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5EFE6",
    position: "relative",
  },

  // Background Circles
  bgCircle1: {
    position: "absolute",
    top: -50,
    left: -80,
    width: 250,
    height: 250,
    backgroundColor: "#B38A66",
    borderRadius: 125,
    opacity: 0.15,
  },
  bgCircle2: {
    position: "absolute",
    top: 200,
    right: -60,
    width: 180,
    height: 180,
    backgroundColor: "#D3B683",
    borderRadius: 90,
    opacity: 0.12,
  },
  bgCircle3: {
    position: "absolute",
    bottom: -30,
    left: 20,
    width: 200,
    height: 200,
    backgroundColor: "#956C4F",
    borderRadius: 100,
    opacity: 0.1,
  },
  bgCircle4: {
    position: "absolute",
    top: "30%",
    left: "20%",
    width: 150,
    height: 150,
    backgroundColor: "#E3C68A",
    borderRadius: 75,
    opacity: 0.1,
  },

  // Header
  headerContainer: {
    marginTop: 50,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    zIndex: 15,
  },
  hamburgerBtn: {
    marginRight: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  hamburgerGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#fff",
  },
  welcomeContainer: {
    flex: 1,
  },
  welcomeGreeting: {
    fontSize: 14,
    color: "#8F6B4F",
    fontWeight: "500",
    letterSpacing: 0.5,
  },
  welcomeName: {
    fontSize: 28,
    fontWeight: "900",
    color: "#6A3C17",
    marginBottom: 5,
  },
  specialtyBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#8F6B4F",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    alignSelf: "flex-start",
    marginBottom: 5,
  },
  specialtyBadgeText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
    marginLeft: 5,
  },
  dateText: {
    fontSize: 13,
    color: "#8F6B4F",
    fontWeight: "500",
  },

  // Overlay
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 11,
  },
  overlayFade: {
    flex: 1,
    backgroundColor: "#000",
    opacity: 0.5,
  },

  // Drawer
  drawer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 300,
    zIndex: 12,
  },
  drawerGradient: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
    borderTopRightRadius: 30,
    borderBottomRightRadius: 30,
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 20,
  },
  drawerCurve1: {
    position: "absolute",
    top: -40,
    left: -40,
    width: 150,
    height: 150,
    backgroundColor: "#C1A46E",
    borderRadius: 75,
    opacity: 0.2,
    transform: [{ rotate: "45deg" }],
  },
  drawerCurve2: {
    position: "absolute",
    bottom: -30,
    right: -30,
    width: 120,
    height: 120,
    backgroundColor: "#D3B683",
    borderRadius: 60,
    opacity: 0.15,
  },
  drawerBottomShape: {
    position: "absolute",
    bottom: 20,
    left: -20,
    width: 100,
    height: 100,
    backgroundColor: "#D3B683",
    borderRadius: 50,
    opacity: 0.1,
  },
  drawerProfile: {
    alignItems: "center",
    marginBottom: 30,
  },
  drawerAvatarContainer: {
    marginBottom: 10,
  },
  drawerAvatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 3,
    borderColor: "#fff",
  },
  drawerAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#fff",
  },
  drawerAvatarText: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
  },
  drawerName: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#6A3C17",
    marginBottom: 5,
  },
  drawerSpecialty: {
    fontSize: 14,
    color: "#8F6B4F",
    fontWeight: "500",
  },
  drawerMenu: {
    marginBottom: 30,
  },
  drawerMenuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E8D5C0",
  },
  drawerIconGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  drawerMenuText: {
    flex: 1,
    fontSize: 16,
    color: "#6A3C17",
    fontWeight: "600",
  },
  drawerLogout: {
    marginTop: "auto",
    marginBottom: 30,
  },
  logoutGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 15,
    borderRadius: 25,
  },
  logoutText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "bold",
    marginLeft: 10,
  },

  // ScrollView
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 30,
  },

  // Rating Card
  ratingCard: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 18,
    borderRadius: 20,
    marginBottom: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },
  ratingCardLeft: {
    flex: 1,
  },
  ratingTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#8B5A2B",
    marginBottom: 5,
    letterSpacing: 0.5,
  },
  ratingValueContainer: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  ratingValue: {
    fontSize: 28,
    fontWeight: "900",
    color: "#6A3C17",
  },
  ratingCount: {
    fontSize: 12,
    color: "#8F6B4F",
    fontWeight: "500",
  },
  ratingCardRight: {
    marginLeft: 10,
  },
  ratingIconContainer: {
    width: 55,
    height: 55,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },

  // Summary Grid
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  summaryCard: {
    width: "48%",
    padding: 15,
    borderRadius: 20,
    marginBottom: 15,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  summaryIconContainer: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: "900",
    color: "#fff",
    marginBottom: 5,
  },
  summaryLabel: {
    fontSize: 12,
    color: "#fff",
    fontWeight: "600",
    textAlign: "center",
  },

  // Section Header
  sectionHeader: {
    marginBottom: 15,
  },
  sectionTitleGradient: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 25,
    alignSelf: "flex-start",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#fff",
    marginLeft: 8,
  },

  // Empty State
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6A3C17",
    marginTop: 10,
  },
  emptyStateSubText: {
    fontSize: 14,
    color: "#8F6B4F",
    marginTop: 5,
  },

  // Booking Card
  bookingCard: {
    borderRadius: 20,
    marginBottom: 15,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
  bookingCardGradient: {
    borderRadius: 20,
    padding: 15,
    borderWidth: 1,
    borderColor: "#fff",
  },

  // Customer Info Section with Profile Image
  customerInfoSection: {
    marginBottom: 15,
  },
  customerHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  profileImageContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: "#6A3C17",
  },
  profileImage: {
    width: "100%",
    height: "100%",
    borderRadius: 23,
  },
  profileImagePlaceholder: {
    width: "100%",
    height: "100%",
    borderRadius: 23,
    justifyContent: "center",
    alignItems: "center",
  },
  profileImageText: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  customerDetails: {
    flex: 1,
  },
  customerNameLabel: {
    fontSize: 11,
    color: "#8F6B4F",
    fontWeight: "700",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  customerName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#6A3C17",
  },

  // Service Section
  serviceSection: {
    marginBottom: 8,
  },
  serviceBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: "flex-start",
    marginBottom: 5,
  },
  serviceLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#6A3C17",
    marginLeft: 4,
    letterSpacing: 0.5,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6A3C17",
  },

  // Time Section
  timeSection: {
    flexDirection: "row",
    alignItems: "center",
  },
  timeText: {
    fontSize: 14,
    color: "#8F6B4F",
    fontWeight: "600",
    marginLeft: 5,
  },

  // Actions Section
  actionsSection: {
    borderTopWidth: 1,
    borderTopColor: "#E8D5C0",
    paddingTop: 12,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  actionGradient: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
  },
  callGradient: {
    paddingVertical: 12,
  },
  actionText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    marginLeft: 5,
  },
  callButton: {
    marginTop: 0,
  },

  // Cancelled Section
  cancelledSection: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#E8D5C0",
  },
  cancelledSectionText: {
    fontSize: 14,
    color: "#c0392b",
    fontWeight: "700",
    marginLeft: 5,
  },

  // Completed Section
  completedSection: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
    borderRadius: 12,
  },
  completedSectionText: {
    fontSize: 14,
    color: "#fff",
    fontWeight: "700",
    marginLeft: 5,
  },

  // Review Modal Styles
  reviewOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.6)",
    justifyContent: "flex-end",
  },
  reviewModalContainer: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    maxHeight: SCREEN_HEIGHT * 0.8,
  },
  reviewModalContent: {
    padding: 20,
  },
  reviewModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E8D5C0",
  },
  reviewModalTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#6A3C17",
  },
  reviewCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5EFE6",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewLoadingContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },
  reviewLoadingText: {
    marginTop: 10,
    color: "#8B6B4D",
    fontSize: 14,
  },
  noReviewsContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 50,
  },
  noReviewsText: {
    fontSize: 18,
    fontWeight: "600",
    color: "#6A3C17",
    marginTop: 15,
  },
  noReviewsSubtext: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
    marginTop: 8,
  },
  reviewCard: {
    backgroundColor: "#F5EFE6",
    borderRadius: 16,
    padding: 15,
    marginBottom: 12,
  },
  reviewCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 10,
  },
  reviewerAvatar: {
    width: 45,
    height: 45,
    borderRadius: 23,
    marginRight: 12,
    overflow: "hidden",
  },
  reviewerImage: {
    width: "100%",
    height: "100%",
  },
  reviewerAvatarPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  reviewerInitial: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#fff",
  },
  reviewCardInfo: {
    flex: 1,
  },
  reviewerName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6A3C17",
    marginBottom: 4,
  },
  reviewStars: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  reviewRatingText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#8B6B4D",
    marginLeft: 5,
  },
  reviewDate: {
    fontSize: 11,
    color: "#8B6B4D",
  },
  reviewText: {
    fontSize: 14,
    color: "#4a3a2a",
    lineHeight: 20,
    fontStyle: "italic",
    paddingLeft: 8,
    borderLeftWidth: 2,
    borderLeftColor: "#6A3C17",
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
