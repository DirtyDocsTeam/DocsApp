"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, CheckboxField, Panel, Screen, SelectField, Table } from "@/components/Wireframe";
import { useDemoThemes, useValidationDraft } from "../demo/DemoProvider";

const findings = [
  { type: "Ошибка", page: 2, name: "Основной текст", expected: "14 пт", actual: "12 пт" },
  { type: "Ошибка", page: 4, name: "Глубина списка", expected: "До 3 уровней", actual: "4 уровня" },
  { type: "Ошибка", page: 8, name: "Подпись таблицы", expected: "Перед таблицей", actual: "После таблицы" },
  { type: "Внимание", page: 9, name: "Ссылка на рисунок", expected: "Номер рисунка", actual: "Ручной текст" },
  { type: "Вручную", page: 11, name: "Формула", expected: "Просмотр", actual: "Не проверено" },
];

const fixes = [
  ["Основной шрифт", "Arial", "Times New Roman"], ["Размер текста", "12 пт", "14 пт"],
  ["Межстрочный интервал", "1,15", "1,5"], ["Поле слева", "20 мм", "30 мм"], ["Нумерация заголовков", "Вручную", "Автоматически"],
];

export function ValidationFlow({ mode }: { mode: "check" | "report" | "apply" | "reverse" }) {
  const router = useRouter();
  const { themes } = useDemoThemes();
  const { validation, setValidation } = useValidationDraft();
  const [reverseFileName, setReverseFileName] = useState("");
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("Все");
  const [position, setPosition] = useState(1);
  const [notice, setNotice] = useState("");
  const [selectedFixes, setSelectedFixes] = useState(fixes.slice(0, 4).map(([name]) => name));
  const input = useRef<HTMLInputElement>(null);
  const finding = findings[position];
  const reverse = mode === "reverse";
  const fileName = reverse ? reverseFileName : validation.fileName;
  const theme = themes.some(({ id }) => id === validation.themeId) ? validation.themeId : themes[0].id;
  const selectedTheme = themes.find(({ id }) => id === theme);
  const styleSelect = (label: string) => <SelectField label={label} value={theme} onChange={(event) => {
    const themeId = event.target.value;
    setValidation((current) => ({ ...current, themeId }));
  }}>
    {themes.map(({ id, name, version }) => <option key={id} value={id}>{name} · {version ?? "v1"}</option>)}
  </SelectField>;
  const fileControl = <input ref={input} type="file" hidden accept={reverse ? ".docx,.odt" : ".docx"} onChange={(event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!(reverse ? /\.(docx|odt)$/i : /\.docx$/i).test(file.name) || file.size > 10_000_000) {
      setError(reverse ? "Выберите DOCX или ODT до 10 МБ." : "Выберите DOCX до 10 МБ.");
      return;
    }
    if (reverse) setReverseFileName(file.name);
    else setValidation((current) => ({ ...current, fileName: file.name }));
    setError("");
    setNotice("");
  }} />;

  if (mode === "report") {
    const selected = findings.filter((item) => filter === "Все" || (filter === "Ошибки" ? item.type === "Ошибка" : item.type === "Внимание"));
    const report = findings.map((item) => `${item.type} · стр. ${item.page}. ${item.name}: ${item.actual} → ${item.expected}`).join("\n");
    return (
      <Screen title="Результаты проверки" subtitle={`${fileName || "report.docx"} · ${selectedTheme?.name ?? "Отчёт отдела"}, ${selectedTheme?.version ?? "v2"} · демонстрационный отчёт`}
        back={<div className="wf-inline"><ActionLink href="/check">Новая проверка</ActionLink>
          <a className="wf-button wf-text" download="validation-demo.txt" href={`data:text/plain;charset=utf-8,${encodeURIComponent(report)}`}>Скачать отчёт</a></div>}
        action={<ActionLink href="/check/apply" variant="primary">Применить оформление</ActionLink>}>
        <div className="wf-split wf-split-balanced">
          <Panel title="3 ошибки · 1 предупреждение · 1 ручная проверка">
            <div className="wf-tabs">{["Все", "Ошибки", "Предупреждения"].map((label) => <Button key={label} variant="tab" aria-pressed={filter === label} onClick={() => setFilter(label)}>{label}</Button>)}</div>
            <Table columns={["Место", "Проблема", "Ожидается", "Найдено"]} rows={selected.map((item) => [
              <Button key={item.page} variant="text" onClick={() => setPosition(findings.indexOf(item))}>{item.type} · стр. {item.page}</Button>,
              item.name, item.expected, item.actual,
            ])} />
            <small>28 правил пройдено</small>
          </Panel>
          <Panel className="wf-template-preview">
            <div className="wf-flow wf-paper"><small>Страница {finding.page} из 12</small><h2>2. Требования к системе</h2>
              <p>{finding.name}</p><div className="wf-note"><strong>{finding.actual}</strong><p>Ожидается: {finding.expected}</p></div></div>
            <div className="wf-row">
              <Button variant="text" disabled={position === 0} onClick={() => setPosition((current) => current - 1)}>‹ Предыдущая</Button>
              <Button variant="text" disabled={position === findings.length - 1} onClick={() => setPosition((current) => current + 1)}>Следующая ›</Button>
            </div>
          </Panel>
        </div>
      </Screen>
    );
  }

  if (mode === "apply") return (
    <Screen title="Применить оформление" subtitle="Изменения будут сохранены в новом документе."
      back={<ActionLink href="/check/report">К отчёту</ActionLink>}
      action={<Button variant="primary" disabled={!selectedFixes.length} onClick={() => setNotice("Создание копии требует подключения сервиса обработки.")}>Создать копию</Button>}>
      <Panel>
        <div className="wf-pair"><div className="wf-file"><strong>{fileName || "report.docx"}</strong><p className="wf-muted">Исходный документ</p></div>{styleSelect("Целевой стиль")}</div>
        <Table columns={["Параметр", "Сейчас", "После применения"]} rows={fixes.map(([name, before, after]) => [
          <CheckboxField key={name} label={name} checked={selectedFixes.includes(name)} onChange={(event) => setSelectedFixes(event.target.checked ? [...selectedFixes, name] : selectedFixes.filter((label) => label !== name))} />,
          before, after,
        ])} />
        <small>Выбрано изменений: {selectedFixes.length}. Глубину списка и содержимое проверьте вручную.</small>
        {notice ? <p className="wf-note" role="status">{notice}</p> : null}
      </Panel>
    </Screen>
  );

  if (reverse) return (
    <Screen title="Преобразовать в Markdown" subtitle="DOCX или ODT → Markdown с изображениями"
      back={<ActionLink href="/">На главную</ActionLink>}
      action={<Button variant="primary" disabled={!fileName} onClick={() => setNotice("Преобразование появится после подключения сервиса обработки.")}>Преобразовать в Markdown</Button>}>
      <Panel title="Исходный документ" className="wf-center">
        <div className="wf-row wf-file"><div><strong>{fileName || "report.odt"}</strong><p><small>{fileName ? "Файл выбран" : "Демонстрационный пример"}</small></p></div><Button variant="text" onClick={() => input.current?.click()}>{fileName ? "Заменить" : "Выбрать файл"}</Button></div>
        {fileControl}
        {error ? <p role="alert">{error}</p> : null}
        <CheckboxField label="Сохранить заголовки" defaultChecked /><CheckboxField label="Извлечь изображения" defaultChecked />
        <div className="wf-note"><strong>2 элемента требуют просмотра</strong><p className="wf-muted">Объединённые ячейки и встроенная диаграмма в демонстрационном примере.</p></div>
        <small>Результат: файл .md и папка изображений в ZIP</small>
        {notice ? <p role="status">{notice}</p> : null}
      </Panel>
    </Screen>
  );

  return (
    <Screen title="Проверка на соответствие шаблону" subtitle="Сравните документ с правилами выбранного стиля."
      back={<ActionLink href="/">Назад</ActionLink>}
      action={<Button variant="primary" onClick={() => router.push("/check/report")}>Начать проверку</Button>}>
      <div className="wf-split wf-split-equal">
        <Panel title="Документ">
          <div className="wf-drop wf-import"><h3>Загрузите DOCX</h3><p className="wf-muted">Файл до 10 МБ</p><Button variant="primary" onClick={() => input.current?.click()}>Выбрать файл</Button></div>
          {fileControl}
          <div className="wf-row wf-file"><div><strong>{fileName || "report.docx"}</strong><p><small>{fileName ? "Файл выбран" : "Демонстрационный пример · 12 страниц"}</small></p></div><Button variant="text" onClick={() => input.current?.click()}>Заменить</Button></div>
          {error ? <p role="alert">{error}</p> : null}
        </Panel>
        <Panel title="Эталон оформления">
          {styleSelect("Стиль из шаблона")}
          <div><ActionLink href="/styles/extract">Извлечь стиль из DOCX</ActionLink></div>
          <hr className="wf-rule" />
          <CheckboxField label="Шрифты, отступы и поля" defaultChecked /><CheckboxField label="Заголовки, списки и ссылки" defaultChecked /><CheckboxField label="Обязательные элементы" defaultChecked />
          <div><ActionLink href={`/styles/rules/${theme}`}>Открыть правила</ActionLink></div>
        </Panel>
      </div>
    </Screen>
  );
}
