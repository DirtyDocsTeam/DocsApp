import type { Metadata } from "next";
import Link from "next/link";
import { AppNavigation } from "@/components/AppNavigation";
import { DemoProvider } from "@/features/demo/DemoProvider";
import { TemplateDemoProvider } from "@/features/templates/TemplateDemoProvider";
import "./globals.css";
import "./wireframes.css";

export const metadata: Metadata = {
  title: { default: "DocsApp", template: "%s — DocsApp" },
  description: "Рабочая область для оформления документов из Markdown.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru">
      <body>
        <a className="skip-link" href="#main">К содержимому</a>
        <DemoProvider>
          <header className="wf-header">
            <div className="wf-header-inner">
              <Link href="/" className="wf-brand">DocsApp</Link>
              <AppNavigation />
            </div>
          </header>
          <main className="wf-main" id="main" tabIndex={-1}>
            <TemplateDemoProvider>{children}</TemplateDemoProvider>
          </main>
        </DemoProvider>
      </body>
    </html>
  );
}
