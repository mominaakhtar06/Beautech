import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  FlatList,
  Modal,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../fireBaseConfig";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface BookedSlot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  customerId?: string;
  customerName?: string;
  customerEmail?: string;
  status?: string;
}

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

// Separate component for each appointment item
const AppointmentItem = ({
  item,
  index,
}: {
  item: BookedSlot;
  index: number;
}) => {
  const slideAnim = useRef(new Animated.Value(50)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 400,
        delay: index * 100,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Animated.View
      style={{
        opacity: opacityAnim,
        transform: [{ translateY: slideAnim }],
      }}
    >
      <TouchableOpacity activeOpacity={0.9}>
        <LinearGradient
          colors={["#ffffff", "#F5EFE6"]}
          style={styles.card}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Header Row - Date and Status */}
          <View style={styles.headerRow}>
            {/* Date Badge - with gradient */}
            <View style={styles.dateBadge}>
              <LinearGradient
                colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.dateBadgeGradient}
              >
                <Text style={styles.dateBadgeText}>
                  {new Date(item.date).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </Text>
              </LinearGradient>
            </View>

            {/* Status Badge */}
            <View style={styles.statusContainer}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>{item.status}</Text>
            </View>
          </View>

          {/* Time Section */}
          <View style={styles.timeSection}>
            <View style={styles.timeIconContainer}>
              <Ionicons name="time-outline" size={20} color="#6A3C17" />
            </View>
            <Text style={styles.timeText}>
              {item.startTime} - {item.endTime}
            </Text>
          </View>

          {/* Customer Info */}
          <View style={styles.infoSection}>
            <View style={styles.infoRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="person-outline" size={16} color="#F5EFE6" />
              </View>
              <View>
                <Text style={styles.infoLabel}>Customer</Text>
                <Text style={styles.infoValue}>{item.customerName}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="mail-outline" size={16} color="#F5EFE6" />
              </View>
              <View>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{item.customerEmail}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

export default function StylistAppointments() {
  const [appointments, setAppointments] = useState<BookedSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  // Animation values for circles (same as SlotsManager)
  const bgCircleLargeX = useRef(new Animated.Value(0)).current;
  const bgCircleLargeY = useRef(new Animated.Value(0)).current;
  const bgCircleSmallX = useRef(new Animated.Value(0)).current;
  const bgCircleSmallY = useRef(new Animated.Value(0)).current;
  const bgTriangleX = useRef(new Animated.Value(0)).current;
  const bgTriangleY = useRef(new Animated.Value(0)).current;
  const bgCircleLargerX = useRef(new Animated.Value(0)).current;
  const bgCircleLargerY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  function animateOscillation(
    animatedX: Animated.Value,
    animatedY: Animated.Value,
    offsetX: number = 20,
    offsetY: number = 20,
    duration: number = 4000,
    delay: number = 0,
  ): void {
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

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    // Start background animations
    animateOscillation(bgCircleLargeX, bgCircleLargeY, 50, -50, 7000, 0);
    animateOscillation(bgCircleSmallX, bgCircleSmallY, -60, 60, 9000, 1000);
    animateOscillation(bgTriangleX, bgTriangleY, 40, 40, 8000, 500);
    animateOscillation(bgCircleLargerX, bgCircleLargerY, 30, 30, 8500);

    // Fade in animation
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    const slotsRef = collection(db, "stylists", uid, "slots");
    const q = query(slotsRef, where("isBooked", "==", true));

    const unsubscribe = onSnapshot(q, async (snapshot) => {
      try {
        const data: BookedSlot[] = [];

        for (const docSnap of snapshot.docs) {
          const slotData = docSnap.data() as BookedSlot;

          let customerName = "Unknown";
          let customerEmail = "Not provided";

          if (slotData.customerId) {
            const userRef = doc(db, "users", slotData.customerId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
              const userData = userSnap.data() as {
                name?: string;
                email?: string;
              };
              customerName = userData.name || customerName;
              customerEmail = userData.email || customerEmail;
            }
          }

          data.push({
            id: docSnap.id,
            date: slotData.date,
            startTime: slotData.startTime,
            endTime: slotData.endTime,
            customerId: slotData.customerId,
            customerName,
            customerEmail,
            status: "Booked",
          });
        }

        data.sort((a, b) =>
          a.date === b.date
            ? a.startTime.localeCompare(b.startTime)
            : a.date.localeCompare(b.date),
        );

        setAppointments(data);
        setLoading(false);
      } catch (error) {
        console.log("Error fetching appointments:", error);
        showAlert("error", "Error", "Failed to load appointments");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const renderItem = ({ item, index }: { item: BookedSlot; index: number }) => {
    return <AppointmentItem item={item} index={index} />;
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.loadingCard}
        >
          <ActivityIndicator size="large" color="#F5EFE6" />
          <Text style={styles.loadingText}>Loading appointments...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6A3C17" />

      {/* Animated Background Circles - Same as SlotsManager */}
      <Animated.View
        style={[
          styles.bgCircleLarge,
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
          styles.bgCircleSmall,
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
          styles.bgCircleLarger,
          {
            transform: [
              { translateX: bgCircleLargerX },
              { translateY: bgCircleLargerY },
            ],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.bgTriangle,
          {
            transform: [
              { translateX: bgTriangleX },
              { translateY: bgTriangleY },
              { rotate: "-15deg" },
            ],
          },
        ]}
      />

      {/* Header with Gradient */}
      <LinearGradient
        colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <Text style={styles.headerTitle}>My Appointments</Text>
        <Text style={styles.headerSubtitle}>
          {appointments.length} appointment
          {appointments.length !== 1 ? "s" : ""} scheduled
        </Text>
      </LinearGradient>

      {/* Content */}
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        {appointments.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="calendar-outline" size={50} color="#8B6B4D" />
            </View>
            <Text style={styles.emptyTitle}>No Appointments Yet</Text>
            <Text style={styles.emptyText}>
              Your booked appointments will appear here
            </Text>
          </View>
        ) : (
          <FlatList
            data={appointments}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Animated.View>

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
  // Animated Background Circles - Same as SlotsManager
  bgCircleLarge: {
    position: "absolute",
    top: -30,
    left: -80,
    width: 200,
    height: 200,
    backgroundColor: "#B38A66",
    borderRadius: 100,
    opacity: 0.15,
  },
  bgCircleLarger: {
    position: "absolute",
    bottom: -50,
    right: -50,
    width: 250,
    height: 250,
    backgroundColor: "#E3C68A",
    borderRadius: 125,
    opacity: 0.1,
  },
  bgCircleSmall: {
    position: "absolute",
    top: 150,
    right: -40,
    width: 120,
    height: 120,
    backgroundColor: "#F4D29A",
    borderRadius: 60,
    opacity: 0.2,
  },
  bgTriangle: {
    position: "absolute",
    bottom: 100,
    left: -30,
    width: 150,
    height: 150,
    backgroundColor: "#956C4F",
    borderRadius: 75,
    opacity: 0.12,
  },
  // Header
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: "800",
    color: "#F5EFE6",
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 14,
    color: "#F5EFE6",
    opacity: 0.9,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  listContainer: {
    paddingBottom: 30,
  },
  // Card
  card: {
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
    borderWidth: 1,
    borderColor: "rgba(106,60,23,0.1)",
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  dateBadge: {
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  dateBadgeGradient: {
    paddingHorizontal: 15,
    paddingVertical: 6,
  },
  dateBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#F5EFE6",
  },
  statusContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(76, 175, 80, 0.1)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4caf50",
  },
  statusText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#4caf50",
  },
  timeSection: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(106,60,23,0.1)",
  },
  timeIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(106,60,23,0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  timeText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#6A3C17",
  },
  infoSection: {
    gap: 12,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
  },
  infoLabel: {
    fontSize: 11,
    color: "#8B6B4D",
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: "500",
    color: "#4a3a2a",
  },
  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#6A3C17",
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
    paddingHorizontal: 40,
  },
  // Loading
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#F5EFE6",
  },
  loadingCard: {
    padding: 30,
    borderRadius: 20,
    alignItems: "center",
    gap: 15,
  },
  loadingText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F5EFE6",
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
