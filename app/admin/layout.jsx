import { requireAdmin } from "@/config/auth";
import AdminSidebar from "../components/admin/AdminSidebar";
import { connection } from "next/server";
import { Suspense } from "react";

async function AdminLayoutContent({ children }) {
  // Tell Nextjs to render this route at request time.
  await connection();

  // Only administrators can access this dashboard.
  await requireAdmin();

  return(
    <div className="flex min-h-screen">
      <AdminSidebar />
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}

export default function AdminLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          Loading admin dashboard...
        </div>
      }
    >
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </Suspense>
  );
}