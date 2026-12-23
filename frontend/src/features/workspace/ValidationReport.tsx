import type { Finding } from "../demo/demo-jobs";

export function ValidationReport({
  findings,
  onSelectLine,
}: {
  findings: Finding[];
  onSelectLine?: (line: number) => void;
}) {
  if (findings.length === 0) return <p className="empty-state">Замечаний нет.</p>;

  return (
    <ul className="findings">
      {findings.map(({ severity, line, message }) => (
        <li key={`${severity}-${line}`}>
          <span className="tag">{severity === "error" ? "Ошибка" : "Предупреждение"}</span>
          <p>{message}</p>
          {onSelectLine ? (
            <button className="text-button" type="button" onClick={() => onSelectLine(line)}>
              К строке {line}
            </button>
          ) : <span className="muted">Строка {line}</span>}
        </li>
      ))}
    </ul>
  );
}
