import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  FlatList,
  Image,
  Modal,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { auth, db } from "../../fireBaseConfig";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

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

interface BookingItem {
  id: string;
  stylistId: string;
  stylistName: string;
  stylistImage?: string;
  serviceName: string;
  date: string;
  startTime: string;
  endTime: string;
  price: number;
}

interface TryOnHistoryItem {
  id: string;
  imageUrl: string;
  createdAt?: any;
  style?: string;
  category?: string;
  userId?: string;
}

export default function HistoryScreen() {
  const router = useRouter();
  const [upcoming, setUpcoming] = useState<BookingItem[]>([]);
  const [past, setPast] = useState<BookingItem[]>([]);
  const [tryOnHistory, setTryOnHistory] = useState<TryOnHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState<BookingItem | null>(
    null,
  );
  const [selectedTryOn, setSelectedTryOn] = useState<TryOnHistoryItem | null>(
    null,
  );
  const [activeTab, setActiveTab] = useState<"bookings" | "tryon">("bookings");
  const [imageModalVisible, setImageModalVisible] = useState(false);
  const [ratingModalVisible, setRatingModalVisible] = useState(false);
  const [ratingValue, setRatingValue] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [ratingBooking, setRatingBooking] = useState<BookingItem | null>(null);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });
  const [cancelConfirmVisible, setCancelConfirmVisible] = useState(false);
  const [cancelBookingItem, setCancelBookingItem] =
    useState<BookingItem | null>(null);
  const [deleteConfirmVisible, setDeleteConfirmVisible] = useState(false);
  const [deleteTryOnItem, setDeleteTryOnItem] =
    useState<TryOnHistoryItem | null>(null);

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  // 🔹 FETCH BOOKINGS
  const fetchBookings = async () => {
    const user = auth.currentUser;
    if (!user) return;

    const upcomingList: BookingItem[] = [];
    const pastList: BookingItem[] = [];

    const now = new Date();

    const stylistSnap = await getDocs(collection(db, "users"));

    for (const stylistDoc of stylistSnap.docs) {
      const stylistData = stylistDoc.data();
      if (stylistData.role !== "stylist") continue;

      const stylistId = stylistDoc.id;
      const stylistImage = stylistData.profileImage;

      const slotsSnap = await getDocs(
        collection(db, "stylists", stylistId, "slots"),
      );

      slotsSnap.forEach((slotDoc) => {
        const slot = slotDoc.data();

        if (slot.isBooked && slot.customerId === user.uid) {
          const item: BookingItem = {
            id: slotDoc.id,
            stylistId,
            stylistName: stylistData.name,
            stylistImage: stylistImage,
            serviceName: slot.serviceName,
            date: slot.date,
            startTime: slot.startTime,
            endTime: slot.endTime,
            price: slot.servicePrice,
          };

          const bookingDate = new Date(slot.date);

          if (bookingDate >= now) {
            upcomingList.push(item);
          } else {
            pastList.push(item);
          }
        }
      });
    }

    setUpcoming(upcomingList);
    setPast(pastList);
  };

  // 🔹 CANCEL BOOKING
  const cancelBooking = async () => {
    if (!cancelBookingItem) return;

    try {
      const ref = doc(
        db,
        "stylists",
        cancelBookingItem.stylistId,
        "slots",
        cancelBookingItem.id,
      );
      await updateDoc(ref, {
        isBooked: false,
        customerId: "",
      });
      await fetchBookings();
      setSelectedBooking(null);
      showAlert("success", "Success", "Booking cancelled successfully");
    } catch (error) {
      showAlert("error", "Error", "Failed to cancel booking");
    } finally {
      setCancelConfirmVisible(false);
      setCancelBookingItem(null);
    }
  };

  // 🔹 RESCHEDULE
  const rescheduleBooking = async (item: BookingItem) => {
    showAlert(
      "info",
      "Reschedule",
      "To reschedule, please cancel this booking and book a new slot.",
    );
  };

  // 🔹 FETCH TRY-ON HISTORY
  const fetchTryOnHistory = () => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, "tryon_history"),
      where("userId", "==", user.uid),
      orderBy("createdAt", "desc"),
    );

    return onSnapshot(q, (snapshot) => {
      const list: TryOnHistoryItem[] = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        list.push({
          id: doc.id,
          imageUrl: data.imageUrl,
          createdAt: data.createdAt,
          style: data.style || "AI Makeup",
          category: data.category || "Style",
          userId: data.userId,
        });
      });

      setTryOnHistory(list);
      setLoading(false);
    });
  };

  // 🔹 DELETE TRY-ON ITEM
  const deleteTryOnItemConfirm = async () => {
    if (!deleteTryOnItem) return;

    try {
      await deleteDoc(doc(db, "tryon_history", deleteTryOnItem.id));
      if (selectedTryOn?.id === deleteTryOnItem.id) {
        setSelectedTryOn(null);
        setImageModalVisible(false);
      }
      showAlert("success", "Success", "Item deleted successfully");
    } catch (error) {
      showAlert("error", "Error", "Failed to delete item");
    } finally {
      setDeleteConfirmVisible(false);
      setDeleteTryOnItem(null);
    }
  };

  // 🔹 SHARE TRY-ON ITEM
  const shareTryOnItem = async (item: TryOnHistoryItem) => {
    try {
      await Share.share({
        message: `Check out my AI makeup creation! Style: ${item.style || "AI Makeup"}`,
        url: item.imageUrl,
        title: "AI Makeup Creation",
      });
    } catch (error) {
      showAlert("error", "Error", "Failed to share");
    }
  };

  // 🔹 TRY AGAIN - Navigate to try-on page
  const tryAgain = (item: TryOnHistoryItem) => {
    router.push({
      pathname: "/(tabs)/tryon",
      params: {
        style: item.style || "AI Makeup",
        category: item.category || "Style",
      },
    });
  };

  // 🔹 OPEN RATING MODAL
  const openRatingModal = (booking: BookingItem) => {
    setRatingBooking(booking);
    setRatingModalVisible(true);
  };

  // 🔹 SUBMIT RATING
  const submitRating = async () => {
    if (!ratingBooking) return;

    const user = auth.currentUser;
    if (!user) return;

    try {
      await addDoc(collection(db, "ratings"), {
        stylistId: ratingBooking.stylistId,
        userId: user.uid,
        rating: ratingValue,
        review: reviewText,
        createdAt: serverTimestamp(),
      });

      showAlert("success", "Success", "Thanks for your feedback!");
      setRatingModalVisible(false);
      setRatingValue(0);
      setReviewText("");
    } catch (error) {
      showAlert("error", "Error", "Failed to submit rating");
    }
  };

  useEffect(() => {
    fetchBookings();
    const unsub = fetchTryOnHistory();
    return () => unsub && unsub();
  }, []);

  // 🔹 STATUS
  const getStatus = (date: string) => {
    return new Date(date) >= new Date() ? "Upcoming" : "Completed";
  };

  // 🔹 FORMAT DATE - FIXED
  const formatDate = (dateValue?: any) => {
    if (!dateValue) return "Just now";

    try {
      let date;
      if (dateValue.toDate) {
        // Firestore Timestamp
        date = dateValue.toDate();
      } else if (typeof dateValue === "string") {
        date = new Date(dateValue);
      } else if (dateValue.seconds) {
        // Firestore Timestamp object
        date = new Date(dateValue.seconds * 1000);
      } else {
        date = new Date(dateValue);
      }

      if (isNaN(date.getTime())) return "Recent";

      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    } catch {
      return "Recent";
    }
  };

  // 🔹 RENDER STYLIST AVATAR
  const renderStylistAvatar = (item: BookingItem) => {
    if (item.stylistImage) {
      return (
        <Image
          source={{ uri: item.stylistImage }}
          style={styles.stylistImage}
        />
      );
    } else {
      return (
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>
            {item.stylistName.charAt(0).toUpperCase()}
          </Text>
        </View>
      );
    }
  };

  // 🔹 RENDER BOOKING CARD
  const renderBooking = ({ item }: { item: BookingItem }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => setSelectedBooking(item)}
      activeOpacity={0.7}
    >
      <LinearGradient
        colors={["#ffffff", "#F5EFE6"]}
        style={styles.cardGradient}
      >
        <View style={styles.cardHeader}>
          <View style={styles.stylistInfo}>
            {renderStylistAvatar(item)}
            <View>
              <Text style={styles.stylistName}>{item.stylistName}</Text>
              <Text style={styles.serviceName}>{item.serviceName}</Text>
            </View>
          </View>
          <View
            style={[
              styles.statusBadge,
              getStatus(item.date) === "Upcoming"
                ? styles.upcomingBadge
                : styles.completedBadge,
            ]}
          >
            <Text style={styles.statusText}>
              {getStatus(item.date) === "Upcoming" ? "⏳" : "✅"}
            </Text>
          </View>
        </View>

        <View style={styles.cardDetails}>
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={16} color="#6A3C17" />
            <Text style={styles.detailText}>{item.date}</Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="time-outline" size={16} color="#6A3C17" />
            <Text style={styles.detailText}>
              {item.startTime} - {item.endTime}
            </Text>
          </View>
          <View style={styles.detailRow}>
            <Ionicons name="cash-outline" size={16} color="#6A3C17" />
            <Text style={styles.priceText}>Rs {item.price}</Text>
          </View>
        </View>

        {getStatus(item.date) === "Completed" && (
          <TouchableOpacity
            style={styles.rateButton}
            onPress={() => openRatingModal(item)}
          >
            <Ionicons name="star" size={14} color="#F5EFE6" />
            <Text style={styles.rateButtonText}>Rate Stylist</Text>
          </TouchableOpacity>
        )}

        {getStatus(item.date) === "Upcoming" && (
          <View style={styles.upcomingIndicator}>
            <View style={styles.pulseDot} />
          </View>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );

  // 🔹 RENDER MODAL AVATAR
  const renderModalAvatar = (booking: BookingItem) => {
    if (booking.stylistImage) {
      return (
        <Image
          source={{ uri: booking.stylistImage }}
          style={styles.modalStylistImage}
        />
      );
    } else {
      return (
        <View style={styles.modalAvatar}>
          <Text style={styles.modalAvatarText}>
            {booking.stylistName.charAt(0).toUpperCase()}
          </Text>
        </View>
      );
    }
  };

  // 🔹 RENDER TRY-ON CARD
  const renderTryOnCard = ({ item }: { item: TryOnHistoryItem }) => (
    <TouchableOpacity
      style={styles.tryOnCard}
      onPress={() => {
        setSelectedTryOn(item);
        setImageModalVisible(true);
      }}
      activeOpacity={0.8}
    >
      <Image source={{ uri: item.imageUrl }} style={styles.tryOnImage} />
      <LinearGradient
        colors={["transparent", "rgba(0,0,0,0.7)"]}
        style={styles.tryOnOverlay}
      >
        <View style={styles.tryOnBadge}>
          <Ionicons name="color-wand" size={12} color="#fff" />
          <Text style={styles.tryOnBadgeText}>{item.category || "AI"}</Text>
        </View>
        <View style={styles.tryOnInfo}>
          <Text style={styles.tryOnStyle} numberOfLines={1}>
            {item.style || "AI Makeup"}
          </Text>
          <Text style={styles.tryOnDate}>{formatDate(item.createdAt)}</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  // 🔹 RENDER EMPTY STATE
  const renderEmptyState = (type: string) => (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIconContainer}>
        <Ionicons
          name={
            type === "upcoming"
              ? "calendar-outline"
              : type === "past"
                ? "time-outline"
                : "color-palette-outline"
          }
          size={40}
          color="#8B6B4D"
        />
      </View>
      <Text style={styles.emptyTitle}>
        {type === "upcoming"
          ? "No upcoming bookings"
          : type === "past"
            ? "No past bookings"
            : "No AI creations yet"}
      </Text>
      <Text style={styles.emptyText}>
        {type === "upcoming"
          ? "Book an appointment to see it here"
          : type === "past"
            ? "Your completed appointments will appear here"
            : "Try on some makeup to see your creations"}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <LinearGradient
          colors={["#6A3C17", "#8a5424"]}
          style={styles.loadingCard}
        >
          <ActivityIndicator size="large" color="#F5EFE6" />
          <Text style={styles.loadingText}>Loading your history...</Text>
        </LinearGradient>
      </View>
    );
  }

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
        <Text style={styles.headerTitle}>My History</Text>
        <Text style={styles.headerSubtitle}>
          {upcoming.length + past.length} bookings • {tryOnHistory.length} AI
          creations
        </Text>
      </LinearGradient>

      {/* Tab Selector */}
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "bookings" && styles.activeTab]}
          onPress={() => setActiveTab("bookings")}
        >
          <Ionicons
            name="calendar"
            size={20}
            color={activeTab === "bookings" ? "#6A3C17" : "#8B6B4D"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "bookings" && styles.activeTabText,
            ]}
          >
            Bookings
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "tryon" && styles.activeTab]}
          onPress={() => setActiveTab("tryon")}
        >
          <Ionicons
            name="color-wand"
            size={20}
            color={activeTab === "tryon" ? "#6A3C17" : "#8B6B4D"}
          />
          <Text
            style={[
              styles.tabText,
              activeTab === "tryon" && styles.activeTabText,
            ]}
          >
            AI Creations
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {activeTab === "bookings" ? (
          <>
            {/* UPCOMING SECTION */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleContainer}>
                  <View style={styles.sectionIcon}>
                    <Ionicons name="time" size={18} color="#F5EFE6" />
                  </View>
                  <Text style={styles.sectionTitle}>Upcoming</Text>
                </View>
                <Text style={styles.sectionCount}>{upcoming.length}</Text>
              </View>

              {upcoming.length > 0 ? (
                <FlatList
                  data={upcoming}
                  renderItem={renderBooking}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                  contentContainerStyle={styles.listContainer}
                />
              ) : (
                renderEmptyState("upcoming")
              )}
            </View>

            {/* PAST SECTION */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <View style={styles.sectionTitleContainer}>
                  <View style={styles.sectionIcon}>
                    <Ionicons name="checkmark-done" size={18} color="#F5EFE6" />
                  </View>
                  <Text style={styles.sectionTitle}>Past</Text>
                </View>
                <Text style={styles.sectionCount}>{past.length}</Text>
              </View>

              {past.length > 0 ? (
                <FlatList
                  data={past}
                  renderItem={renderBooking}
                  keyExtractor={(item) => item.id}
                  scrollEnabled={false}
                  contentContainerStyle={styles.listContainer}
                />
              ) : (
                renderEmptyState("past")
              )}
            </View>
          </>
        ) : (
          /* TRY-ON HISTORY SECTION */
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionTitleContainer}>
                <View style={styles.sectionIcon}>
                  <Ionicons name="color-wand" size={18} color="#F5EFE6" />
                </View>
                <Text style={styles.sectionTitle}>AI Makeup Gallery</Text>
              </View>
              <Text style={styles.sectionCount}>{tryOnHistory.length}</Text>
            </View>

            {tryOnHistory.length > 0 ? (
              <FlatList
                data={tryOnHistory}
                renderItem={renderTryOnCard}
                keyExtractor={(item) => item.id}
                numColumns={2}
                scrollEnabled={false}
                contentContainerStyle={styles.tryOnGrid}
                columnWrapperStyle={styles.tryOnRow}
              />
            ) : (
              renderEmptyState("tryon")
            )}
          </View>
        )}

        {/* Bottom Spacing */}
        <View style={{ height: 20 }} />
      </ScrollView>

      {/* BOOKING DETAILS MODAL */}
      <Modal visible={!!selectedBooking} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedBooking && (
              <>
                <View style={styles.modalHeader}>
                  {renderModalAvatar(selectedBooking)}
                  <Text style={styles.modalTitle}>
                    {selectedBooking.stylistName}
                  </Text>
                  <TouchableOpacity
                    style={styles.modalClose}
                    onPress={() => setSelectedBooking(null)}
                  >
                    <Ionicons name="close" size={24} color="#6A3C17" />
                  </TouchableOpacity>
                </View>

                <View style={styles.modalBody}>
                  <View style={styles.modalDetailRow}>
                    <Ionicons name="cut-outline" size={20} color="#6A3C17" />
                    <Text style={styles.modalDetailText}>
                      {selectedBooking.serviceName}
                    </Text>
                  </View>

                  <View style={styles.modalDetailRow}>
                    <Ionicons
                      name="calendar-outline"
                      size={20}
                      color="#6A3C17"
                    />
                    <Text style={styles.modalDetailText}>
                      {selectedBooking.date}
                    </Text>
                  </View>

                  <View style={styles.modalDetailRow}>
                    <Ionicons name="time-outline" size={20} color="#6A3C17" />
                    <Text style={styles.modalDetailText}>
                      {selectedBooking.startTime} - {selectedBooking.endTime}
                    </Text>
                  </View>

                  <View style={styles.modalPriceRow}>
                    <Ionicons name="cash-outline" size={24} color="#6A3C17" />
                    <Text style={styles.modalPrice}>
                      Rs {selectedBooking.price}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.modalStatusBadge,
                      getStatus(selectedBooking.date) === "Upcoming"
                        ? styles.modalUpcomingBadge
                        : styles.modalCompletedBadge,
                    ]}
                  >
                    <Text style={styles.modalStatusText}>
                      {getStatus(selectedBooking.date)}
                    </Text>
                  </View>
                </View>

                {getStatus(selectedBooking.date) === "Upcoming" && (
                  <View style={styles.modalFooter}>
                    <TouchableOpacity
                      style={styles.modalCancelButton}
                      onPress={() => {
                        setSelectedBooking(null);
                        setCancelBookingItem(selectedBooking);
                        setCancelConfirmVisible(true);
                      }}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={20}
                        color="#F5EFE6"
                      />
                      <Text style={styles.modalButtonText}>Cancel</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.modalRescheduleButton}
                      onPress={() => rescheduleBooking(selectedBooking)}
                    >
                      <Ionicons
                        name="refresh-outline"
                        size={20}
                        color="#F5EFE6"
                      />
                      <Text style={styles.modalButtonText}>Reschedule</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* CANCEL BOOKING CONFIRM MODAL */}
      <Modal visible={cancelConfirmVisible} transparent animationType="fade">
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
            <Text style={styles.logoutModalTitle}>Cancel Booking</Text>
            <Text style={styles.logoutModalMessage}>
              Are you sure you want to cancel this booking?
            </Text>
            <View style={styles.logoutModalButtons}>
              <TouchableOpacity
                style={styles.logoutCancelButton}
                onPress={() => {
                  setCancelConfirmVisible(false);
                  setCancelBookingItem(null);
                }}
              >
                <Text style={styles.logoutCancelText}>No</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.logoutConfirmButtonWrapper}
                onPress={cancelBooking}
              >
                <LinearGradient
                  colors={["#dc2626", "#b91c1c"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.logoutConfirmButton}
                >
                  <Text style={styles.logoutConfirmText}>Yes, Cancel</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* RATING MODAL with Gradient Buttons */}
      <Modal visible={ratingModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.ratingModalContent}>
            <Text style={styles.ratingModalTitle}>Rate Your Experience</Text>
            <Text style={styles.ratingModalSubtitle}>
              {ratingBooking?.stylistName}
            </Text>

            {/* Stars */}
            <View style={styles.starsContainer}>
              {[1, 2, 3, 4, 5].map((star) => (
                <TouchableOpacity
                  key={star}
                  onPress={() => setRatingValue(star)}
                >
                  <Text style={styles.starIcon}>
                    {star <= ratingValue ? "★" : "☆"}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Review Input */}
            <TextInput
              placeholder="Write your review..."
              placeholderTextColor="#8B6B4D"
              value={reviewText}
              onChangeText={setReviewText}
              style={styles.reviewInput}
              multiline
              numberOfLines={3}
            />

            <View style={styles.ratingModalButtons}>
              <TouchableOpacity
                style={styles.ratingCancelButton}
                onPress={() => {
                  setRatingModalVisible(false);
                  setRatingValue(0);
                  setReviewText("");
                }}
              >
                <Text style={styles.ratingCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.ratingSubmitButtonWrapper,
                  ratingValue === 0 && styles.ratingSubmitDisabled,
                ]}
                onPress={submitRating}
                disabled={ratingValue === 0}
              >
                <LinearGradient
                  colors={
                    ratingValue === 0
                      ? ["#C0A080", "#C0A080"]
                      : ["#8b5a2b", "#6A3C17", "#4b2608"]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.ratingSubmitButton}
                >
                  <Text style={styles.ratingSubmitText}>Submit</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* DELETE TRY-ON CONFIRM MODAL */}
      <Modal visible={deleteConfirmVisible} transparent animationType="fade">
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
            <Text style={styles.logoutModalTitle}>Delete Item</Text>
            <Text style={styles.logoutModalMessage}>
              Are you sure you want to delete this AI creation?
            </Text>
            <View style={styles.logoutModalButtons}>
              <TouchableOpacity
                style={styles.logoutCancelButton}
                onPress={() => {
                  setDeleteConfirmVisible(false);
                  setDeleteTryOnItem(null);
                }}
              >
                <Text style={styles.logoutCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.logoutConfirmButtonWrapper}
                onPress={deleteTryOnItemConfirm}
              >
                <LinearGradient
                  colors={["#dc2626", "#b91c1c"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.logoutConfirmButton}
                >
                  <Text style={styles.logoutConfirmText}>Delete</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* TRY-ON IMAGE MODAL */}
      <Modal visible={imageModalVisible} transparent animationType="fade">
        <View style={styles.imageModalOverlay}>
          <View style={styles.imageModalContent}>
            {selectedTryOn && (
              <>
                <TouchableOpacity
                  style={styles.imageModalClose}
                  onPress={() => setImageModalVisible(false)}
                >
                  <Ionicons name="close" size={28} color="#fff" />
                </TouchableOpacity>

                <Image
                  source={{ uri: selectedTryOn.imageUrl }}
                  style={styles.fullImage}
                  resizeMode="contain"
                />

                <View style={styles.imageModalFooter}>
                  <View style={styles.imageModalInfo}>
                    <Text style={styles.imageModalStyle}>
                      {selectedTryOn.style || "AI Makeup"}
                    </Text>
                    <Text style={styles.imageModalDate}>
                      {formatDate(selectedTryOn.createdAt)}
                    </Text>
                  </View>

                  <View style={styles.imageModalActions}>
                    <TouchableOpacity
                      style={styles.imageModalAction}
                      onPress={() => tryAgain(selectedTryOn)}
                    >
                      <Ionicons name="refresh" size={22} color="#fff" />
                      <Text style={styles.imageModalActionText}>Try Again</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.imageModalAction}
                      onPress={() => shareTryOnItem(selectedTryOn)}
                    >
                      <Ionicons name="share-outline" size={22} color="#fff" />
                      <Text style={styles.imageModalActionText}>Share</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.imageModalAction, styles.deleteAction]}
                      onPress={() => {
                        setImageModalVisible(false);
                        setDeleteTryOnItem(selectedTryOn);
                        setDeleteConfirmVisible(true);
                      }}
                    >
                      <Ionicons name="trash-outline" size={22} color="#fff" />
                      <Text style={styles.imageModalActionText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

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
  tabContainer: {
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
    gap: 8,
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
  content: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  section: {
    marginBottom: 25,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  sectionTitleContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#6A3C17",
  },
  sectionCount: {
    fontSize: 16,
    fontWeight: "600",
    color: "#8B6B4D",
    backgroundColor: "#fff",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 15,
    overflow: "hidden",
  },
  listContainer: {
    paddingBottom: 5,
  },
  card: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: "hidden",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardGradient: {
    padding: 15,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  stylistInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  stylistImage: {
    width: 45,
    height: 45,
    borderRadius: 23,
    borderWidth: 2,
    borderColor: "#6A3C17",
  },
  avatarContainer: {
    width: 45,
    height: 45,
    borderRadius: 23,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#F5EFE6",
  },
  stylistName: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6A3C17",
  },
  serviceName: {
    fontSize: 13,
    color: "#8B6B4D",
    marginTop: 2,
  },
  statusBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  upcomingBadge: {
    backgroundColor: "#4caf50",
  },
  completedBadge: {
    backgroundColor: "#8B6B4D",
  },
  statusText: {
    fontSize: 16,
  },
  cardDetails: {
    gap: 6,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    color: "#4a3a2a",
  },
  priceText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#6A3C17",
  },
  rateButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#6A3C17",
    marginTop: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  rateButtonText: {
    color: "#F5EFE6",
    fontSize: 12,
    fontWeight: "700",
  },
  upcomingIndicator: {
    position: "absolute",
    top: 15,
    right: 15,
  },
  pulseDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#4caf50",
  },
  // Try-On Styles
  tryOnGrid: {
    paddingBottom: 10,
  },
  tryOnRow: {
    justifyContent: "space-between",
    marginBottom: 12,
  },
  tryOnCard: {
    width: (SCREEN_WIDTH - 50) / 2,
    height: (SCREEN_WIDTH - 50) / 2,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#fff",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tryOnImage: {
    width: "100%",
    height: "100%",
  },
  tryOnOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 10,
    paddingTop: 30,
  },
  tryOnBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(106,60,23,0.9)",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginBottom: 6,
    gap: 4,
  },
  tryOnBadgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "600",
  },
  tryOnInfo: {
    gap: 2,
  },
  tryOnStyle: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "700",
    textShadowColor: "rgba(0,0,0,0.3)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  tryOnDate: {
    color: "#fff",
    fontSize: 10,
    opacity: 0.9,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
    backgroundColor: "#fff",
    borderRadius: 16,
    marginBottom: 10,
  },
  emptyIconContainer: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#F5EFE6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6A3C17",
    marginBottom: 5,
  },
  emptyText: {
    fontSize: 13,
    color: "#8B6B4D",
    textAlign: "center",
    paddingHorizontal: 20,
  },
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
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderRadius: 20,
    width: SCREEN_WIDTH - 40,
    padding: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 20,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#e0d6c8",
  },
  modalStylistImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: "#6A3C17",
    marginRight: 15,
  },
  modalAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  modalAvatarText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#F5EFE6",
  },
  modalTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: "700",
    color: "#6A3C17",
  },
  modalClose: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F5EFE6",
    justifyContent: "center",
    alignItems: "center",
  },
  modalBody: {
    gap: 15,
    marginBottom: 20,
  },
  modalDetailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  modalDetailText: {
    fontSize: 15,
    color: "#4a3a2a",
  },
  modalPriceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 5,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#e0d6c8",
  },
  modalPrice: {
    fontSize: 20,
    fontWeight: "800",
    color: "#6A3C17",
  },
  modalStatusBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 15,
  },
  modalUpcomingBadge: {
    backgroundColor: "#4caf50",
  },
  modalCompletedBadge: {
    backgroundColor: "#8B6B4D",
  },
  modalStatusText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  modalFooter: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  modalCancelButton: {
    flex: 1,
    backgroundColor: "#dc2626",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  modalRescheduleButton: {
    flex: 1,
    backgroundColor: "#8a5424",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
  },
  modalButtonText: {
    color: "#F5EFE6",
    fontSize: 14,
    fontWeight: "600",
  },
  // Rating Modal Styles
  ratingModalContent: {
    backgroundColor: "#fff",
    borderRadius: 24,
    width: SCREEN_WIDTH - 40,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  ratingModalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#6A3C17",
    marginBottom: 4,
  },
  ratingModalSubtitle: {
    fontSize: 14,
    color: "#8B6B4D",
    marginBottom: 20,
  },
  starsContainer: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
    gap: 8,
  },
  starIcon: {
    fontSize: 40,
    color: "#F4B942",
  },
  reviewInput: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#E0D6C8",
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: "#4a3a2a",
    textAlignVertical: "top",
    minHeight: 80,
    marginBottom: 20,
    backgroundColor: "#F9F5F0",
  },
  ratingModalButtons: {
    flexDirection: "row",
    gap: 12,
    width: "100%",
  },
  ratingCancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 30,
    backgroundColor: "#F0E8DF",
    alignItems: "center",
  },
  ratingCancelText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#8B6B4D",
  },
  ratingSubmitButtonWrapper: {
    flex: 1,
    borderRadius: 30,
    overflow: "hidden",
  },
  ratingSubmitButton: {
    paddingVertical: 12,
    alignItems: "center",
    width: "100%",
  },
  ratingSubmitDisabled: {
    opacity: 0.6,
  },
  ratingSubmitText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#F5EFE6",
  },
  // Image Modal Styles
  imageModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.9)",
    justifyContent: "center",
    alignItems: "center",
  },
  imageModalContent: {
    width: SCREEN_WIDTH,
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  imageModalClose: {
    position: "absolute",
    top: 50,
    right: 20,
    zIndex: 10,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  fullImage: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 1.2,
  },
  imageModalFooter: {
    position: "absolute",
    bottom: 30,
    left: 20,
    right: 20,
    backgroundColor: "rgba(0,0,0,0.7)",
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  imageModalInfo: {
    gap: 4,
  },
  imageModalStyle: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "700",
  },
  imageModalDate: {
    color: "#fff",
    fontSize: 14,
    opacity: 0.8,
  },
  imageModalActions: {
    flexDirection: "row",
    justifyContent: "space-around",
    gap: 10,
  },
  imageModalAction: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    gap: 6,
  },
  deleteAction: {
    backgroundColor: "rgba(220,38,38,0.8)",
  },
  imageModalActionText: {
    color: "#fff",
    fontSize: 12,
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
  // Logout/Cancel Modal Styles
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
