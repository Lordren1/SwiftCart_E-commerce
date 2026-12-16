// GET /api/products

import { getCurrentUser } from "@/config/auth";
import dbConnection from "@/config/mongodb";
import Product from "@/models/Product";
import { NextResponse } from "next/server";

// Public: retrive all products
export async function GET() {
  try {
    await dbConnection();

    const products = await Product.find({})
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      { success: true, products },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/products error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch products." },
      { status: 500 }
    );
  }
}

// POST /api/products
// Private: approved sellers and admins can create products
export async function POST(request) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const isAdmin = user.role === "admin";
    
    const canManageProducts = 
      user.role === "admin" || user.role === "seller" /* && user.sellerStatus === "approved" */;
    
    if (!isAdmin && !canManageProducts) {
      return NextResponse.json(
        { success: false, message: "You are not authorised to create products." },
        {status: 403 }
      );
    }

    const body = await request.json();

    const {
      name,
      description,
      price,
      offerPrice,
      images,
      category,
      subCategory,
      sizes,
      popular,
    } = body;

    if (
      !name?.trim() ||
      !description?.trim() || 
      !category?.trim() ||
      !subCategory?.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide all required product details." },
        { status: 400 }
      );
    }

    if (
      typeof price !== "number" || 
      !Number.isFinite(price) || 
      price <= 0 || 
      typeof offerPrice !== "number" || 
      !Number.isFinite(offerPrice) ||
      offerPrice < 0 || 
      offerPrice > price
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide valid product prices." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(images) || 
      images.length === 0 || 
      images.length > 4 ||
      !images.every(
        (url) => 
          typeof url === "string" &&
          url.startsWith("https://")
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Provide between 1 and 4 valid HTTPS image URLs." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(sizes) || 
      !sizes.every((size) => typeof size === "string")
    ) {
      return NextResponse.json(
        { success: false, message: "Product sizes must be provided as an array." },
        { status: 400 }
      );
    }

    await dbConnection();

    const product = await Product.create({
      userId: user._id,
      name: name.trim(),
      description: description.trim(),
      price,
      offerPrice,
      images,
      category: category.trim(),
      subCategory: subCategory.trim(),
      sizes,
      popular: isAdmin ? Boolean(popular) : false,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Product created successfully.",
        product,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/products error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to create product." },
      { status: 500 }
    );
  }
}