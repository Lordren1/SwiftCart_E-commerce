import { getCurrentUser } from "@/config/auth";
import cloudinary from "@/config/cloudinary";
import { NextResponse } from "next/server";



/* export const runtime = "nodejs"; */

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_FILES = 4;
const MAX_TOTAL_SIZE = 20 * 1024 * 1024;

// Upload one image to Cloudinary
function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "swiftcart/products",
        resource_type: "image",
        allowed_formats: ["jpg", "jpeg", "png", "webp"],
        quality: "auto",
        fetch_format: "auto",
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      }
    );

    uploadStream.end(buffer);
  });
}

export async function POST(request) {
  const uploadedImages = [];

  try {
    // Authenticate the user
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "You must be logged in to upload images." },
        { status: 401 }
      );
    }

    // Authorize the user
    const isAdmin = user.role === "admin";

    const isApprovedSeller =
      user.role === "seller" 

    if (!isAdmin && !isApprovedSeller) {
      return NextResponse.json(
        {
          success: false,
          message: "You are not authorised to upload product images.",
        },
        { status: 403 }
      );
    }

    // Read uploaded files
    const  formData = await request.formData();
    const files = formData.getAll("files");

    if (!files.length) {
      return NextResponse.json(
        { success: false, message: "Please select at least one image." },
        { status: 400 }
      );
    }

    // Limit the number of images
    if (files.length > MAX_FILES) {
      return NextResponse.json(
        { success: false, message: `You can upload a maximum of ${MAX_FILES} images at a time. `},
        { status: 400 }
      );
    }


    // Validate all files before uploading
    let totalSize = 0;

    for (const file of files) {
      if (
        !file ||
        typeof file.arrayBuffer !== "function" || 
        !ALLOWED_TYPES.includes(file.type)
      ) {
        return NextResponse.json(
          { success: false, message: "Only JPEG, PNG and WebP images are allowed." },
          { status: 400 }
        );
      }

      if (file.size === 0 || file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { success: false, message: "Each image must be between 1 byte and 5 MB." },
          { status: 400 }
        );
      }

      if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          { success: false, message: "Easch image must be greater than 0 bytes and no larger than 5 MB." },
          { status: 400 }
            
        );
      }

      totalSize += file.size;
    }

    // Validate combined file size
    if (totalSize > MAX_TOTAL_SIZE) {
      return NextResponse.json(
        {success: false, message: "The combined image size must not exceed 20 MB." },
        { status: 400 }
      );
    }

    // Upload images to Cloudinary
    for (const file of files) {
      
      const buffer = Buffer.from(await file.arrayBuffer());

      const result = await uploadToCloudinary(buffer);

      uploadedImages.push({
        url: result.secure_url,
        publicId: result.public_id,
      });
    }

    // Return the uploaded image details
    return NextResponse.json(
      {
        success: true,
        message: "Product images uploaded successfully.",
        images: uploadedImages,
      },
      { status: 200 }
    );
  } catch (error) {
    // Remove images already uploaded if a later upload fails
   if (uploadedImages.length > 0) {
     await Promise.allSettled(
      uploadedImages.map((image) => 
        cloudinary.uploader.destroy(image.publicId)
      )
    );
   }

    console.error("Product image upload error:", {
      message: error.message,
      http_code: error.http_code,
      name: error.name,
      cloudinaryMessage: error.error?.message,
    });

    return NextResponse.json(
      {
        success: false,
        message: "Unable to upload product images. Please try again.",
      },
      { status: 500 }
    );
  }
}