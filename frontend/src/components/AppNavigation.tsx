"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useDemoIdentity } from "@/features/demo/DemoProvider";
import { AppIcon } from "./AppIcon";
import { ActionLink } from "./Wireframe";

const sections = [
  { href: "/", label: "Обзор", prefixes: ["/create/", "/editor"] },
  { href: "/jobs", label: "Документы", prefixes: ["/jobs/"] },
  { href: "/themes", label: "Стили", prefixes: ["/styles", "/collections"] },
  { href: "/templates", label: "Шаблоны", prefixes: ["/templates/"] },
  { href: "/check", label: "Проверка", prefixes: ["/check/"] },
];

function NavigationLinks({ pathname }: { pathname?: string }) {
  const { signedIn } = useDemoIdentity();
  const accountPage = pathname === "/account" || pathname?.startsWith("/privacy");
  return (
    <>
      <nav className="wf-nav" aria-label="Основное меню">
        {sections.map(({ href, label, prefixes }) => (
          <ActionLink key={href} href={href} variant="tab" current={pathname === href || prefixes.some((prefix) => pathname?.startsWith(prefix))}>{label}</ActionLink>
        ))}
      </nav>
      <div className="wf-right">
        <ActionLink href="/#convert" variant="primary" className="wf-new-document">
          <AppIcon name="plus" size={17} /><span>Новый документ</span>
        </ActionLink>
        <Link href="/help" className="wf-icon-link" aria-label="Помощь" title="Помощь" aria-current={pathname?.startsWith("/help") ? "page" : undefined}>
          <AppIcon name="help" size={19} />
        </Link>
        <details className="wf-menu" key={pathname}>
          <summary className="wf-icon-link" aria-label="Другие разделы" title="Другие разделы">
            <AppIcon name="more" size={20} />
          </summary>
          <div>
            <ActionLink href="/reverse">Преобразовать в Markdown</ActionLink>
            <ActionLink href="/service">Состояние сервиса</ActionLink>
          </div>
        </details>
        <Link href={signedIn || accountPage ? "/account" : "/login"} className="wf-icon-link wf-profile"
          aria-label={signedIn || accountPage ? "Аккаунт" : "Войти"} title={signedIn || accountPage ? "Аккаунт" : "Войти"}
          aria-current={accountPage || pathname === "/login" ? "page" : undefined}>
          <AppIcon name="user" size={19} />
        </Link>
      </div>
    </>
  );
}

function CurrentNavigation() {
  return <NavigationLinks pathname={usePathname()} />;
}

export function AppNavigation() {
  return (
    <Suspense fallback={<NavigationLinks />}>
      <CurrentNavigation />
    </Suspense>
  );
}
