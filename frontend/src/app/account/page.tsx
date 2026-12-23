import type { Metadata } from "next";
import { Account } from "@/features/account/Account";

export const metadata: Metadata = { title: "Профиль" };

export default function AccountPage() {
  return <Account />;
}
