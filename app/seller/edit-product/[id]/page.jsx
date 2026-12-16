"use client";

import AddProduct from "@/app/components/seller/AddProduct";
import { useParams } from "next/navigation";


export default function EditProductPage() {
  const params = useParams();

  return <AddProduct mode="edit" productId={params.id} />;
}
