"use client";
// Client auth guard for /admin/* (D9): nothing of the admin page renders until the auth state is known;
// a signed-out visitor goes to /login.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { firebase } from "@/lib/firebase/client";
import { AdminNavbar } from "./AdminNavbar";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null | undefined>(undefined);

  useEffect(() => {
    return onAuthStateChanged(firebase().auth, (u) => {
      setUser(u);
      if (!u) router.replace("/login");
    });
  }, [router]);

  if (!user) {
    return (
      <div className="d-flex justify-content-center align-items-center flex-grow-1 py-5" role="status">
        <div className="spinner-border text-primary">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }
  return (
    <>
      <AdminNavbar />
      {children}
    </>
  );
}
