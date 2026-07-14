import { useLocalSearchParams, useRouter } from "expo-router";
import {
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
} from "firebase/firestore";

import React, { useEffect, useRef, useState } from "react";

import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import emailjs from "@emailjs/browser";
import { useStripe } from "@stripe/stripe-react-native";
import { LinearGradient } from "expo-linear-gradient";
import ConfettiCannon from "react-native-confetti-cannon";
import { auth, db } from "../fireBaseConfig";

const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get("window");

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

interface Slot {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  isBooked: boolean;
}

interface Stylist {
  id: string;
  name: string;
  specialty: string;
  bio?: string;
  profileImage?: string | null;
  availableSlots?: Slot[];
  rating?: string;
  email?: string;
}

export default function BookNowScreen() {
  const router = useRouter();
  const params = useLocalSearchParams();
  const service = (params.service as string) || "";
  const servicePrice = parseInt(params.price as string) || 0;
  const serviceId = params.serviceId as string;

  const { initPaymentSheet, presentPaymentSheet } = useStripe();

  const [stylists, setStylists] = useState<Stylist[]>([]);
  const [loading, setLoading] = useState(true);
  const [ratingsMap, setRatingsMap] = useState<{ [key: string]: string }>({});

  const [sheetVisible, setSheetVisible] = useState(false);
  const [selectedStylist, setSelectedStylist] = useState<Stylist | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });

  // Confetti and success state
  const [showConfetti, setShowConfetti] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [bookingDetails, setBookingDetails] = useState<{
    stylistName: string;
    stylistEmail: string;
    date: string;
    time: string;
  } | null>(null);

  const sheetAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // background animations
  const bgCircleLargeX = useRef(new Animated.Value(0)).current;
  const bgCircleLargeY = useRef(new Animated.Value(0)).current;
  const bgCircleSmallX = useRef(new Animated.Value(0)).current;
  const bgCircleSmallY = useRef(new Animated.Value(0)).current;
  const bgTriangleX = useRef(new Animated.Value(0)).current;
  const bgTriangleY = useRef(new Animated.Value(0)).current;
  const bgCircleLargerX = useRef(new Animated.Value(0)).current;
  const bgCircleLargerY = useRef(new Animated.Value(0)).current;

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  // ✅ STEP 3: Email send function
  const sendEmails = async (
    customerEmail: string,
    customerName: string,
    stylistName: string,
    stylistEmail: string,
    date: string,
    time: string,
    price: number,
    serviceName: string,
  ) => {
    try {
      // CUSTOMER EMAIL
      await emailjs.send(
        "service_otewljb", // Replace with your EmailJS Service ID
        "template_i22vk4n", // Replace with your Customer Template ID
        {
          customer_email: customerEmail,
          customer_name: customerName,
          stylist_name: stylistName,
          service: serviceName,
          date: date,
          time: time,
          price: price,
          booking_id: Math.floor(Math.random() * 100000),
        },
        "mFXKxfzyh-IQY3Kjm", // Replace with your EmailJS Public Key
      );

      // STYLIST EMAIL
      await emailjs.send(
        "service_otewljb", // Replace with your EmailJS Service ID
        "template_w5dpggh", // Replace with your Stylist Template ID
        {
          stylist_name: stylistName,
          stylist_email: stylistEmail,
          customer_name: customerName,
          customer_email: customerEmail,
          service: serviceName,
          date: date,
          time: time,
          price: price,
        },
        "mFXKxfzyh-IQY3Kjm", // Replace with your EmailJS Public Key
      );

      console.log("Emails sent successfully");
      return true;
    } catch (error) {
      console.log("Email error:", error);
      return false;
    }
  };

  const normalizeService = (name: string) => {
    const s = name.toLowerCase();
    if (s.includes("hair")) return "hairstyling";
    if (s.includes("makeup")) return "makeup";
    if (s.includes("nail")) return "nailart";
    if (s.includes("facial")) return "facial";
    if (s.includes("mehndi")) return "mehndi";
    return s;
  };

  function animateOscillation(
    animatedX: Animated.Value,
    animatedY: Animated.Value,
    offsetX: number = 20,
    offsetY: number = 20,
    duration: number = 4000,
    delay: number = 0,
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

  const fetchRatings = async (stylistId: string) => {
    const q = query(
      collection(db, "ratings"),
      where("stylistId", "==", stylistId),
    );

    const snap = await getDocs(q);

    let total = 0;

    snap.forEach((doc) => {
      total += doc.data().rating;
    });

    return snap.size > 0 ? (total / snap.size).toFixed(1) : "0.0";
  };

  useEffect(() => {
    fetchStylists();

    animateOscillation(bgCircleLargeX, bgCircleLargeY, 50, -50, 7000);
    animateOscillation(bgCircleSmallX, bgCircleSmallY, -60, 60, 9000, 1000);
    animateOscillation(bgTriangleX, bgTriangleY, 40, 40, 8000, 500);
    animateOscillation(bgCircleLargerX, bgCircleLargerY, 30, 30, 8500);
  }, [service]);

  const fetchStylists = async () => {
    setLoading(true);

    try {
      const specialty = normalizeService(service);

      const q = query(
        collection(db, "users"),
        where("role", "==", "stylist"),
        where("specialty", "==", specialty),
      );

      const snapshot = await getDocs(q);

      const results: Stylist[] = [];

      for (const d of snapshot.docs) {
        const data = d.data();

        const stylist: Stylist = {
          id: d.id,
          name: data.name || data.fullName || "Stylist",
          specialty: data.specialty,
          bio: data.bio || "",
          profileImage: data.profileImage || null,
          email: data.email || "",
        };

        const avgRating = await fetchRatings(stylist.id);
        stylist.rating = avgRating;

        const slotsRef = collection(db, "stylists", stylist.id, "slots");
        const slotsQuery = query(slotsRef, where("isBooked", "==", false));

        const slotsSnap = await getDocs(slotsQuery);

        stylist.availableSlots = slotsSnap.docs.map(
          (s) => ({ id: s.id, ...s.data() }) as Slot,
        );

        results.push(stylist);
      }

      setStylists(results);
    } catch (error) {
      showAlert("error", "Error", "Failed to load stylists");
    }

    setLoading(false);
  };

  const openSheet = (stylist: Stylist) => {
    setSelectedStylist(stylist);
    setSelectedSlot(null);
    setSheetVisible(true);

    Animated.timing(sheetAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const closeSheet = () => {
    Animated.timing(sheetAnim, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      setSheetVisible(false);
    });
  };

  const closeSuccessOverlay = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setBookingSuccess(false);
      setShowConfetti(false);
      setBookingDetails(null);
      closeSheet();
      fetchStylists();
    });
  };

  const fetchPaymentIntent = async () => {
    try {
      const response = await fetch(
        "http://192.168.126.82:3000/create-payment-intent",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            amount: servicePrice * 100,
          }),
        },
      );

      const { clientSecret } = await response.json();
      return clientSecret;
    } catch (error) {
      throw new Error("Failed to fetch payment intent");
    }
  };

  const openPaymentSheet = async () => {
    if (!selectedSlot) {
      showAlert("warning", "Select Slot", "Please select a time slot first");
      return;
    }

    try {
      const clientSecret = await fetchPaymentIntent();

      const { error } = await initPaymentSheet({
        merchantDisplayName: "Beautify AI",
        paymentIntentClientSecret: clientSecret,
        appearance: {
          colors: {
            primary: "#6A3C17",
          },
        },
      });

      if (error) {
        showAlert("error", "Payment Error", error.message);
        return;
      }

      const { error: paymentError } = await presentPaymentSheet();

      if (paymentError) {
        showAlert("error", "Payment Failed", paymentError.message);
        return;
      }

      await onBook();
    } catch (error) {
      showAlert("error", "Payment Error", "Something went wrong with payment");
    }
  };

  // Updated onBook function with email integration
  const onBook = async () => {
    if (!selectedStylist || !selectedSlot) {
      showAlert("error", "Error", "Select a slot first");
      return;
    }

    try {
      const user = auth.currentUser;

      if (!user) {
        showAlert("error", "Error", "User not logged in");
        return;
      }

      const slotRef = doc(
        db,
        "stylists",
        selectedStylist.id,
        "slots",
        selectedSlot.id,
      );

      await updateDoc(slotRef, {
        isBooked: true,
        customerId: user.uid,
        stylistId: selectedStylist.id,
        customerName: user.displayName || "",
        customerEmail: user.email || "",
        serviceName: service,
        serviceId: serviceId,
        servicePrice: servicePrice,
        bookingDate: new Date().toISOString(),
      });

      const formattedDate = formatDate(selectedSlot.date);
      const formattedTime = `${selectedSlot.startTime} - ${selectedSlot.endTime}`;
      const customerName =
        user.displayName || user.email?.split("@")[0] || "Customer";
      const customerEmail = user.email || "";
      const stylistName = selectedStylist.name;
      const stylistEmail = selectedStylist.email || "";

      // ✅ STEP 4: Send emails after successful booking
      await sendEmails(
        customerEmail,
        customerName,
        stylistName,
        stylistEmail,
        formattedDate,
        formattedTime,
        servicePrice,
        service,
      );

      setBookingDetails({
        stylistName: selectedStylist.name,
        stylistEmail: selectedStylist.email || "",
        date: formattedDate,
        time: formattedTime,
      });

      setBookingSuccess(true);
      setShowConfetti(true);

      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }).start();
    } catch (error) {
      console.error("Booking error:", error);
      showAlert("error", "Booking Failed", "Booking failed. Please try again.");
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const renderStylist = ({ item }: { item: Stylist }) => {
    const hasSlots = item.availableSlots && item.availableSlots.length > 0;

    return (
      <TouchableOpacity
        style={[styles.card, !hasSlots && styles.disabledCard]}
        onPress={() => hasSlots && openSheet(item)}
        disabled={!hasSlots}
        activeOpacity={0.7}
      >
        {item.profileImage ? (
          <Image source={{ uri: item.profileImage }} style={styles.image} />
        ) : (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {item.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
        )}

        <View style={styles.cardContent}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{item.name}</Text>
            <View style={styles.ratingContainer}>
              <Text style={styles.ratingText}>⭐ {item.rating || "0.0"}</Text>
            </View>
          </View>
          <View style={styles.specialtyBadge}>
            <Text style={styles.specialty}>{item.specialty}</Text>
          </View>

          <View style={styles.slotInfoContainer}>
            <View style={styles.slotIcon}>
              <Text>📅</Text>
            </View>
            <Text style={[styles.slots, !hasSlots && styles.noSlots]}>
              {hasSlots
                ? `${item.availableSlots?.length} Slot${item.availableSlots?.length !== 1 ? "s" : ""} Available`
                : "No Slots Available"}
            </Text>
          </View>
        </View>

        {hasSlots && (
          <View style={styles.arrowIcon}>
            <Text style={styles.arrowText}>→</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#6A3C17" />

      {/* Confetti Animation */}
      {showConfetti && (
        <ConfettiCannon
          count={150}
          origin={{ x: SCREEN_WIDTH / 2, y: 0 }}
          autoStart={true}
          fadeOut={true}
          colors={["#6A3C17", "#8B5A2B", "#B38A66", "#FFD8B0", "#E3C68A"]}
        />
      )}

      {/* Success Overlay with Booking Details and OK Button */}
      {bookingSuccess && bookingDetails && (
        <Animated.View style={[styles.successOverlay, { opacity: fadeAnim }]}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <Text style={styles.successIconText}>✓</Text>
            </View>
            <Text style={styles.successTitle}>Booking Confirmed!</Text>

            <View style={styles.bookingDetailsCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Stylist:</Text>
                <Text style={styles.detailValue}>
                  {bookingDetails.stylistName}
                </Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Date:</Text>
                <Text style={styles.detailValue}>{bookingDetails.date}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Time:</Text>
                <Text style={styles.detailValue}>{bookingDetails.time}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Service:</Text>
                <Text style={styles.detailValue}>{service}</Text>
              </View>
            </View>

            <Text style={styles.successMessage}>
              A confirmation email has been sent to your email address!
            </Text>

            <TouchableOpacity
              style={styles.okButton}
              onPress={closeSuccessOverlay}
              activeOpacity={0.8}
            >
              <Text style={styles.okButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      )}

      {/* Animated Background - Skin Colors */}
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

      {/* Header with Gradient and Simple Back Icon */}
      <LinearGradient
        colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.header}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push("/services")}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>Choose Your Stylist</Text>
          <View style={styles.priceBadge}>
            <Text style={styles.headerSubtitle}>
              {service} • Rs {servicePrice}
            </Text>
          </View>
        </View>
        <View style={styles.headerPlaceholder} />
      </LinearGradient>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#6A3C17" />
        </View>
      ) : stylists.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No stylists available for this service
          </Text>
        </View>
      ) : (
        <FlatList
          data={stylists}
          keyExtractor={(item) => item.id}
          renderItem={renderStylist}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Full Screen Payment Modal */}
      <Modal transparent visible={sheetVisible} animationType="slide">
        <View style={styles.fullScreenModal}>
          {/* Header with close button - Same as back button style */}
          <LinearGradient
            colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.modalHeader}
          >
            <TouchableOpacity
              onPress={closeSheet}
              style={styles.modalCloseButton}
            >
              <Text style={styles.modalCloseText}>←</Text>
            </TouchableOpacity>
            <Text style={styles.modalHeaderTitle}>Book Your Appointment</Text>
            <View style={styles.modalPlaceholder} />
          </LinearGradient>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalContent}
          >
            {selectedStylist && (
              <>
                {/* Stylist Info Card - Skin tone background */}
                <View style={styles.stylistInfoCard}>
                  <View style={styles.stylistInfoLeft}>
                    {selectedStylist.profileImage ? (
                      <Image
                        source={{ uri: selectedStylist.profileImage }}
                        style={styles.modalStylistImage}
                      />
                    ) : (
                      <View style={styles.modalStylistAvatar}>
                        <Text style={styles.modalAvatarText}>
                          {selectedStylist.name.slice(0, 2).toUpperCase()}
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={styles.stylistInfoRight}>
                    <View style={styles.modalNameRatingRow}>
                      <Text style={styles.modalStylistName}>
                        {selectedStylist.name}
                      </Text>
                      <View style={styles.modalRatingContainer}>
                        <Text style={styles.modalRatingText}>
                          ⭐ {selectedStylist.rating || "0.0"}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.modalSpecialtyBadge}>
                      <Text style={styles.modalSpecialty}>
                        {selectedStylist.specialty}
                      </Text>
                    </View>
                    {selectedStylist.bio && (
                      <Text style={styles.modalBio} numberOfLines={2}>
                        {selectedStylist.bio}
                      </Text>
                    )}
                  </View>
                </View>

                {/* Service Info Card - Skin tone background */}
                <View style={styles.serviceInfoCard}>
                  <Text style={styles.serviceInfoTitle}>Service Details</Text>
                  <View style={styles.serviceInfoRow}>
                    <Text style={styles.serviceInfoLabel}>Service:</Text>
                    <Text style={styles.serviceInfoValue}>{service}</Text>
                  </View>
                  <View style={styles.serviceInfoRow}>
                    <Text style={styles.serviceInfoLabel}>Price:</Text>
                    <Text style={styles.serviceInfoPrice}>
                      Rs {servicePrice}
                    </Text>
                  </View>
                </View>

                {/* Time Slots Section */}
                <Text style={styles.slotsTitle}>Select Time Slot</Text>

                {selectedStylist.availableSlots?.length === 0 ? (
                  <View style={styles.noSlotsCard}>
                    <Text style={styles.noSlotsIcon}>⏰</Text>
                    <Text style={styles.noSlotsText}>No slots available</Text>
                  </View>
                ) : (
                  selectedStylist.availableSlots?.map((slot) => {
                    const selected = selectedSlot?.id === slot.id;

                    return (
                      <TouchableOpacity
                        key={slot.id}
                        style={[styles.slot, selected && styles.selectedSlot]}
                        onPress={() => setSelectedSlot(slot)}
                        activeOpacity={0.7}
                      >
                        <View style={styles.slotLeft}>
                          <View
                            style={[
                              styles.slotDateBadge,
                              selected && styles.selectedSlotDateBadge,
                            ]}
                          >
                            <Text
                              style={[
                                styles.slotDateDay,
                                selected && styles.selectedSlotText,
                              ]}
                            >
                              {new Date(slot.date).getDate()}
                            </Text>
                            <Text
                              style={[
                                styles.slotDateMonth,
                                selected && styles.selectedSlotText,
                              ]}
                            >
                              {new Date(slot.date).toLocaleString("default", {
                                month: "short",
                              })}
                            </Text>
                          </View>
                          <View style={styles.slotTimeInfo}>
                            <Text
                              style={[
                                styles.slotDay,
                                selected && styles.selectedSlotText,
                              ]}
                            >
                              {formatDate(slot.date)}
                            </Text>
                            <Text
                              style={[
                                styles.slotTime,
                                selected && styles.selectedSlotText,
                              ]}
                            >
                              {slot.startTime} - {slot.endTime}
                            </Text>
                          </View>
                        </View>
                        {selected && (
                          <View style={styles.selectedCheck}>
                            <Text style={styles.selectedCheckText}>✓</Text>
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })
                )}

                {/* Payment Card - White Theme */}
                <View style={styles.paymentCard}>
                  <Text style={styles.paymentCardTitle}>Payment Summary</Text>

                  <View style={styles.priceBreakdown}>
                    <View style={styles.priceRow}>
                      <Text style={styles.priceLabel}>Service Charge</Text>
                      <Text style={styles.priceValue}>Rs {servicePrice}</Text>
                    </View>
                    <View style={styles.priceRow}>
                      <Text style={styles.priceLabel}>Tax</Text>
                      <Text style={styles.priceValue}>Rs 0</Text>
                    </View>
                    <View style={styles.divider} />
                    <View style={styles.totalRow}>
                      <Text style={styles.totalLabel}>Total Amount</Text>
                      <Text style={styles.totalValue}>Rs {servicePrice}</Text>
                    </View>
                  </View>

                  {/* Book Button with Gradient */}
                  <TouchableOpacity
                    style={[
                      styles.bookBtnWrapper,
                      !selectedSlot && styles.bookBtnDisabled,
                    ]}
                    onPress={openPaymentSheet}
                    activeOpacity={0.8}
                    disabled={!selectedSlot}
                  >
                    <LinearGradient
                      colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.bookBtn}
                    >
                      <Text style={styles.bookBtnText}>
                        {selectedSlot
                          ? "Pay & Book Now"
                          : "Select a Slot First"}
                      </Text>
                      <Text style={styles.bookBtnText}>
                        {selectedSlot
                          ? "Cash on Payment"
                          : "Select a Slot First"}
                      </Text>
                      {selectedSlot && (
                        <Text style={styles.bookBtnSubtext}>
                          Pay Rs {servicePrice} via Stripe
                        </Text>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>

                  <Text style={styles.secureNote}>
                    🔒 Your payment information is secure
                  </Text>
                </View>

                <View style={styles.bottomSpace} />
              </>
            )}
          </ScrollView>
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
    backgroundColor: "#FFF9F4",
  },

  // Success Overlay Styles
  successOverlay: {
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

  successCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 30,
    alignItems: "center",
    width: "85%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 20,
  },

  successIcon: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 15,
  },

  successIconText: {
    color: "#fff",
    fontSize: 40,
    fontWeight: "bold",
  },

  successTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#4B2E05",
    marginBottom: 15,
    textAlign: "center",
  },

  bookingDetailsCard: {
    backgroundColor: "#FFF9F4",
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  detailRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  detailLabel: {
    fontSize: 14,
    color: "#8B5A2B",
    fontWeight: "600",
  },

  detailValue: {
    fontSize: 14,
    color: "#4B2E05",
    fontWeight: "700",
  },

  successMessage: {
    fontSize: 14,
    color: "#8B5A2B",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },

  okButton: {
    backgroundColor: "#6A3C17",
    paddingHorizontal: 40,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },

  okButtonText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "900",
  },

  // Header with Gradient
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    zIndex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },

  backButton: {
    padding: 5,
  },

  backButtonText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
  },

  headerTextContainer: {
    flex: 1,
    alignItems: "center",
  },

  headerPlaceholder: {
    width: 30,
  },

  headerTitle: {
    color: "#fff",
    fontSize: 20,
    fontWeight: "900",
    marginBottom: 8,
  },

  priceBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: "center",
  },

  headerSubtitle: {
    color: "#FFD8B0",
    fontSize: 14,
    fontWeight: "600",
  },

  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },

  emptyText: {
    fontSize: 16,
    color: "#8B5A2B",
    textAlign: "center",
  },

  listContainer: {
    padding: 14,
    paddingBottom: 30,
  },

  card: {
    flexDirection: "row",
    backgroundColor: "#fff",
    marginBottom: 14,
    padding: 14,
    borderRadius: 16,
    alignItems: "center",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    borderWidth: 1,
    borderColor: "#FFE4D0",
  },

  disabledCard: {
    opacity: 0.6,
  },

  image: {
    width: 70,
    height: 90,
    borderRadius: 12,
    marginRight: 14,
  },

  avatar: {
    width: 70,
    height: 90,
    borderRadius: 12,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },

  avatarText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 24,
  },

  cardContent: {
    flex: 1,
  },

  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },

  name: {
    fontWeight: "800",
    fontSize: 18,
    color: "#4B2E05",
  },

  ratingContainer: {
    backgroundColor: "#FFF9F4",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  ratingText: {
    fontSize: 12,
    color: "#6A3C17",
    fontWeight: "600",
  },

  specialtyBadge: {
    backgroundColor: "#FFF9F4",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 6,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  specialty: {
    fontSize: 12,
    color: "#8B5A2B",
    fontWeight: "600",
    textTransform: "capitalize",
  },

  slotInfoContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },

  slotIcon: {
    marginRight: 6,
  },

  slots: {
    fontSize: 13,
    color: "#6A3C17",
    fontWeight: "600",
  },

  noSlots: {
    color: "#999",
  },

  arrowIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "#FFF9F4",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  arrowText: {
    color: "#6A3C17",
    fontSize: 16,
    fontWeight: "bold",
  },

  fullScreenModal: {
    flex: 1,
    backgroundColor: "#fff",
  },

  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },

  modalCloseButton: {
    padding: 5,
  },

  modalCloseText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
  },

  modalHeaderTitle: {
    color: "#fff",
    fontSize: 20,
    marginBottom: 20,
    fontWeight: "900",
  },

  modalPlaceholder: {
    width: 30,
  },

  modalContent: {
    padding: 20,
  },

  stylistInfoCard: {
    flexDirection: "row",
    backgroundColor: "#FFF9F4",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  stylistInfoLeft: {
    marginRight: 16,
  },

  modalStylistImage: {
    width: 80,
    height: 100,
    borderRadius: 12,
  },

  modalStylistAvatar: {
    width: 80,
    height: 100,
    borderRadius: 12,
    backgroundColor: "#6A3C17",
    justifyContent: "center",
    alignItems: "center",
  },

  modalAvatarText: {
    color: "#fff",
    fontSize: 28,
    fontWeight: "bold",
  },

  stylistInfoRight: {
    flex: 1,
    justifyContent: "center",
  },

  modalNameRatingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
    flexWrap: "wrap",
  },

  modalStylistName: {
    fontSize: 20,
    fontWeight: "900",
    color: "#4B2E05",
  },

  modalRatingContainer: {
    backgroundColor: "#FFF9F4",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  modalRatingText: {
    fontSize: 12,
    color: "#6A3C17",
    fontWeight: "600",
  },

  modalSpecialtyBadge: {
    backgroundColor: "#FFF9F4",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  modalSpecialty: {
    fontSize: 13,
    color: "#8B5A2B",
    fontWeight: "600",
    textTransform: "capitalize",
  },

  modalBio: {
    fontSize: 13,
    color: "#666",
    lineHeight: 18,
  },

  serviceInfoCard: {
    backgroundColor: "#FFF9F4",
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  serviceInfoTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#4B2E05",
    marginBottom: 12,
  },

  serviceInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  serviceInfoLabel: {
    fontSize: 14,
    color: "#8B5A2B",
  },

  serviceInfoValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B2E05",
  },

  serviceInfoPrice: {
    fontSize: 16,
    fontWeight: "900",
    color: "#6A3C17",
  },

  slotsTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#4B2E05",
    marginBottom: 15,
  },

  slot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
    borderRadius: 14,
    backgroundColor: "#FFF9F4",
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  selectedSlot: {
    backgroundColor: "#6A3C17",
    borderColor: "#6A3C17",
  },

  slotLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },

  slotDateBadge: {
    width: 50,
    height: 50,
    borderRadius: 10,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
    borderWidth: 1,
    borderColor: "#FFD8B0",
  },

  selectedSlotDateBadge: {
    backgroundColor: "#8B5A2B",
    borderColor: "#8B5A2B",
  },

  slotDateDay: {
    fontSize: 16,
    fontWeight: "900",
    color: "#4B2E05",
  },

  slotDateMonth: {
    fontSize: 11,
    color: "#8B5A2B",
    fontWeight: "600",
  },

  slotTimeInfo: {
    flex: 1,
  },

  slotDay: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B2E05",
    marginBottom: 2,
  },

  slotTime: {
    fontSize: 13,
    color: "#8B5A2B",
  },

  selectedSlotText: {
    color: "#fff",
  },

  selectedCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },

  selectedCheckText: {
    color: "#6A3C17",
    fontSize: 14,
    fontWeight: "bold",
  },

  noSlotsCard: {
    padding: 30,
    alignItems: "center",
    backgroundColor: "#FFF9F4",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#FFD8B0",
    borderStyle: "dashed",
  },

  noSlotsIcon: {
    fontSize: 40,
    marginBottom: 10,
  },

  noSlotsText: {
    fontSize: 16,
    color: "#8B5A2B",
    textAlign: "center",
  },

  paymentCard: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 20,
    marginTop: 20,
    borderWidth: 1,
    borderColor: "#FFD8B0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 3,
  },

  paymentCardTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#4B2E05",
    marginBottom: 15,
  },

  priceBreakdown: {
    marginBottom: 20,
  },

  priceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },

  priceLabel: {
    fontSize: 14,
    color: "#8B5A2B",
  },

  priceValue: {
    fontSize: 14,
    fontWeight: "600",
    color: "#4B2E05",
  },

  divider: {
    height: 1,
    backgroundColor: "#FFD8B0",
    marginVertical: 12,
  },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  totalLabel: {
    fontSize: 16,
    fontWeight: "700",
    color: "#4B2E05",
  },

  totalValue: {
    fontSize: 22,
    fontWeight: "900",
    color: "#6A3C17",
  },

  bookBtnWrapper: {
    borderRadius: 14,
    overflow: "hidden",
    marginBottom: 12,
  },

  bookBtn: {
    padding: 16,
    alignItems: "center",
  },

  bookBtnDisabled: {
    opacity: 0.5,
  },

  bookBtnText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 16,
    marginBottom: 4,
  },

  bookBtnSubtext: {
    color: "#FFD8B0",
    fontSize: 12,
    fontWeight: "500",
  },

  secureNote: {
    fontSize: 12,
    color: "#8B5A2B",
    textAlign: "center",
  },

  bottomSpace: {
    height: 30,
  },

  bgCircleLarge: {
    position: "absolute",
    top: 0,
    left: -100,
    width: 280,
    height: 280,
    backgroundColor: "#B38A66",
    borderRadius: 140,
    opacity: 0.25,
    zIndex: 0,
  },

  bgCircleLarger: {
    position: "absolute",
    top: "50%",
    left: 0,
    width: 200,
    height: 200,
    backgroundColor: "#E3C68A",
    borderRadius: 140,
    opacity: 0.25,
    transform: [{ translateY: -140 }],
  },

  bgCircleSmall: {
    position: "absolute",
    top: 200,
    right: -60,
    width: 140,
    height: 140,
    backgroundColor: "#F4D29A",
    borderRadius: 70,
    opacity: 0.3,
  },

  bgTriangle: {
    position: "absolute",
    bottom: 0,
    right: 30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#956C4F",
    opacity: 0.22,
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
