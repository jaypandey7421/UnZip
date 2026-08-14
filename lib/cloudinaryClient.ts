import { getCloudinaryUploadSignature, recordMediaUpload } from "./cloudinary";

export interface CloudinaryUploadResult {
  url: string;
  secure_url: string;
  public_id: string;
  format: string;
  bytes: number;
  width?: number;
  height?: number;
  resource_type: string;
}

export const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2MB

/**
 * Uploads an image or GIF file directly from the client to Cloudinary using signed authentication.
 */
export async function uploadToCloudinaryClient(
  file: File,
  folder: string = "unzip_stories",
  onProgress?: (progress: number) => void
): Promise<CloudinaryUploadResult> {
  // Validate max file size (2MB)
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error("File size exceeds 2MB limit. Please select an image under 2MB.");
  }

  // 1. Get secure signature from server action
  const { signature, timestamp, apiKey, cloudName, folder: targetFolder } =
    await getCloudinaryUploadSignature(folder);

  // 2. Prepare FormData
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp.toString());
  formData.append("signature", signature);
  formData.append("folder", targetFolder);

  // 3. Upload with XMLHttpRequest to track upload progress
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`
    );

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) {
          const percentComplete = Math.round((event.loaded / event.total) * 100);
          onProgress(percentComplete);
        }
      };
    }

    xhr.onload = async () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response: CloudinaryUploadResult = JSON.parse(xhr.responseText);
          const isGif = file.type === "image/gif" || response.format === "gif";

          // Record in media table
          await recordMediaUpload({
            url: response.secure_url || response.url,
            storageKey: response.public_id,
            type: isGif ? "gif" : "image",
            fileSizeBytes: response.bytes,
          }).catch((err) => console.warn("Failed to log media in database:", err));

          resolve(response);
        } catch {
          reject(new Error("Failed to parse Cloudinary response"));
        }
      } else {
        try {
          const errData = JSON.parse(xhr.responseText);
          reject(new Error(errData?.error?.message || "Cloudinary upload failed"));
        } catch {
          reject(new Error(`Upload failed with status ${xhr.status}`));
        }
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error occurred during Cloudinary upload"));
    };

    xhr.send(formData);
  });
}
