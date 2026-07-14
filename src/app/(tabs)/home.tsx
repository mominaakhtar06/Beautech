import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useRef, useState } from "react";
import {
  Animated,
  Image,
  ImageBackground,
  NativeScrollEvent,
  NativeSyntheticEvent,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function HomePage() {
  const servicesScrollRef = useRef<ScrollView>(null);
  const offersScrollRef = useRef<ScrollView>(null);

  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const [offerCanLeft, setOfferCanLeft] = useState(false);
  const [offerCanRight, setOfferCanRight] = useState(true);

  const fadeAnim1 = useRef(new Animated.Value(0)).current;
  const fadeAnim2 = useRef(new Animated.Value(0)).current;
  const fadeAnim3 = useRef(new Animated.Value(0)).current;
  const fadeAnim4 = useRef(new Animated.Value(0)).current;

  const startFadeIn = (anim: Animated.Value) => {
    Animated.timing(anim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  };

  const onServicesScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const offsetX = contentOffset.x;
    const maxScroll = contentSize.width - layoutMeasurement.width;
    setCanScrollLeft(offsetX > 5);
    setCanScrollRight(offsetX < maxScroll - 5);
  };

  const scrollLeft = () => {
    if (servicesScrollRef.current) {
      const currentScrollView = servicesScrollRef.current as any;
      const newX = Math.max(0, (currentScrollView._lastScrollX || 0) - 155);
      currentScrollView.scrollTo({ x: newX, animated: true });
      currentScrollView._lastScrollX = newX;
    }
  };

  const scrollRight = () => {
    if (servicesScrollRef.current) {
      const currentScrollView = servicesScrollRef.current as any;
      const maxScroll = currentScrollView._maxScrollX || 10000;
      const newX = Math.min(
        maxScroll,
        (currentScrollView._lastScrollX || 0) + 155,
      );
      currentScrollView.scrollTo({ x: newX, animated: true });
      currentScrollView._lastScrollX = newX;
    }
  };

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const offsetX = contentOffset.x;
    const maxScroll = contentSize.width - layoutMeasurement.width;

    if (servicesScrollRef.current) {
      const currentScrollView = servicesScrollRef.current as any;
      currentScrollView._lastScrollX = offsetX;
      currentScrollView._maxScrollX = maxScroll;
    }

    onServicesScroll(event);
  };

  // OFFER SCROLL HANDLING
  const onOfferScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const offsetX = contentOffset.x;
    const maxScroll = contentSize.width - layoutMeasurement.width;
    setOfferCanLeft(offsetX > 5);
    setOfferCanRight(offsetX < maxScroll - 5);
  };

  const offerLeft = () => {
    if (offersScrollRef.current) {
      const currentScrollView = offersScrollRef.current as any;
      const newX = Math.max(0, (currentScrollView._lastScrollX || 0) - 170);
      currentScrollView.scrollTo({ x: newX, animated: true });
      currentScrollView._lastScrollX = newX;
    }
  };

  const offerRight = () => {
    if (offersScrollRef.current) {
      const currentScrollView = offersScrollRef.current as any;
      const maxScroll = currentScrollView._maxScrollX || 10000;
      const newX = Math.min(
        maxScroll,
        (currentScrollView._lastScrollX || 0) + 170,
      );
      currentScrollView.scrollTo({ x: newX, animated: true });
      currentScrollView._lastScrollX = newX;
    }
  };

  const handleOfferScroll = (
    event: NativeSyntheticEvent<NativeScrollEvent>,
  ) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const offsetX = contentOffset.x;
    const maxScroll = contentSize.width - layoutMeasurement.width;

    if (offersScrollRef.current) {
      const currentScrollView = offersScrollRef.current as any;
      currentScrollView._lastScrollX = offsetX;
      currentScrollView._maxScrollX = maxScroll;
    }

    onOfferScroll(event);
  };

  return (
    <>
      <ScrollView style={styles.container}>
        {/* Hero Banner */}
        <ImageBackground
          source={require("../../assets/images/banner.png")}
          style={styles.hero}
          resizeMode="cover"
        >
          <View style={styles.heroOverlay} />
          <Text style={styles.heroTitle}>
            Experience Premium Beauty Services
          </Text>
          <Text style={styles.heroSubtitle}>
            Book Your Appointment with Expert Stylists Today!
          </Text>
          {/* Hero Button with Gradient */}
          <TouchableOpacity
            style={styles.heroButtonWrapper}
            onPress={() => router.push("/booknow")}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.heroButton}
            >
              <Text style={styles.heroButtonText}>Book Now</Text>
            </LinearGradient>
          </TouchableOpacity>
        </ImageBackground>

        {/* Our Services */}
        <Animated.Text
          style={[styles.sectionTitle, { opacity: fadeAnim1 }]}
          onLayout={() => startFadeIn(fadeAnim1)}
        >
          Our Services
        </Animated.Text>

        <View style={{ position: "relative" }}>
          <ScrollView
            ref={servicesScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.servicesScroll}
            onScroll={handleScroll}
            scrollEventThrottle={16}
          >
            {/* Cards with shadows */}
            <TouchableOpacity
              style={styles.serviceCard}
              onPress={() =>
                router.push(`../services?service=hair&title=Hair Cuts`)
              }
            >
              <Image
                source={require("../../assets/images/layer cut.jpg")}
                style={styles.serviceImage}
              />
              <Text style={styles.serviceTitle}>Hair Cuts</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.serviceCard}
              onPress={() =>
                router.push(`../services?service=makeup&title=Makeup`)
              }
            >
              <Image
                source={require("../../assets/images/makeup.png")}
                style={styles.serviceImage}
              />
              <Text style={styles.serviceTitle}>Makeup</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.serviceCard}
              onPress={() =>
                router.push(`../services?service=nail&title=Nail Art`)
              }
            >
              <Image
                source={require("../../assets/images/nailart.png")}
                style={styles.serviceImage}
              />
              <Text style={styles.serviceTitle}>Nail Art</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.serviceCard}
              onPress={() =>
                router.push(
                  `../services?service=hairstyling&title=Hair Styling`,
                )
              }
            >
              <Image
                source={require("../../assets/images/hairstyling.png")}
                style={styles.serviceImage}
              />
              <Text style={styles.serviceTitle}>Hair Styling</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.serviceCard}
              onPress={() =>
                router.push(`../services?service=facial&title=Facial`)
              }
            >
              <Image
                source={require("../../assets/images/facial.png")}
                style={styles.serviceImage}
              />
              <Text style={styles.serviceTitle}>Facial</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.serviceCard}
              onPress={() =>
                router.push(`../services?service=mehndi&title=Mehndi`)
              }
            >
              <Image
                source={require("../../assets/images/mehndi.jpg")}
                style={styles.serviceImage}
              />
              <Text style={styles.serviceTitle}>Mehndi</Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Scroll Arrows */}
          {canScrollLeft && (
            <TouchableOpacity
              onPress={scrollLeft}
              style={[styles.arrowButton, { left: 5 }]}
            >
              <Ionicons name="chevron-back" size={24} color="#6A3C17" />
            </TouchableOpacity>
          )}

          {canScrollRight && (
            <TouchableOpacity
              onPress={scrollRight}
              style={[styles.arrowButton, { right: 5 }]}
            >
              <Ionicons name="chevron-forward" size={24} color="#6A3C17" />
            </TouchableOpacity>
          )}
        </View>

        {/* Special Offers */}
        <Animated.Text
          style={[styles.sectionTitle, { opacity: fadeAnim2 }]}
          onLayout={() => startFadeIn(fadeAnim2)}
        >
          Special Offers and Discounts
        </Animated.Text>

        <View style={{ position: "relative" }}>
          <ScrollView
            ref={offersScrollRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.servicesScroll}
            onScroll={handleOfferScroll}
            scrollEventThrottle={16}
          >
            <View style={styles.offerCard}>
              <Image
                source={require("../../assets/images/haircut.jpg")}
                style={styles.offerImage}
              />
              <Text style={styles.offerTitle}>20% Off on Hair Cuts</Text>
              <Text style={styles.offerDescription}>
                Get a stylish new look with our expert haircuts.
              </Text>
            </View>

            <View style={styles.offerCard}>
              <Image
                source={require("../../assets/images/bridal makeup.jpg")}
                style={styles.offerImage}
              />
              <Text style={styles.offerTitle}>15% Off Bridal Makeup</Text>
              <Text style={styles.offerDescription}>
                Enjoy a special discount for your big day.
              </Text>
            </View>

            <View style={styles.offerCard}>
              <Image
                source={require("../../assets/images/nailart.png")}
                style={styles.offerImage}
              />
              <Text style={styles.offerTitle}>Complimentary Nail Art</Text>
              <Text style={styles.offerDescription}>
                Book a facial & get a nail art free.
              </Text>
            </View>

            <View style={styles.offerCard}>
              <Image
                source={require("../../assets/images/mehndi.jpg")}
                style={styles.offerImage}
              />
              <Text style={styles.offerTitle}>Mehndi Package Discount</Text>
              <Text style={styles.offerDescription}>
                Seasonal discount on mehndi packages.
              </Text>
            </View>
          </ScrollView>

          {offerCanLeft && (
            <TouchableOpacity
              onPress={offerLeft}
              style={[styles.arrowButton, { left: 5 }]}
            >
              <Ionicons name="chevron-back" size={24} color="#6A3C17" />
            </TouchableOpacity>
          )}

          {offerCanRight && (
            <TouchableOpacity
              onPress={offerRight}
              style={[styles.arrowButton, { right: 5 }]}
            >
              <Ionicons name="chevron-forward" size={24} color="#6A3C17" />
            </TouchableOpacity>
          )}
        </View>

        {/* Why Choose Us */}
        <Animated.Text
          style={[styles.sectionTitle, { opacity: fadeAnim3 }]}
          onLayout={() => startFadeIn(fadeAnim3)}
        >
          Why Choose Us?
        </Animated.Text>

        <View style={styles.whyChooseUsContainer}>
          <View style={styles.whyChooseUsPoints}>
            <View style={styles.pointItem}>
              <Ionicons name="checkmark-circle" size={24} color="#6A3C17" />
              <Text style={styles.pointText}>
                Experienced & Professional Stylists
              </Text>
            </View>
            <View style={styles.pointItem}>
              <Ionicons name="checkmark-circle" size={24} color="#6A3C17" />
              <Text style={styles.pointText}>
                Affordable Prices & Great Discounts
              </Text>
            </View>
            <View style={styles.pointItem}>
              <Ionicons name="checkmark-circle" size={24} color="#6A3C17" />
              <Text style={styles.pointText}>
                High Quality Products & Services
              </Text>
            </View>
            <View style={styles.pointItem}>
              <Ionicons name="checkmark-circle" size={24} color="#6A3C17" />
              <Text style={styles.pointText}>Friendly & Clean Environment</Text>
            </View>
          </View>
        </View>

        {/* Testimonials */}
        <Animated.Text
          style={[styles.sectionTitle, { opacity: fadeAnim4 }]}
          onLayout={() => startFadeIn(fadeAnim4)}
        >
          What Our Customers Say
        </Animated.Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.testimonialsScroll}
        >
          <View style={styles.testimonialCard}>
            <Image
              source={require("../../assets/images/avatar1.png")}
              style={styles.avatar}
            />
            <Text style={styles.testimonialName}>Sara</Text>
            <Text style={styles.testimonialReview}>
              "Amazing service! Highly recommend."
            </Text>
          </View>

          <View style={styles.testimonialCard}>
            <Image
              source={require("../../assets/images/avatar2.png")}
              style={styles.avatar}
            />
            <Text style={styles.testimonialName}>Fatima</Text>
            <Text style={styles.testimonialReview}>
              "Very professional and friendly staff."
            </Text>
          </View>

          <View style={styles.testimonialCard}>
            <Image
              source={require("../../assets/images/avatar2.png")}
              style={styles.avatar}
            />
            <Text style={styles.testimonialName}>Hina</Text>
            <Text style={styles.testimonialReview}>
              "Love the ambience and the results!"
            </Text>
          </View>
        </ScrollView>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Follow us on</Text>
          <View style={styles.socialIcons}>
            <Ionicons
              name="logo-instagram"
              size={28}
              color="#6A3C17"
              style={styles.socialIcon}
            />
            <Ionicons
              name="logo-facebook"
              size={28}
              color="#6A3C17"
              style={styles.socialIcon}
            />
            <MaterialCommunityIcons
              name="twitter"
              size={28}
              color="#6A3C17"
              style={styles.socialIcon}
            />
          </View>
          <Text style={styles.footerContact}>Contact: +92 300 1234567</Text>
          <Text style={styles.footerContact}>Email: info@beautech.com</Text>
        </View>
      </ScrollView>

      {/* AI Chat Button - Fixed at Bottom Right */}
      <TouchableOpacity
        style={styles.chatButton}
        onPress={() => router.push("/chatScreen")}
        activeOpacity={0.8}
      >
        <Ionicons name="chatbubble-ellipses" size={28} color="#fff" />
      </TouchableOpacity>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  hero: {
    height: 270,
    justifyContent: "center",
    alignItems: "center",
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  heroTitle: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "700",
    textAlign: "center",
  },
  heroSubtitle: {
    color: "#fff",
    fontSize: 16,
    marginTop: 30,
    textAlign: "center",
    marginHorizontal: 30,
  },
  heroButtonWrapper: {
    marginTop: 20,
    borderRadius: 25,
    overflow: "hidden",
  },
  heroButton: {
    paddingVertical: 12,
    paddingHorizontal: 30,
    alignItems: "center",
  },
  heroButtonText: {
    color: "#fff",
    fontWeight: "600",
    fontSize: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "700",
    marginLeft: 20,
    marginTop: 20,
    marginBottom: 10,
    color: "#6A3C17",
  },
  servicesScroll: {
    paddingLeft: 20,
  },
  serviceCard: {
    width: 140,
    height: 160,
    backgroundColor: "#fefdfb",
    borderRadius: 15,
    marginRight: 15,
    overflow: "hidden",
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },
  serviceImage: {
    width: "100%",
    height: 110,
  },
  serviceTitle: {
    fontSize: 16,
    fontWeight: "600",
    marginTop: 8,
    textAlign: "center",
    color: "#333",
  },
  offerCard: {
    width: 180,
    backgroundColor: "#F5EFE6",
    borderRadius: 15,
    marginRight: 15,
    marginTop: 10,
    padding: 15,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  offerImage: {
    width: "100%",
    height: 100,
    borderRadius: 10,
  },
  offerTitle: {
    marginTop: 10,
    fontWeight: "700",
    fontSize: 16,
    color: "#6A3C17",
  },
  offerDescription: {
    marginTop: 6,
    fontSize: 14,
    color: "#444",
  },
  whyChooseUsContainer: {
    marginTop: 3,
    marginHorizontal: 20,
    backgroundColor: "#F5EFE6",
    borderRadius: 15,
    padding: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  whyChooseUsPoints: {
    marginTop: 10,
  },
  pointItem: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  pointText: {
    marginLeft: 10,
    fontSize: 16,
    color: "#444",
  },
  testimonialsScroll: {
    paddingLeft: 20,
  },
  testimonialCard: {
    width: 180,
    backgroundColor: "#F5EFE6",
    borderRadius: 15,
    padding: 15,
    marginRight: 15,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    alignItems: "center",
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  testimonialName: {
    marginTop: 10,
    fontWeight: "700",
    fontSize: 16,
    color: "#6A3C17",
  },
  testimonialReview: {
    marginTop: 6,
    fontStyle: "italic",
    fontSize: 14,
    color: "#444",
    textAlign: "center",
  },
  footer: {
    marginTop: 30,
    marginBottom: 20,
    alignItems: "center",
  },
  footerText: {
    fontWeight: "700",
    fontSize: 16,
    color: "#6A3C17",
  },
  socialIcons: {
    flexDirection: "row",
    marginTop: 10,
    marginBottom: 5,
  },
  socialIcon: {
    marginHorizontal: 10,
  },
  footerContact: {
    fontSize: 13,
    color: "#666",
    marginVertical: 1,
  },
  arrowButton: {
    position: "absolute",
    top: "35%",
    backgroundColor: "rgba(255,255,255,0.95)",
    borderRadius: 20,
    padding: 6,
    elevation: 5,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 1 },
    zIndex: 20,
  },
  // AI Chat Button Style
  chatButton: {
    position: "absolute",
    bottom: 25,
    right: 20,
    backgroundColor: "#6A3C17",
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
    elevation: 8,
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    zIndex: 999,
  },
});
