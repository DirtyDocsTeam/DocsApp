"use client";

import { useState } from "react";
import { ActionLink, Button, InputField, Panel, Screen } from "@/components/Wireframe";

const sections = [
  { name: "Создать документ", title: "Оформление Markdown в браузере", steps: ["Загрузите файл Markdown в кодировке UTF-8 или откройте редактор.", "Выберите стиль и проверьте предпросмотр.", "Скачайте Markdown или выберите «Печать / PDF», чтобы сохранить оформленный документ."], href: "/" },
  { name: "Настроить стиль", title: "Оформление и проверка", steps: ["Откройте библиотеку стилей.", "Измените параметры личного стиля или создайте копию системного.", "Сохраните стиль и выберите его при создании документа."], href: "/themes" },
  { name: "Заполнить шаблон", title: "Документы из шаблона", steps: ["Выберите шаблон.", "Заполните поля или добавьте CSV для нескольких документов.", "Проверьте предпросмотр и форматы."], href: "/templates" },
  { name: "Проверить документ", title: "Проверка оформления", steps: ["Выберите DOCX и стиль.", "Откройте демонстрационный отчёт и просмотрите примеры замечаний.", "Укажите изменения для новой копии."], href: "/check" },
  { name: "Доступ к API", title: "API-токены", steps: ["Войдите через Keycloak.", "Откройте профиль.", "Проверьте дату создания и срок действия токена."], href: "/account" },
];

export function Help({ api = false }: { api?: boolean }) {
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(api ? 4 : 0);
  const query = search.trim().toLocaleLowerCase("ru");
  const matches = sections.flatMap((item, index) =>
    !query || [item.name, item.title, ...item.steps, ...(index === 0 ? ["изображение", "вложение", "файлы"] : [])].some((value) => value.toLocaleLowerCase("ru").includes(query)) ? [index] : []);
  const selected = matches.includes(active) ? active : matches[0];
  const section = sections[selected];

  return (
    <Screen title="Помощь" subtitle="Инструкции и примеры работы с документами." action={<ActionLink href="/" variant="primary">Создать документ</ActionLink>}>
      <div className="wf-help-grid">
        <InputField label="Поиск по справке" type="search" placeholder="Например: не найдено изображение" value={search} onChange={(event) => setSearch(event.target.value)} />
        <div className="wf-split wf-collection-grid">
          <Panel title="Разделы">
            {matches.map((index) => <Button key={index} variant="text" className="wf-self" aria-pressed={selected === index} onClick={() => setActive(index)}>{sections[index].name}</Button>)}
          </Panel>
          <Panel title={section?.title ?? "Ничего не найдено"}>
            {section ? <ol className="wf-help-steps">{section.steps.map((step) => <li key={step}>{step}</li>)}</ol> : <p className="wf-muted">Попробуйте другое слово.</p>}
            {selected === 0 ? <>
              <hr className="wf-rule" /><h3>Локальный режим</h3>
              <p className="wf-muted">Исходник и настройки хранятся в памяти вкладки до обновления. Предпросмотр отображает таблицы, списки задач, ссылки и блоки кода. Вместо изображений показываются их подписи.</p>
              <p className="wf-muted">В пробном задании можно проверить структуру Markdown и скачать отчёт. Для формирования DOCX нужен сервер обработки и файловый шлюз.</p>
              <div><ActionLink href="/jobs">Открыть задания ›</ActionLink></div>
            </> : section ? <div><ActionLink href={section.href}>{section.name} ›</ActionLink></div> : null}
          </Panel>
        </div>
      </div>
    </Screen>
  );
}
