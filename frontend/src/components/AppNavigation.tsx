"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef } from "react";
import { useDemoIdentity } from "@/features/demo/DemoProvider";
import { AppIcon } from "./AppIcon";
import { ActionLink } from "./Wireframe";

const sections = [
  { href: "/", label: "Главная", prefixes: ["/create/"] },
  { href: "/editor", label: "Редактор", prefixes: [] },
  { href: "/jobs", label: "Задания", prefixes: ["/jobs/"] },
  { href: "/themes", label: "Стили", prefixes: ["/styles", "/collections"] },
  { href: "/templates", label: "Шаблоны", prefixes: ["/templates/"] },
  { href: "/check", label: "Проверка", prefixes: ["/check/", "/reverse"] },
];

function NavigationLinks({ pathname }: { pathname?: string }) {
  const { signedIn } = useDemoIdentity();
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (menu.current && event.target instanceof Node && !menu.current.contains(event.target)) menu.current.open = false;
    }
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);
  const accountPage = pathname === "/account" || pathname?.startsWith("/privacy");
  return (
    <>
      <nav className="wf-nav" aria-label="Основное меню">
        {sections.map(({ href, label, prefixes }) => (
          <ActionLink key={href} href={href} className={href === "/editor" || href === "/check" ? "wf-nav-tool" : ""} variant="tab" current={pathname === href || prefixes.some((prefix) => pathname?.startsWith(prefix))}>{label}</ActionLink>
        ))}
      </nav>
      <div className="wf-right">
        <Link href="/help" className="wf-icon-link" aria-label="Помощь" title="Помощь" aria-current={pathname?.startsWith("/help") ? "page" : undefined}>
          <AppIcon name="help" size={19} />
        </Link>
        <details className="wf-menu" ref={menu} key={pathname} onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}>
          <summary className="wf-icon-link" aria-label="Другие разделы" title="Другие разделы">
            <AppIcon name="more" size={20} />
          </summary>
          <div>
            <ActionLink className="wf-menu-tool" href="/editor">Редактор Markdown</ActionLink>
            <ActionLink className="wf-menu-tool" href="/check">Проверка оформления</ActionLink>
            <ActionLink href="/reverse">Преобразовать в Markdown</ActionLink>
            <ActionLink href="/service">Состояние сервиса</ActionLink>
          </div>
        </details>
        <Link href={signedIn || accountPage ? "/account" : "/login"} className="wf-icon-link wf-profile"
          aria-label={signedIn || accountPage ? "Профиль" : "Войти"} title={signedIn || accountPage ? "Профиль" : "Войти"}
          aria-current={accountPage || pathname === "/login" ? "page" : undefined}>
          <AppIcon name="user" size={18} /><span>{signedIn || accountPage ? "Профиль" : "Войти"}</span>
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
