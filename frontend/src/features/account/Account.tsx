"use client";

import { useState } from "react";
import { ActionLink, Button, InputField, Panel, Screen, Table } from "@/components/Wireframe";
import { createDemoId, useDemoTokens } from "../demo/DemoProvider";
import { AccountTabs } from "./AccountTabs";

export function Account() {
  const { tokens, setTokens } = useDemoTokens();
  const [name, setName] = useState("Локальный скрипт");
  const [created, setCreated] = useState<{ name: string; key: string } | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const target = tokens.find((token) => token.id === revoking);

  if (created) return (
    <Screen title="Токен создан" subtitle="Аккаунт · API-токены" back={<Button variant="text" onClick={() => setCreated(null)}>К списку токенов</Button>}>
      <Panel title={created.name} className="wf-center">
        <p>Скопируйте токен. Полное значение показывается только сейчас.</p>
        <div className="wf-row wf-file">
          <div><code>{created.key}</code><p><small>Демонстрационный API-токен</small></p></div>
          <Button variant="text" onClick={async () => {
            try { await navigator.clipboard.writeText(created.key); setCopied("Скопировано."); }
            catch { setCopied("Выделите токен и скопируйте вручную."); }
          }}>Скопировать</Button>
        </div>
        {copied ? <p role="status">{copied}</p> : null}
        <small>Токен из макета не предоставляет доступ к API.</small>
        <Button variant="primary" onClick={() => { setCreated(null); setCopied(""); }}>Я сохранил токен</Button>
      </Panel>
    </Screen>
  );

  if (target) return (
    <Screen title="Отозвать токен?" subtitle="Аккаунт · API-токены" back={<Button variant="text" onClick={() => setRevoking(null)}>К списку токенов</Button>}>
      <Panel title={target.name} className="wf-center">
        <p>Приложения с этим токеном сразу потеряют доступ к API.</p>
        <small>Для повторного подключения создайте новый токен.</small>
        <div className="wf-pair">
          <Button onClick={() => setRevoking(null)}>Отмена</Button>
          <Button variant="primary" onClick={() => {
            setTokens((current) => current.map((item) => item.id === target.id ? { ...item, revoked: true } : item));
            setRevoking(null);
          }}>Отозвать токен</Button>
        </div>
      </Panel>
    </Screen>
  );

  return (
    <Screen title="API-токены" subtitle="Аккаунт · доступ для приложений и скриптов" back={<ActionLink href="/jobs">Мои документы</ActionLink>}>
      <div className="wf-layout-tabs">
        <AccountTabs current="/account" />
        <div className="wf-split">
          <Panel title="Активные токены">
            <Table columns={["Название", "Последний вызов", ""]} rows={tokens.filter((item) => !item.revoked).map((item) => [
              item.name, "—", <Button key={item.id} variant="text" onClick={() => setRevoking(item.id)}>Отозвать</Button>,
            ])} />
            <p className="wf-muted">Ограничение: 100 запросов в минуту.</p>
            <div><ActionLink href="/help/api">Документация API</ActionLink></div>
          </Panel>
          <Panel title="Создать токен">
            <form className="wf-flow wf-full-form" onSubmit={(event) => {
              event.preventDefault();
              if (!name.trim()) return;
              const id = createDemoId();
              const tokenName = name.trim();
              setTokens((current) => [...current, { id, name: tokenName, jobs: "read", themes: "read", revoked: false }]);
              setCreated({ name: tokenName, key: `dd_demo_${id.replaceAll("-", "").slice(0, 16)}` });
            }}>
              <InputField label="Название" value={name} required maxLength={80} onChange={(event) => setName(event.target.value)} />
              <Button variant="primary" type="submit" disabled={!name.trim()}>Создать токен</Button>
              <small>Полное значение показывается один раз.</small>
            </form>
          </Panel>
        </div>
      </div>
    </Screen>
  );
}
