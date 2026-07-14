import { StripeProvider } from "@stripe/stripe-react-native";
import { Stack } from "expo-router";
import React from "react";

const RootLayout = () => {
  return (
    <StripeProvider publishableKey="pk_test_51TBHcN4HPFbuWEqsCjcbf5QH9TAkVGpYvfTZhDdYmtsZPPM5tAwdhtnudtMeI9rTDjOlJ4q5DCp5h4cEFLyFKaXL00O6FF51Sw">
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="intro" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="registration" options={{ headerShown: false }} />
        <Stack.Screen name="home" options={{ headerShown: false }} />
        <Stack.Screen name="admin/dashboard" options={{ headerShown: false }} />
        <Stack.Screen name="registeras" options={{ headerShown: false }} />
        <Stack.Screen
          name="staffregistration"
          options={{ headerShown: false }}
        />
        <Stack.Screen name="FaceCamera" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="tryon" options={{ headerShown: false }} />
        <Stack.Screen
          name="stylist/appointments"
          options={{ headerShown: false }}
        />
        <Stack.Screen name="stylist/profile" options={{ headerShown: false }} />
        <Stack.Screen name="booknow" options={{ headerShown: false }} />
        <Stack.Screen name="forgetpassword" options={{ headerShown: false }} />
        <Stack.Screen name="chatScreen" options={{ headerShown: false }} />
        <Stack.Screen name="services" options={{ headerShown: false }} />
        <Stack.Screen
          name="stylist/dashboard"
          options={{ headerShown: false }}
        />
        <Stack.Screen name="stylist/AddSlot" options={{ headerShown: false }} />
      </Stack>
    </StripeProvider>
  );
};

export default RootLayout;
