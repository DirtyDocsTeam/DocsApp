import type { ReactNode } from "react";

const shapes = {
  search: <><circle cx="10.5" cy="10.5" r="6.8" /><path d="m16 16 5 5" /></>,
  logo: <><path stroke="none" fill="var(--brand)" d="M1 4a2 2 0 0 1 2-2h6l4 4h8a2 2 0 0 1 2 2v3H1z" /><path fill="currentColor" stroke="none" d="M1 6h8l4 3h10v10a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3Z"/><path d="M7 13h10M7 17h6" stroke="white"/></>,
  edit: <path d="m15 5 4 4m-14 6 12-12a2.8 2.8 0 0 1 4 4L9 19l-6 2z" />,
  brand: <path d="M8 4h7l4 4v12H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm7 0v5h4M10 13h5m-5 3h5" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9.1a2.5 2.5 0 1 1 3.7 2.2c-.9.5-1.3 1-1.3 1.9m0 3h.01" /></>,
  user: <><circle cx="12" cy="8" r="3" /><path d="M5.5 19a6.5 6.5 0 0 1 13 0" /></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  chevron: <path d="m9 6 6 6-6 6" />,
  upload: <path d="M12 15V3m-4 4 4-4 4 4M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />,
  documents: <path d="M8 4h8l4 4v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm8 0v5h4M3 17V5a3 3 0 0 1 3-3m4 11h6m-6 4h6" />,
  check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.6 2.6L16 9" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  template: <><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M4 9h16m-10 0v11" /></>,
  reverse: <path d="M19 8H5m4-4L5 8l4 4m-4 4h14m-4-4 4 4-4 4" />,
  more: <path d="M5 12h.01m6.99 0h.01m6.99 0h.01" />,
} satisfies Record<string, ReactNode>;

export function AppIcon({ name, size = 20, className }: { name: keyof typeof shapes; size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {shapes[name]}
    </svg>
  );
}
