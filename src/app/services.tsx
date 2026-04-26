import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  FlatList,
  Image,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { LinearGradient } from "expo-linear-gradient";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../fireBaseConfig";

type Service = {
  id: string;
  name: string;
  description: string;
  duration: string;
  price?: number;
  imageUrl?: string;
};

const windowWidth = Dimensions.get("window").width;
const CARD_MARGIN = 16;
const NUM_COLUMNS = 2;

const CARD_WIDTH =
  (windowWidth - CARD_MARGIN * (NUM_COLUMNS + 1)) / NUM_COLUMNS;

/////////////////////////
// Animated Background
/////////////////////////

const AnimatedBackground = () => {
  const bgCircleLargeX = useRef(new Animated.Value(0)).current;
  const bgCircleLargeY = useRef(new Animated.Value(0)).current;
  const bgCircleSmallX = useRef(new Animated.Value(0)).current;
  const bgCircleSmallY = useRef(new Animated.Value(0)).current;
  const bgTriangleX = useRef(new Animated.Value(0)).current;
  const bgTriangleY = useRef(new Animated.Value(0)).current;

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

  useEffect(() => {
    animateOscillation(bgCircleLargeX, bgCircleLargeY, 50, -50, 7000);
    animateOscillation(bgCircleSmallX, bgCircleSmallY, -60, 60, 9000, 1000);
    animateOscillation(bgTriangleX, bgTriangleY, 40, 40, 8000, 500);
  }, []);

  return (
    <>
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
              { translateX: bgCircleSmallX },
              { translateY: bgCircleSmallY },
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
    </>
  );
};

/////////////////////////
// Main Screen
/////////////////////////

export default function ServicesScreen() {
  const router = useRouter();

  const params = useLocalSearchParams();
  const service = params.service as string;
  const title = params.title as string;

  const [services, setServices] = useState<Service[]>([]);

  const fetchServices = async () => {
    try {
      if (!service) return;

      const q = query(
        collection(db, "subServices"),
        where("serviceId", "==", service),
      );

      const snapshot = await getDocs(q);

      const data = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Service[];

      setServices(data);
    } catch (error) {
      console.log("Error fetching services:", error);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [service]);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#6A3C17" />

      <AnimatedBackground />

      {/* Header with Gradient and Back Button */}
      <LinearGradient
        colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.headerContainer}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.push("/home")}
          activeOpacity={0.7}
        >
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.header}>{title} Services</Text>
          <Text style={styles.subHeader}>
            Choose your style and book your appointment now!
          </Text>
        </View>
        <View style={styles.headerPlaceholder} />
      </LinearGradient>

      <FlatList
        data={services}
        keyExtractor={(item) => item.id}
        numColumns={NUM_COLUMNS}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <View style={styles.cardWrapper}>
            <Image
              source={
                item.imageUrl
                  ? { uri: item.imageUrl }
                  : require("../assets/images/makeup.png")
              }
              style={styles.cardImage}
              resizeMode="cover"
            />

            <View style={styles.cardContent}>
              <Text numberOfLines={1} style={styles.cardTitle}>
                {item.name}
              </Text>

              <Text style={styles.cardDetails}>{item.description}</Text>

              <Text style={styles.cardDetails}>Duration: {item.duration}</Text>

              {item.price ? (
                <Text style={styles.priceText}>Price: Rs {item.price}</Text>
              ) : null}

              {/* Book Button with Gradient */}
              <TouchableOpacity
                style={styles.bookBtnWrapper}
                onPress={() =>
                  router.push({
                    pathname: "/booknow",
                    params: {
                      service: item.name,
                      price: item.price?.toString() || "0",
                      serviceId: item.id,
                    },
                  })
                }
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.bookBtn}
                >
                  <Text style={styles.bookBtnText}>Book Now</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

/////////////////////////
// Styles
/////////////////////////

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#FFF9F4",
  },

  headerContainer: {
    paddingHorizontal: 20,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    marginBottom: 12,
    marginTop: 25,
    paddingVertical: 20,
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

  header: {
    color: "#fff",
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
  },

  subHeader: {
    color: "#FFD8B0",
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
    marginTop: 6,
    fontStyle: "italic",
  },

  listContainer: {
    paddingHorizontal: CARD_MARGIN,
    paddingBottom: 30,
  },

  cardWrapper: {
    width: CARD_WIDTH,
    marginBottom: CARD_MARGIN,
    marginRight: CARD_MARGIN,
    borderRadius: 20,
    backgroundColor: "#FFF",
    overflow: "hidden",
    elevation: 10,
  },

  cardImage: {
    width: "100%",
    height: 140,
  },

  cardContent: {
    padding: 14,
  },

  cardTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#4B2E05",
    marginBottom: 6,
  },

  cardDetails: {
    fontSize: 14,
    color: "#7a5a32",
    marginBottom: 4,
  },

  priceText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#6A3C17",
    marginTop: 4,
    marginBottom: 8,
  },

  bookBtnWrapper: {
    marginTop: 14,
    borderRadius: 30,
    overflow: "hidden",
  },

  bookBtn: {
    paddingVertical: 12,
    alignItems: "center",
  },

  bookBtnText: {
    color: "#fff",
    fontWeight: "900",
    fontSize: 16,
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
});
