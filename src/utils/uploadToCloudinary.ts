// src/utils/uploadToCloudinary.ts
import axios from "axios";

export const uploadImageToCloudinary = async (uri: string): Promise<string> => {
  try {
    const formData = new FormData();

    formData.append("file", {
      uri,
      type: "image/jpeg", // ya "image/png" agar PNG ho
      name: "profile.jpg",
    } as any);

    formData.append("upload_preset", "profile_upload");
    formData.append("cloud_name", "dpljhbbf6");

    const res = await axios.post(
      "https://api.cloudinary.com/v1_1/dpljhbbf6/image/upload",
      formData,
      {
        headers: { "Content-Type": "multipart/form-data" },
      },
    );

    return res.data.secure_url;
  } catch (error: any) {
    console.log("Cloudinary upload error:", error.response || error.message);
    throw new Error("Failed to upload image to Cloudinary");
  }
};
