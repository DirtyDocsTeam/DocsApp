import Link from "next/link";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

type ButtonVariant = "primary" | "neutral" | "text" | "tab";

export function Button({ variant = "neutral", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button type="button" {...props} className={`wf-button wf-${variant} ${className}`} />;
}

export function ActionLink({ href, children, variant = "text", current, className = "" }: {
  href: string; children: ReactNode; variant?: ButtonVariant; current?: boolean; className?: string;
}) {
  return <Link className={`wf-button wf-${variant} ${className}`} href={href} aria-current={current ? "page" : undefined}>{children}</Link>;
}

export function InputField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="wf-field">{label}<input {...props} /></label>;
}

export function SelectField({ label, children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  return <label className="wf-field">{label}<select {...props}>{children}</select></label>;
}

export function CheckboxField({ label, ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return <label className="wf-checkbox"><input {...props} type="checkbox" />{label}</label>;
}

export function Screen({ title, subtitle, children, back, action, note, className = "" }: {
  title: string; subtitle?: string; children: ReactNode; back?: ReactNode; action?: ReactNode; note?: ReactNode; className?: string;
}) {
  return (
    <div className={`wf-screen ${className}`}>
      <div className="wf-page-header">
        <div className="wf-heading">
          <h1>{title}</h1>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        {back || action ? <div className="wf-page-actions">{back}{action}</div> : null}
      </div>
      {note ? <p className="wf-page-note">{note}</p> : null}
      <div className="wf-work">{children}</div>
    </div>
  );
}

export function Panel({ title, children, className = "" }: { title?: ReactNode; children: ReactNode; className?: string }) {
  return <section className={`wf-panel ${className}`}>{title ? <h2>{title}</h2> : null}{children}</section>;
}

export function Table({ columns, rows }: { columns: string[]; rows: ReactNode[][] }) {
  return (
    <div className="wf-table-wrap" tabIndex={0} role="region" aria-label={columns.filter(Boolean).join(", ")}>
      <table className="wf-table">
        <thead><tr>{columns.map((column, index) => <th scope="col" key={index}>{column || <span className="visually-hidden">Действия</span>}</th>)}</tr></thead>
        <tbody>{rows.map((row, index) => <tr key={index}>{row.map((cell, column) => <td key={column} data-column={columns[column]}>{cell}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
