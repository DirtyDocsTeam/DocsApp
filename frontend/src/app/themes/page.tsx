import type { Metadata } from "next";
import { ThemeLibrary } from "@/features/themes/ThemeLibrary";

export const metadata: Metadata = { title: "Темы и стили" };

export default function ThemesPage() {
  return <ThemeLibrary />;
}
