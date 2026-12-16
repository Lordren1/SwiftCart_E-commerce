
import { getCurrentUser } from "@/config/auth";
import dbConnection from "@/config/mongodb";
import Product from "@/models/Product";
import mongoose from "mongoose";
import { NextResponse } from "next/server";

// Helper: validate product ID
function isValidId(id) {
  return mongoose.isValidObjectId(id);
}

// Helper: check product ownership
function canManageProduct(user, product) {
  if (user.role === "admin") return true;

  return (
    user.role === "seller" &&
    String(product.userId) === String(user._id)
  );
}

// GET /api/products/[id]
// Public: retrieve one product
export async function GET(request, { params }) {
  try {
    const { id } = await params;

    if (!isValidId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    await dbConnection();

    const product = await Product.findById(id).lean();

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, product },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET /api/products/[id] error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to fetch product." },
      { status: 500 }
    );
  }
}

// PUT /api/products/[id]
// Private: owner or admin can update a product
export async function PUT(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!isValidId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    await dbConnection();

    const product = await Product.findById(id);

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    if (!canManageProduct(user, product)) {
      return NextResponse.json(
        { success: false, message: "You are not authorised to update this product." },
        { status: 403 }
      );
    }

    const body = await request.json();

    const allowedFields = [
      "name",
      "description",
      "price",
      "offerPrice",
      "images",
      "category",
      "subCategory",
      "sizes",
    ];

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        product[field] = body[field];
      }
    }

    // Only admins can change the popular status
    if (user.role === "admin" && body.popular !== undefined) {
      product.popular = Boolean(body.popular);
    }

    // Sellers and admins can change stock availability
    if (body.inStock !== undefined) {
      if (typeof body.inStock !== "boolean") {
        return NextResponse.json(
          { success: false, message: "Invalid stock status." },
          { status: 400 }
        );
      }

      product.inStock = body.inStock;
    }

    if (
      !product.name?.trim() ||
      !product.description?.trim() ||
      !product.category?.trim() ||
      !product.subCategory?.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Product details cannot be empty." },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(product.price) ||
      product.price <= 0 ||
      !Number.isFinite(product.offerPrice) ||
      product.offerPrice < 0 ||
      product.offerPrice > product.price
    ) {
      return NextResponse.json(
        { success: false, message: "Please provide valid product prices." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(product.images) ||
      product.images.length === 0 ||
      product.images.length > 4 ||
      !product.images.every(
        (url) => typeof url === "string" && url.startsWith("https://")
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Provide between 1 and 4 valid HTTPS image URLs." },
        { status: 400 }
      );
    }

    if (
      !Array.isArray(product.sizes) ||
      !product.sizes.every((size) => typeof size === "string")
    ) {
      return NextResponse.json(
        { success: false, message: "Product sizes must be an array." },
        { status: 400 }
      );
    }

    await product.save();

    return NextResponse.json(
      {
        success: true,
        message: "Product updated successfully.",
        product,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("PUT /api/products/[id] error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update product." },
      { status: 500 }
    );
  }
}

// DELETE /api/products/[id]
// Private: owner or admin can delete a product
export async function DELETE(request, { params }) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { success: false, message: "Authentication required." },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!isValidId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid product ID." },
        { status: 400 }
      );
    }

    await dbConnection();

    const product = await Product.findById(id);

    if (!product) {
      return NextResponse.json(
        { success: false, message: "Product not found." },
        { status: 404 }
      );
    }

    if (!canManageProduct(user, product)) {
      return NextResponse.json(
        { success: false, message: "You are not authorised to delete this product." },
        { status: 403 }
      );
    }

    await Product.findByIdAndDelete(id);

    return NextResponse.json(
      { success: true, message: "Product deleted successfully." },
      { status: 200 }
    );
  } catch (error) {
    console.error("DELETE /api/products/[id] error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to delete product." },
      { status: 500 }
    );
  }
}