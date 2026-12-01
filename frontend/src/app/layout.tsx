import type { Metadata } from "next";
import Link from "next/link";
import { AppIcon } from "@/components/AppIcon";
import { AppNavigation } from "@/components/AppNavigation";
import { DemoProvider } from "@/features/demo/DemoProvider";
import { TemplateDemoProvider } from "@/features/templates/TemplateDemoProvider";
import "./globals.css";
import "./wireframes.css";

export const metadata: Metadata = {
  title: { default: "DirtyDocs", template: "%s — DirtyDocs" },
  description: "Рабочая область для оформления документов из Markdown.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru">
      <body>
        <a className="skip-link" href="#main">К содержимому</a>
        <DemoProvider>
          <div className="wf-shell">
            <header className="wf-header">
              <div className="wf-header-inner">
                <Link href="/" className="wf-brand">
                  <span className="wf-brand-icon"><AppIcon name="brand" size={22} /></span>
                  <span>Dirty<span className="wf-brand-accent">Docs</span></span>
                </Link>
                <AppNavigation />
              </div>
            </header>
            <main className="wf-main" id="main" tabIndex={-1}>
              <TemplateDemoProvider>{children}</TemplateDemoProvider>
            </main>
          </div>
        </DemoProvider>
      </body>
    </html>
  );
}
