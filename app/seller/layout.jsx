import { requireSeller } from "@/config/auth";
import Sidebar from "../components/seller/Sidebar";
import { connection } from "next/server";
import { Suspense } from "react";

async function SellerLayoutContent({ children }) {

  // Tell Next.js to render this route at request time.
  await connection();

  // Verify that the current user is an approved seller or admin.
  await requireSeller();
  
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <main className="flex-1">{children}</main>
    </div>
  );
}

export default function SellerLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading seller dashboard...
        </div>
      }
    >
      <SellerLayoutContent>{children}</SellerLayoutContent>
    </Suspense>
  );
}