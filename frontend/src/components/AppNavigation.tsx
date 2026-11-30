"use client";

import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { useDemoIdentity } from "@/features/demo/DemoProvider";
import { ActionLink } from "./Wireframe";

const sections = [
  { href: "/", label: "Создать документ", prefixes: ["/create", "/editor", "/jobs/"] },
  { href: "/themes", label: "Стили", prefixes: ["/styles", "/collections"] },
  { href: "/templates", label: "Шаблоны", prefixes: ["/templates/"] },
  { href: "/check", label: "Проверка", prefixes: ["/check/"] },
];

function NavigationLinks({ pathname }: { pathname?: string }) {
  const { signedIn } = useDemoIdentity();
  const service = pathname?.startsWith("/service");
  const account = signedIn || pathname === "/jobs" || pathname?.startsWith("/account") || pathname?.startsWith("/privacy") || service;
  return (
    <>
      <nav className="wf-nav" aria-label="Основное меню">
        {sections.map(({ href, label, prefixes }) => (
          <ActionLink key={href} href={href} variant="tab" current={pathname === href || prefixes.some((prefix) => pathname?.startsWith(prefix))}>{label}</ActionLink>
        ))}
        <details className="wf-menu" key={pathname}>
          <summary className="wf-button wf-tab" aria-current={service ? "page" : undefined}>{service ? "Сервис" : "Ещё"}</summary>
          <div>
            <ActionLink href="/reverse">Преобразовать в Markdown</ActionLink>
            <ActionLink href="/jobs">Мои документы</ActionLink>
            <ActionLink href="/service">Состояние сервиса</ActionLink>
          </div>
        </details>
      </nav>
      <div className="wf-right">
        <ActionLink href="/help" variant="tab" current={pathname === "/help"}>Помощь</ActionLink>
        <ActionLink href={account ? "/jobs" : "/login"} variant="neutral">{account ? "Аккаунт" : "Войти"}</ActionLink>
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
