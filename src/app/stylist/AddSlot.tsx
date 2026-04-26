import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  updateDoc,
} from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Modal,
  SectionList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import { auth, db } from "../../fireBaseConfig";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

interface Slot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  isBooked?: boolean;
  status: "available" | "booked" | "completed" | "cancelled";
  customerId?: string | null;
  customerName?: string;
  serviceType?: string;
}

interface Section {
  title: string;
  data: Slot[];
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

function formatDate(date: Date | null): string {
  if (!date) return "";
  const d = new Date(date);
  return d.toISOString().split("T")[0];
}

function formatTime(date: Date | null): string {
  if (!date) return "";
  let hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${ampm}`;
}

// Helper function to check if a slot is completed (past date)
const isSlotCompleted = (slotDate: string, slotEndTime: string): boolean => {
  const now = new Date();

  // Parse slot date
  const [year, month, day] = slotDate.split("-").map(Number);

  // Parse end time (format: "7:00 PM" or "12:30 PM")
  const parseTime12h = (timeStr: string): Date => {
    const [time, modifier] = timeStr.split(" ");
    let [hours, minutes] = time.split(":").map(Number);

    if (modifier === "PM" && hours !== 12) hours += 12;
    if (modifier === "AM" && hours === 12) hours = 0;

    const date = new Date(year, month - 1, day, hours, minutes, 0);
    return date;
  };

  const slotEndDateTime = parseTime12h(slotEndTime);

  // Slot is completed if end time is in the past
  return slotEndDateTime < now;
};

export default function SlotsManager() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [endTime, setEndTime] = useState<Date | null>(null);
  const [stylistSpecialty, setStylistSpecialty] = useState<string>("");
  const [deleteSlotId, setDeleteSlotId] = useState<string | null>(null);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  const [isDatePickerVisible, setDatePickerVisible] = useState<boolean>(false);
  const [isStartTimePickerVisible, setStartTimePickerVisible] =
    useState<boolean>(false);
  const [isEndTimePickerVisible, setEndTimePickerVisible] =
    useState<boolean>(false);

  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(["available", "booked", "completed", "cancelled"]),
  );

  // Animation values for circles
  const bgCircleLargeX = useRef(new Animated.Value(0)).current;
  const bgCircleLargeY = useRef(new Animated.Value(0)).current;
  const bgCircleSmallX = useRef(new Animated.Value(0)).current;
  const bgCircleSmallY = useRef(new Animated.Value(0)).current;
  const bgTriangleX = useRef(new Animated.Value(0)).current;
  const bgTriangleY = useRef(new Animated.Value(0)).current;
  const bgCircleLargerX = useRef(new Animated.Value(0)).current;
  const bgCircleLargerY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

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

  // Fetch stylist's specialty
  const fetchStylistSpecialty = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      const userDoc = await getDoc(doc(db, "users", uid));
      if (userDoc.exists()) {
        const userData = userDoc.data();
        setStylistSpecialty(userData?.specialty || "");
      }
    } catch (error) {
      console.log("Error fetching stylist specialty:", error);
    }
  };

  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    fetchStylistSpecialty();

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

    const unsubscribe = onSnapshot(
      slotsRef,
      async (snapshot) => {
        setLoading(true);
        const slotsData = await Promise.all(
          snapshot.docs.map(async (docSnapshot) => {
            const data = docSnapshot.data();
            let customerName = undefined;

            if (data.customerId) {
              try {
                const userRef = doc(db, "users", data.customerId);
                const userSnap = await getDoc(userRef);
                if (userSnap.exists()) {
                  customerName =
                    userSnap.data().name ||
                    userSnap.data().fullName ||
                    "Customer";
                }
              } catch (error) {
                console.log("Error fetching customer name:", error);
              }
            }

            // Improved status logic with COMPLETED detection
            let status: "available" | "booked" | "completed" | "cancelled";

            // First: Check if slot is cancelled
            if (data.status === "cancelled") {
              status = "cancelled";
            }
            // Second: Check if slot is completed (past date + was booked)
            else if (
              data.isBooked === true ||
              data.customerId ||
              data.status === "booked"
            ) {
              // Check if the slot time has passed
              if (isSlotCompleted(data.date, data.endTime)) {
                status = "completed";
              } else {
                status = "booked";
              }
            }
            // Third: Check explicit status
            else if (data.status === "available") {
              status = "available";
            }
            // Fourth: Check isBooked flag
            else if (data.isBooked === true) {
              if (isSlotCompleted(data.date, data.endTime)) {
                status = "completed";
              } else {
                status = "booked";
              }
            }
            // Fifth: Check customerId
            else if (data.customerId) {
              if (isSlotCompleted(data.date, data.endTime)) {
                status = "completed";
              } else {
                status = "booked";
              }
            }
            // Default: available
            else {
              status = "available";
            }

            return {
              id: docSnapshot.id,
              ...data,
              customerName,
              status,
              serviceType: data.serviceType || stylistSpecialty,
              isBooked: status === "booked" || status === "completed",
            } as Slot;
          }),
        );

        setSlots(slotsData);
        setLoading(false);
      },
      (error) => {
        showAlert("error", "Error", "Failed to load slots.");
        console.log(error);
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, [stylistSpecialty]);

  const resetInputs = (): void => {
    setSelectedDate(null);
    setStartTime(null);
    setEndTime(null);
    setEditingSlotId(null);
  };

  const validateInputs = (): boolean => {
    if (!selectedDate) {
      showAlert("warning", "Error", "Please select a date.");
      return false;
    }
    if (!startTime || !endTime) {
      showAlert("warning", "Error", "Please select start and end time.");
      return false;
    }
    if (endTime <= startTime) {
      showAlert("warning", "Error", "End time must be later than start time.");
      return false;
    }
    return true;
  };

  const handleAddSlot = async (): Promise<void> => {
    if (!validateInputs()) return;

    const uid = auth.currentUser?.uid;
    if (!uid) {
      showAlert("error", "Error", "User not authenticated.");
      return;
    }

    try {
      const newStart = formatTime(startTime);
      const newEnd = formatTime(endTime);
      const newDate = formatDate(selectedDate);

      const overlappingSlot = slots.find((slot) => {
        if (slot.date !== newDate) return false;
        if (slot.status === "cancelled") return false;

        return (
          (newStart >= slot.startTime && newStart < slot.endTime) ||
          (newEnd > slot.startTime && newEnd <= slot.endTime) ||
          (newStart <= slot.startTime && newEnd >= slot.endTime)
        );
      });

      if (overlappingSlot) {
        showAlert(
          "warning",
          "Error",
          "This time slot overlaps with an existing slot.",
        );
        return;
      }

      await addDoc(collection(db, "stylists", uid, "slots"), {
        date: formatDate(selectedDate),
        startTime: formatTime(startTime),
        endTime: formatTime(endTime),
        isBooked: false,
        status: "available",
        customerId: null,
        serviceType: stylistSpecialty,
        createdAt: new Date().toISOString(),
      });

      showAlert("success", "Success", "Slot added successfully!");
      resetInputs();
    } catch (e: any) {
      showAlert("error", "Error", "Failed to add slot.");
      console.log(e);
    }
  };

  const handleEditStart = (slot: Slot): void => {
    setEditingSlotId(slot.id);

    const [year, month, day] = slot.date.split("-").map(Number);
    setSelectedDate(new Date(year, month - 1, day));

    const parseTime12h = (
      timeStr: string,
    ): { hours: number; minutes: number } => {
      const [time, modifier] = timeStr.split(" ");
      let [hours, minutes] = time.split(":").map(Number);

      if (modifier === "PM" && hours !== 12) hours += 12;
      if (modifier === "AM" && hours === 12) hours = 0;

      return { hours, minutes };
    };

    const st = parseTime12h(slot.startTime);
    const et = parseTime12h(slot.endTime);

    setStartTime(new Date(year, month - 1, day, st.hours, st.minutes));
    setEndTime(new Date(year, month - 1, day, et.hours, et.minutes));
  };

  const handleEditSave = async (): Promise<void> => {
    if (!validateInputs()) return;

    const uid = auth.currentUser?.uid;
    if (!uid || !editingSlotId) {
      showAlert("error", "Error", "Invalid operation.");
      return;
    }

    try {
      const newStart = formatTime(startTime);
      const newEnd = formatTime(endTime);
      const newDate = formatDate(selectedDate);

      const overlappingSlot = slots.find((slot) => {
        if (slot.id === editingSlotId) return false;
        if (slot.date !== newDate) return false;
        if (slot.status === "cancelled") return false;

        return (
          (newStart >= slot.startTime && newStart < slot.endTime) ||
          (newEnd > slot.startTime && newEnd <= slot.endTime) ||
          (newStart <= slot.startTime && newEnd >= slot.endTime)
        );
      });

      if (overlappingSlot) {
        showAlert(
          "warning",
          "Error",
          "This time slot overlaps with an existing slot.",
        );
        return;
      }

      await updateDoc(doc(db, "stylists", uid, "slots", editingSlotId), {
        date: formatDate(selectedDate),
        startTime: formatTime(startTime),
        endTime: formatTime(endTime),
      });

      showAlert("success", "Success", "Slot updated successfully!");
      resetInputs();
    } catch (e: any) {
      showAlert("error", "Error", "Failed to update slot.");
    }
  };

  const confirmDelete = (slotId: string, status?: string): void => {
    if (status === "booked" || status === "completed") {
      showAlert(
        "warning",
        "Cannot Delete",
        "Booked or completed slots cannot be deleted.",
      );
      return;
    }
    setDeleteSlotId(slotId);
    showAlert(
      "warning",
      "Confirm Delete",
      "Are you sure you want to delete this slot?",
    );
  };

  const handleDelete = async (): Promise<void> => {
    if (!deleteSlotId) return;

    const uid = auth.currentUser?.uid;
    if (!uid) {
      showAlert("error", "Error", "User not authenticated.");
      setDeleteSlotId(null);
      return;
    }

    try {
      await deleteDoc(doc(db, "stylists", uid, "slots", deleteSlotId));
      showAlert("success", "Deleted", "Slot removed successfully.");
    } catch (e: any) {
      showAlert("error", "Error", "Failed to delete slot.");
    } finally {
      setDeleteSlotId(null);
    }
  };

  const toggleSection = (sectionTitle: string) => {
    setExpandedSections((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(sectionTitle)) {
        newSet.delete(sectionTitle);
      } else {
        newSet.add(sectionTitle);
      }
      return newSet;
    });
  };

  // Group slots into sections
  const getSections = (): Section[] => {
    const availableSlots = slots
      .filter((slot) => slot.status === "available")
      .sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;
        return a.startTime.localeCompare(b.startTime);
      });

    const bookedSlots = slots
      .filter((slot) => slot.status === "booked")
      .sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;
        return a.startTime.localeCompare(b.startTime);
      });

    const completedSlots = slots
      .filter((slot) => slot.status === "completed")
      .sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;
        return a.startTime.localeCompare(b.startTime);
      });

    const cancelledSlots = slots
      .filter((slot) => slot.status === "cancelled")
      .sort((a, b) => {
        const dateCompare = a.date.localeCompare(b.date);
        if (dateCompare !== 0) return dateCompare;
        return a.startTime.localeCompare(b.startTime);
      });

    return [
      { title: "available", data: availableSlots },
      { title: "booked", data: bookedSlots },
      { title: "completed", data: completedSlots },
      { title: "cancelled", data: cancelledSlots },
    ];
  };

  const renderSlotItem = ({ item }: { item: Slot }) => (
    <View style={styles.slotContainer}>
      <View style={styles.slotInfo}>
        <View style={styles.dateContainer}>
          <Ionicons name="calendar-outline" size={16} color="#6A3C17" />
          <Text style={styles.slotDate}>{item.date}</Text>
        </View>

        <View style={styles.timeContainer}>
          <Ionicons name="time-outline" size={16} color="#6A3C17" />
          <Text style={styles.slotTime}>
            {item.startTime} - {item.endTime}
          </Text>
        </View>

        {item.serviceType && item.status === "available" && (
          <View style={styles.serviceTypeContainer}>
            <Ionicons name="cut-outline" size={14} color="#6A3C17" />
            <Text style={styles.serviceTypeText}>{item.serviceType}</Text>
          </View>
        )}

        {item.status === "booked" && item.customerName && (
          <View style={styles.bookedContainer}>
            <Ionicons name="person-outline" size={14} color="#F0A500" />
            <Text style={styles.bookedText}>Booked by {item.customerName}</Text>
          </View>
        )}

        {item.status === "booked" && !item.customerName && (
          <View style={styles.bookedContainer}>
            <Ionicons name="person-outline" size={14} color="#F0A500" />
            <Text style={styles.bookedText}>Booked</Text>
          </View>
        )}

        {item.status === "completed" && item.customerName && (
          <View style={styles.completedContainer}>
            <Ionicons name="checkmark-circle" size={14} color="#27AE60" />
            <Text style={styles.completedText}>
              Completed with {item.customerName}
            </Text>
          </View>
        )}

        {item.status === "completed" && !item.customerName && (
          <View style={styles.completedContainer}>
            <Ionicons name="checkmark-circle" size={14} color="#27AE60" />
            <Text style={styles.completedText}>Completed</Text>
          </View>
        )}

        {item.status === "cancelled" && (
          <View style={styles.cancelledContainer}>
            <Ionicons name="close-circle" size={14} color="#D7263D" />
            <Text style={styles.cancelledText}>Cancelled</Text>
          </View>
        )}
      </View>

      {item.status === "available" && (
        <View style={styles.slotActions}>
          <TouchableOpacity
            style={styles.editButton}
            onPress={() => handleEditStart(item)}
          >
            <LinearGradient
              colors={["#F0A500", "#E67E22"]}
              style={styles.editGradient}
            >
              <Ionicons name="create-outline" size={16} color="#fff" />
              <Text style={styles.actionText}>Edit</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.deleteButton}
            onPress={() => confirmDelete(item.id, item.status)}
          >
            <LinearGradient
              colors={["#D7263D", "#c0392b"]}
              style={styles.deleteGradient}
            >
              <Ionicons name="trash-outline" size={16} color="#fff" />
              <Text style={styles.actionText}>Delete</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );

  const renderSectionHeader = ({ section }: { section: Section }) => (
    <TouchableOpacity
      style={styles.sectionHeader}
      onPress={() => toggleSection(section.title)}
    >
      <View style={styles.sectionHeaderLeft}>
        {section.title === "available" && (
          <>
            <View
              style={[styles.sectionIcon, { backgroundColor: "#6A3C1720" }]}
            >
              <Ionicons name="time-outline" size={22} color="#6A3C17" />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: "#6A3C17" }]}>
                Available Slots
              </Text>
              <Text style={styles.sectionCount}>
                {section.data.length} slots
              </Text>
            </View>
          </>
        )}
        {section.title === "booked" && (
          <>
            <View
              style={[styles.sectionIcon, { backgroundColor: "#F0A50020" }]}
            >
              <Ionicons name="calendar-outline" size={22} color="#F0A500" />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: "#F0A500" }]}>
                Upcoming Bookings
              </Text>
              <Text style={styles.sectionCount}>
                {section.data.length} slots
              </Text>
            </View>
          </>
        )}
        {section.title === "completed" && (
          <>
            <View
              style={[styles.sectionIcon, { backgroundColor: "#27AE6020" }]}
            >
              <Ionicons
                name="checkmark-circle-outline"
                size={22}
                color="#27AE60"
              />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: "#27AE60" }]}>
                Completed Appointments
              </Text>
              <Text style={styles.sectionCount}>
                {section.data.length} slots
              </Text>
            </View>
          </>
        )}
        {section.title === "cancelled" && (
          <>
            <View
              style={[styles.sectionIcon, { backgroundColor: "#D7263D20" }]}
            >
              <Ionicons name="close-circle-outline" size={22} color="#D7263D" />
            </View>
            <View>
              <Text style={[styles.sectionTitle, { color: "#D7263D" }]}>
                Cancelled Slots
              </Text>
              <Text style={styles.sectionCount}>
                {section.data.length} slots
              </Text>
            </View>
          </>
        )}
      </View>
      <Ionicons
        name={
          expandedSections.has(section.title) ? "chevron-up" : "chevron-down"
        }
        size={24}
        color="#6A3C17"
      />
    </TouchableOpacity>
  );

  const sections = getSections();

  // Loading Screen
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
          <Text style={styles.loadingText}>Loading your slots...</Text>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6A3C17" />

      {/* Animated Background Circles */}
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
        <Text style={styles.headerTitle}>Manage Your Slots</Text>
        <Text style={styles.headerSubtitle}>
          {slots.length} slot{slots.length !== 1 ? "s" : ""} total
        </Text>
      </LinearGradient>

      {/* Content */}
      <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
        <View style={styles.pickersRow}>
          <TouchableOpacity
            style={styles.pickerBtn}
            onPress={() => setDatePickerVisible(true)}
          >
            <LinearGradient
              colors={["#FAF5E4", "#FFF9F4"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.pickerBtnGradient}
            >
              <Ionicons name="calendar-outline" size={18} color="#6A3C17" />
              <Text style={styles.pickerBtnText}>
                {selectedDate ? formatDate(selectedDate) : "Select Date"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pickerBtn}
            onPress={() => setStartTimePickerVisible(true)}
          >
            <LinearGradient
              colors={["#FAF5E4", "#FFF9F4"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.pickerBtnGradient}
            >
              <Ionicons name="time-outline" size={18} color="#6A3C17" />
              <Text style={styles.pickerBtnText}>
                {startTime ? formatTime(startTime) : "Start Time"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pickerBtn}
            onPress={() => setEndTimePickerVisible(true)}
          >
            <LinearGradient
              colors={["#FAF5E4", "#FFF9F4"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.pickerBtnGradient}
            >
              <Ionicons name="time-outline" size={18} color="#6A3C17" />
              <Text style={styles.pickerBtnText}>
                {endTime ? formatTime(endTime) : "End Time"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

        <View style={styles.buttonContainer}>
          {editingSlotId ? (
            <>
              <TouchableOpacity
                style={styles.saveBtnWrapper}
                onPress={handleEditSave}
              >
                <LinearGradient
                  colors={["#27ae60", "#2ecc71"]}
                  style={styles.gradientBtn}
                >
                  <Ionicons name="save-outline" size={20} color="#fff" />
                  <Text style={styles.btnText}>Save Changes</Text>
                </LinearGradient>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelBtnWrapper}
                onPress={resetInputs}
              >
                <LinearGradient
                  colors={["#D7263D", "#c0392b"]}
                  style={styles.gradientBtn}
                >
                  <Ionicons name="close-outline" size={20} color="#fff" />
                  <Text style={styles.btnText}>Cancel</Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={styles.addBtnWrapper}
              onPress={handleAddSlot}
            >
              <LinearGradient
                colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.gradientBtn}
              >
                <Ionicons name="add-circle-outline" size={20} color="#fff" />
                <Text style={styles.btnText}>Add New Slot</Text>
              </LinearGradient>
            </TouchableOpacity>
          )}
        </View>

        {slots.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconContainer}>
              <Ionicons name="calendar-outline" size={50} color="#8B6B4D" />
            </View>
            <Text style={styles.emptyStateText}>No slots available</Text>
            <Text style={styles.emptyStateSubText}>
              Add your first slot using the form above
            </Text>
          </View>
        ) : (
          <SectionList
            sections={sections}
            keyExtractor={(item) => item.id}
            renderItem={({ item, section }) =>
              expandedSections.has(section.title)
                ? renderSlotItem({ item })
                : null
            }
            renderSectionHeader={renderSectionHeader}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </Animated.View>

      {/* Custom Calendar Picker with Brown Theme */}
      <DateTimePickerModal
        isVisible={isDatePickerVisible}
        mode="date"
        minimumDate={new Date()}
        onConfirm={(d: Date) => {
          setSelectedDate(d);
          setDatePickerVisible(false);
        }}
        onCancel={() => setDatePickerVisible(false)}
        themeVariant="light"
        buttonTextColorIOS="#6A3C17"
        confirmTextIOS="Confirm"
        cancelTextIOS="Cancel"
        display="inline"
      />

      {/* Custom Time Picker with Brown Theme */}
      <DateTimePickerModal
        isVisible={isStartTimePickerVisible}
        mode="time"
        onConfirm={(t: Date) => {
          setStartTime(t);
          setStartTimePickerVisible(false);
        }}
        onCancel={() => setStartTimePickerVisible(false)}
        themeVariant="light"
        buttonTextColorIOS="#6A3C17"
        confirmTextIOS="Confirm"
        cancelTextIOS="Cancel"
        display="spinner"
      />

      <DateTimePickerModal
        isVisible={isEndTimePickerVisible}
        mode="time"
        onConfirm={(t: Date) => {
          setEndTime(t);
          setEndTimePickerVisible(false);
        }}
        onCancel={() => setEndTimePickerVisible(false)}
        themeVariant="light"
        buttonTextColorIOS="#6A3C17"
        confirmTextIOS="Confirm"
        cancelTextIOS="Cancel"
        display="spinner"
      />

      {/* Custom Alert Modal */}
      <CustomAlert
        visible={alertConfig.visible}
        type={alertConfig.type}
        title={alertConfig.title}
        message={alertConfig.message}
        onClose={() => {
          if (
            alertConfig.type === "warning" &&
            alertConfig.title === "Confirm Delete" &&
            deleteSlotId
          ) {
            handleDelete();
          }
          setAlertConfig({ ...alertConfig, visible: false });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5EFE6",
  },
  // Animated Background Circles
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
  pickersRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 15,
    gap: 8,
  },
  pickerBtn: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#6A3C17",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  pickerBtnGradient: {
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  pickerBtnText: {
    fontSize: 13,
    color: "#6A3C17",
    fontWeight: "600",
  },
  buttonContainer: {
    flexDirection: "row",
    marginVertical: 16,
    gap: 10,
  },
  addBtnWrapper: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  saveBtnWrapper: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  cancelBtnWrapper: {
    flex: 1,
    borderRadius: 16,
    overflow: "hidden",
  },
  gradientBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    gap: 8,
  },
  btnText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 15,
  },
  listContent: {
    paddingBottom: 40,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 16,
    marginBottom: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#E8D5C0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  sectionIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "700",
    marginBottom: 2,
  },
  sectionCount: {
    fontSize: 12,
    color: "#8F6B4F",
    fontWeight: "500",
  },
  slotContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 14,
    marginBottom: 8,
    marginHorizontal: 16,
    borderWidth: 1,
    borderColor: "#F0E4D0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  slotInfo: {
    flex: 1,
    gap: 8,
  },
  dateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  slotDate: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6A3C17",
  },
  timeContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  slotTime: {
    fontSize: 16,
    fontWeight: "700",
    color: "#333",
  },
  serviceTypeContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#6A3C1710",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    alignSelf: "flex-start",
    gap: 6,
    borderWidth: 1,
    borderColor: "#6A3C1730",
  },
  serviceTypeText: {
    fontSize: 12,
    color: "#6A3C17",
    fontWeight: "600",
    textTransform: "capitalize",
  },
  bookedContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0A50010",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
    gap: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#F0A50030",
  },
  bookedText: {
    fontSize: 12,
    color: "#F0A500",
    fontWeight: "600",
  },
  completedContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#27AE6010",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
    gap: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#27AE6030",
  },
  completedText: {
    fontSize: 12,
    color: "#27AE60",
    fontWeight: "600",
  },
  cancelledContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#D7263D10",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "flex-start",
    gap: 6,
    marginTop: 4,
    borderWidth: 1,
    borderColor: "#D7263D30",
  },
  cancelledText: {
    fontSize: 12,
    color: "#D7263D",
    fontWeight: "600",
  },
  slotActions: {
    flexDirection: "row",
    gap: 8,
    marginLeft: 12,
  },
  editButton: {
    borderRadius: 10,
    overflow: "hidden",
  },
  editGradient: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  deleteButton: {
    borderRadius: 10,
    overflow: "hidden",
  },
  deleteGradient: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actionText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 13,
  },
  emptyState: {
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
  emptyStateText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#6A3C17",
    marginBottom: 8,
  },
  emptyStateSubText: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
    paddingHorizontal: 40,
  },
  // Loading Screen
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
