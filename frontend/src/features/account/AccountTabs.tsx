import { ActionLink } from "@/components/Wireframe";

const sections = [
  ["/jobs", "Документы"], ["/account", "API-токены"], ["/privacy", "Конфиденциальность"],
] as const;

export function AccountTabs({ current }: { current: typeof sections[number][0] }) {
  return <nav className="wf-tabs" aria-label="Аккаунт">{sections.map(([href, label]) => (
    <ActionLink key={href} href={href} variant="tab" current={current === href}>{label}</ActionLink>
  ))}</nav>;
}
