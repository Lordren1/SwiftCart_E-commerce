import mongoose from "mongoose";


const productSchema = new mongoose.Schema(
  {
    // Clerk ID of the seller who created the product
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    offerPrice: { type: Number, required: true, min: 0 },
    images: { type: [String], default: [] },
    category: { type: String, required: true, trim: true },
    subCategory: { type: String, required: true, trim: true },
    sizes: { type: [String], required: true, default: [] },
    popular: { type: Boolean, default: false},
    inStock: { type: Boolean, default: true },
    date: { type: Number, default: Date.now },
  },
  {
    timestamps: true,
    minimize: false,
  }
);

const Product = mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;