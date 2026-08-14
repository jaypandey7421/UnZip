"use server";

import { v2 as cloudinary } from "cloudinary";
import { auth } from "@clerk/nextjs/server";
import { db } from "../db/index";
import { media } from "../db/schema";
import { eq } from "drizzle-orm";

const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() || "";
const apiKey = process.env.CLOUDINARY_API_KEY?.trim() || "";
const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() || "";

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

export async function getCloudinaryUploadSignature(folder: string = "unzip_stories") {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized: You must be logged in to upload files.");
  }

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary credentials are not properly configured.");
  }

  const timestamp = Math.round(new Date().getTime() / 1000);
  const paramsToSign = {
    folder,
    timestamp,
  };

  const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

  return {
    signature,
    timestamp,
    apiKey,
    cloudName,
    folder,
  };
}

export async function deleteCloudinaryMedia(storageKey: string) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized: You must be logged in to delete files.");
  }

  if (!storageKey) return { success: false, error: "Missing storage key" };

  try {
    const result = await cloudinary.uploader.destroy(storageKey, {
      resource_type: "image",
    });

    // Also remove from media tracking table if present
    await db
      .delete(media)
      .where(eq(media.storageKey, storageKey))
      .catch((e) => console.warn("Failed to delete media record:", e));

    return { success: true, result };
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Failed to delete file from Cloudinary";
    console.error("Cloudinary server-side deletion error:", error);
    return { success: false, error: errMessage };
  }
}

export async function recordMediaUpload(data: {
  url: string;
  storageKey: string;
  type: "image" | "gif";
  fileSizeBytes?: number;
  postId?: string;
}) {
  const { userId } = await auth();
  if (!userId) {
    throw new Error("Unauthorized");
  }

  try {
    const [inserted] = await db
      .insert(media)
      .values({
        uploaderId: userId,
        postId: data.postId || null,
        url: data.url,
        storageKey: data.storageKey,
        type: data.type,
        fileSizeBytes: data.fileSizeBytes || null,
      })
      .returning();

    return { success: true, media: inserted };
  } catch (error) {
    console.error("Failed to record media upload:", error);
    return { success: false, error };
  }
}
