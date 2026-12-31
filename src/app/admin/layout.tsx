import AdminNavbar from "@/components/AdminNavbar";

export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900" style={{ colorScheme: "light" }}>
      <AdminNavbar />
      {children}
    </div>
  );
}
