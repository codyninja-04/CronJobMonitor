import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import Navbar from "@/components/Navbar";

export default async function DashboardLayout({ children }) {
  const session = await getSession();
  if (!session?.user) {
    redirect("/login");
  }

  return (
    <>
      <Navbar />
      <main className="container page">{children}</main>
    </>
  );
}
