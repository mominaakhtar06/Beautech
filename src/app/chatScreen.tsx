import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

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

  React.useEffect(() => {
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
      default:
        return { emoji: "ℹ", color: "#6A3C17", bgColor: "#6A3C1720" };
    }
  };

  const icon = getIcon();

  return (
    <Modal transparent visible={visible} animationType="none">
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

export default function ChatScreen() {
  const [messages, setMessages] = useState<any[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [alertConfig, setAlertConfig] = useState({
    visible: false,
    type: "info" as "success" | "error" | "warning" | "info",
    title: "",
    message: "",
  });
  const flatListRef = useRef<FlatList>(null);
  const inputRef = useRef<TextInput>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Animated background circles
  const bgCircleLargeX = useRef(new Animated.Value(0)).current;
  const bgCircleLargeY = useRef(new Animated.Value(0)).current;
  const bgCircleSmallX = useRef(new Animated.Value(0)).current;
  const bgCircleSmallY = useRef(new Animated.Value(0)).current;
  const bgCircleLargerX = useRef(new Animated.Value(0)).current;
  const bgCircleLargerY = useRef(new Animated.Value(0)).current;
  const bgTriangleX = useRef(new Animated.Value(0)).current;
  const bgTriangleY = useRef(new Animated.Value(0)).current;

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

  useEffect(() => {
    // Start background animations
    animateOscillation(bgCircleLargeX, bgCircleLargeY, 50, -50, 7000, 0);
    animateOscillation(bgCircleSmallX, bgCircleSmallY, -60, 60, 9000, 1000);
    animateOscillation(bgCircleLargerX, bgCircleLargerY, 30, 30, 8500);
    animateOscillation(bgTriangleX, bgTriangleY, 40, 40, 8000, 500);

    // Fade in animation for content
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [messages]);

  const showAlert = (
    type: "success" | "error" | "warning" | "info",
    title: string,
    message: string,
  ) => {
    setAlertConfig({ visible: true, type, title, message });
  };

  // Copy message to clipboard
  const copyToClipboard = (text: string) => {
    showAlert("info", "Copy Message", "Long press to copy message");
  };

  // 💬 Send Message
  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMsg = {
      id: Date.now(),
      text: input,
      sender: "user",
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    const userText = input;
    setInput("");
    setLoading(true);
   const API_KEY = process.env.EXPO_PUBLIC_OPENROUTER_API_KEY;
    try {
      const response = await axios.post(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          model: "mistralai/mistral-7b-instruct-v0.1",
          messages: [
            {
              role: "system",
              content:
                "You are Beautech AI salon assistant. Give beauty, makeup advice in friendly tone. Give VERY SHORT responses (max 6-7 lines).",
            },
            {
              role: "user",
              content: userText,
            },
          ],
        },
        {
         headers: {
  Authorization: `Bearer ${API_KEY}`,
  "Content-Type": "application/json",
  "HTTP-Referer": "http://localhost",
  "X-Title": "Beautech App",
},
        },
      );
      const botText = response.data.choices[0].message.content;

      const botMsg = {
        id: Date.now() + 1,
        text: botText,
        sender: "bot",
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (error) {
      showAlert(
        "error",
        "Connection Error",
        "Failed to connect to AI assistant. Please check your internet connection.",
      );
      const errorMsg = {
        id: Date.now() + 1,
        text: "Sorry, I'm having trouble connecting right now. Please try again later. 💔",
        sender: "bot",
        timestamp: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    if (messages.length === 0) {
      showAlert("info", "Chat Empty", "No messages to clear.");
      return;
    }
    setMessages([]);
    showAlert("success", "Chat Cleared", "All messages have been cleared.");
  };

  // 💬 UI render
  const renderItem = ({ item }: any) => {
    const isUser = item.sender === "user";

    return (
      <TouchableOpacity
        activeOpacity={0.7}
        onLongPress={() => copyToClipboard(item.text)}
        delayLongPress={500}
      >
        <Animated.View
          style={[
            styles.message,
            isUser ? styles.userMsg : styles.botMsg,
            {
              transform: [
                {
                  scale: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.9, 1],
                  }),
                },
              ],
            },
          ]}
        >
          <Text style={[styles.messageText, isUser && styles.userMessageText]}>
            {item.text}
          </Text>
          <Text
            style={[
              styles.timestamp,
              isUser ? styles.userTimestamp : styles.botTimestamp,
            ]}
          >
            {item.timestamp}
          </Text>
        </Animated.View>
      </TouchableOpacity>
    );
  };

  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View style={styles.container}>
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

        <KeyboardAvoidingView
          style={styles.flexContainer}
          behavior="padding"
          keyboardVerticalOffset={0}
        >
          {/* Header with Gradient */}
          <LinearGradient
            colors={["#8b5a2b", "#6A3C17", "#4b2608"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.header}
          >
            <View style={styles.headerContent}>
              <View style={styles.headerIconContainer}>
                <Ionicons name="sparkles" size={24} color="#F5EFE6" />
              </View>
              <View>
                <Text style={styles.headerTitle}>Beautech AI Assistant</Text>
                <Text style={styles.headerSubtitle}>
                  Your beauty expert 24/7
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={clearChat} style={styles.clearButton}>
              <Ionicons name="trash-outline" size={22} color="#F5EFE6" />
            </TouchableOpacity>
          </LinearGradient>

          {/* Chat List - Takes remaining space */}
          <View style={styles.chatContainer}>
            {messages.length === 0 ? (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconContainer}>
                  <Ionicons
                    name="chatbubbles-outline"
                    size={60}
                    color="#8B6B4D"
                  />
                </View>
                <Text style={styles.emptyTitle}>Welcome to Beautech AI!</Text>
                <Text style={styles.emptyText}>
                  Ask me anything about makeup, hairstyles, skincare, or beauty
                  tips!
                </Text>
                <View style={styles.suggestionContainer}>
                  <Text style={styles.suggestionTitle}>Try asking:</Text>
                  <View style={styles.suggestionChips}>
                    <TouchableOpacity
                      style={styles.suggestionChip}
                      onPress={() => {
                        setInput("Best foundation for oily skin?");
                        inputRef.current?.focus();
                      }}
                    >
                      <Text style={styles.suggestionChipText}>
                        Best foundation for oily skin?
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.suggestionChip}
                      onPress={() => {
                        setInput("How to apply winged eyeliner?");
                        inputRef.current?.focus();
                      }}
                    >
                      <Text style={styles.suggestionChipText}>
                        How to apply winged eyeliner?
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.suggestionChip}
                      onPress={() => {
                        setInput("Suggest a hairstyle for round face");
                        inputRef.current?.focus();
                      }}
                    >
                      <Text style={styles.suggestionChipText}>
                        Suggest a hairstyle for round face
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ) : (
              <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderItem}
                keyExtractor={(item) => item.id.toString()}
                contentContainerStyle={styles.chatList}
                showsVerticalScrollIndicator={false}
                onLayout={() =>
                  flatListRef.current?.scrollToEnd({ animated: true })
                }
              />
            )}
          </View>

          {/* Typing Indicator */}
          {loading && (
            <View style={styles.typingContainer}>
              <View style={styles.typingBubble}>
                <View style={styles.typingDot} />
                <View style={[styles.typingDot, styles.typingDotDelay]} />
                <View style={[styles.typingDot, styles.typingDotDelay2]} />
                <Text style={styles.typingText}>AI is thinking...</Text>
              </View>
            </View>
          )}

          {/* Input Box - Fixed at bottom */}
          <LinearGradient
            colors={["#fff", "#F9F5F0"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.inputContainer}
          >
            <View style={styles.inputWrapper}>
              <TextInput
                ref={inputRef}
                value={input}
                onChangeText={setInput}
                placeholder="Ask about makeup and skincare..."
                placeholderTextColor="#8B6B4D"
                style={styles.input}
                multiline
                maxLength={500}
              />
              <TouchableOpacity
                onPress={sendMessage}
                style={[
                  styles.sendButton,
                  !input.trim() && styles.sendButtonDisabled,
                ]}
                disabled={!input.trim() || loading}
              >
                <LinearGradient
                  colors={
                    input.trim() ? ["#8b5a2b", "#6A3C17"] : ["#ccc", "#ccc"]
                  }
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.sendGradient}
                >
                  <Ionicons name="send" size={20} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </KeyboardAvoidingView>

        {/* Custom Alert Modal */}
        <CustomAlert
          visible={alertConfig.visible}
          type={alertConfig.type}
          title={alertConfig.title}
          message={alertConfig.message}
          onClose={() => setAlertConfig({ ...alertConfig, visible: false })}
        />
      </View>
    </TouchableWithoutFeedback>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F5EFE6",
    position: "relative",
  },
  flexContainer: {
    flex: 1,
  },
  // Animated Background Circles
  bgCircleLarge: {
    position: "absolute",
    top: 70,
    left: -80,
    width: 200,
    height: 200,
    backgroundColor: "#B38A66",
    borderRadius: 100,
    opacity: 0.15,
    zIndex: 0,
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
    zIndex: 0,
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
    zIndex: 0,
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
    zIndex: 0,
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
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
    zIndex: 1,
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  headerIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: "#F5EFE6",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: 1,
  },
  headerSubtitle: {
    color: "#F5EFE6",
    fontSize: 12,
    opacity: 0.9,
    marginTop: 2,
  },
  clearButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  chatContainer: {
    flex: 1,
  },
  chatList: {
    padding: 16,
    paddingBottom: 20,
  },
  message: {
    padding: 14,
    borderRadius: 20,
    marginVertical: 6,
    maxWidth: "80%",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  userMsg: {
    alignSelf: "flex-end",
    backgroundColor: "#6A3C17",
    borderBottomRightRadius: 4,
  },
  botMsg: {
    alignSelf: "flex-start",
    backgroundColor: "#fff",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "#e0d6c8",
  },
  messageText: {
    fontSize: 15,
    color: "#4a3a2a", // Dark text for bot messages
    lineHeight: 20,
  },
  userMessageText: {
    color: "#F5EFE6", // White text for user messages
  },
  timestamp: {
    fontSize: 10,
    marginTop: 6,
    textAlign: "right",
  },
  userTimestamp: {
    color: "rgba(255,255,255,0.6)",
  },
  botTimestamp: {
    color: "#8B6B4D",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 30,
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
    fontSize: 22,
    fontWeight: "800",
    color: "#6A3C17",
    marginBottom: 8,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    color: "#8B6B4D",
    textAlign: "center",
    marginBottom: 24,
    lineHeight: 20,
  },
  suggestionContainer: {
    width: "100%",
    alignItems: "center",
  },
  suggestionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#6A3C17",
    marginBottom: 12,
  },
  suggestionChips: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  suggestionChip: {
    backgroundColor: "#fff",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "#e0d6c8",
  },
  suggestionChipText: {
    fontSize: 13,
    color: "#6A3C17",
  },
  typingContainer: {
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  typingBubble: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    alignSelf: "flex-start",
    gap: 6,
    borderWidth: 1,
    borderColor: "#e0d6c8",
  },
  typingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#6A3C17",
    opacity: 0.6,
  },
  typingDotDelay: {
    opacity: 0.4,
  },
  typingDotDelay2: {
    opacity: 0.2,
  },
  typingText: {
    fontSize: 12,
    color: "#8B6B4D",
    marginLeft: 6,
  },
  inputContainer: {
    borderTopWidth: 1,
    borderTopColor: "#e0d6c8",
    shadowColor: "#6A3C17",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 1,
    backgroundColor: "#fff",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: "#F5EFE6",
    borderRadius: 25,
    paddingHorizontal: 18,
    paddingVertical: 12,
    fontSize: 15,
    color: "#4a3a2a",
    maxHeight: 100,
    borderWidth: 1,
    borderColor: "#e0d6c8",
    textAlignVertical: "center",
  },
  sendButton: {
    borderRadius: 30,
    overflow: "hidden",
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  sendGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  // Alert Styles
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
