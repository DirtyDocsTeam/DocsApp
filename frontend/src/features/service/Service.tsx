"use client";

import { useState } from "react";
import { ActionLink, Button, CheckboxField, Panel, Screen, SelectField, Table } from "@/components/Wireframe";

const metrics = [
  ["В очереди", "6 заданий", "2 задания с ошибками"], ["HTTP p95", "82 мс", "Цель: до 100 мс"],
  ["Доступность", "99,6%", "Цель: 99%"], ["Восстановление", "11 мин", "Цель: до 15 мин"],
];

export function Service({ manage = false }: { manage?: boolean }) {
  const [user, setUser] = useState("user-1042");
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [maintenance, setMaintenance] = useState(false);
  const [events, setEvents] = useState(false);
  const blocked = blockedUsers.includes(user);
  const journal = events ? <div className="wf-note" role="status"><strong>Журнал событий</strong><p>Демонстрационные данные. История операций станет доступна после подключения сервиса.</p></div> : null;

  if (manage) return (
    <Screen title="Управление сервисом" subtitle="Администрирование · стили, пользователи и доступ" back={<ActionLink href="/service">Состояние сервиса</ActionLink>}>
      <div className="wf-split wf-service-settings">
        <Panel>
          <div className="wf-row"><h2>Системные стили</h2><ActionLink href="/styles/new" variant="neutral">Добавить стиль</ActionLink></div>
          <Table columns={["Стиль", "Версия / статус", ""]} rows={[
            ["Отчёт по ГОСТ (демо)", "v0.1 · черновик", <ActionLink key="gost" href="/styles/copy/gost">Редактировать</ActionLink>],
            ["Документ организации", "v1.2 · опубликован", <ActionLink key="new-version" href="/styles/copy/standard">Новая версия</ActionLink>],
          ]} />
          <small>Опубликованный стиль изменяется через новую версию.</small>
          <div><ActionLink href="/service">Просмотреть задания</ActionLink></div>
          <div><Button variant="text" aria-expanded={events} onClick={() => setEvents((shown) => !shown)}>Журнал событий</Button></div>
          {journal}
        </Panel>
        <Panel title="Доступ пользователя">
          <SelectField label="Пользователь" value={user} onChange={(event) => setUser(event.target.value)}><option>user-1042</option><option>user-1043</option></SelectField>
          <p role="status">Роль: пользователь · доступ {blocked ? "заблокирован" : "активен"}</p>
          <Button onClick={() => setBlockedUsers((current) => blocked ? current.filter((id) => id !== user) : [...current, user])}>{blocked ? "Разблокировать" : "Заблокировать"}</Button>
          <small>Блокировка завершит сессии и отзовёт API-токены после подключения сервиса.</small>
          <hr className="wf-rule" /><h3>Режим работы</h3>
          <CheckboxField label="Техническое обслуживание" checked={maintenance} onChange={(event) => setMaintenance(event.target.checked)} />
          <small>{maintenance ? "В макете включён режим обслуживания." : "При включении новые задания не принимаются."}</small>
        </Panel>
      </div>
    </Screen>
  );

  return (
    <Screen title="Состояние сервиса" subtitle="Администрирование · демонстрационные данные за 24 часа"
      back={<Button variant="text" aria-expanded={events} onClick={() => setEvents((shown) => !shown)}>Журнал событий</Button>}
      action={<ActionLink href="/service/manage" variant="primary">Управление сервисом</ActionLink>}>
      <div className="wf-service-grid">
        <div className="wf-metrics">{metrics.map(([label, value, note]) => <Panel key={label}><small>{label}</small><strong>{value}</strong><small>{note}</small></Panel>)}</div>
        <div className="wf-split">
          <Panel title="Очередь обработки">
            <Table columns={["ID", "Операция", "Состояние", "Время"]} rows={[
              ["job-1042", "MD → DOCX", "Выполняется", "2,1 с"], ["job-1043", "Шаблон", "В очереди", "—"], ["job-1044", "Проверка", "В очереди", "—"],
            ]} />
            <div><ActionLink href="/jobs">Все задания</ActionLink></div>
            {journal}
          </Panel>
          <Panel title="Время конвертации">
            <Table columns={["Размер файла", "Время"]} rows={[["До 1 МБ", "3,8 с"], ["До 10 МБ", "12,2 с"]]} />
            <small>Целевое время: до 5 и 15 секунд соответственно.</small>
          </Panel>
        </div>
      </div>
    </Screen>
  );
}
