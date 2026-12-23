"use client";

import { ActionLink, Panel, Screen, Table } from "@/components/Wireframe";
import { useDemoIdentity } from "../demo/DemoProvider";
import { formatDate } from "../demo/demo-jobs";
import { AccountTabs } from "./AccountTabs";

export function Account() {
  const { server: { workspace } } = useDemoIdentity();
  return (
    <Screen title="Профиль" subtitle={workspace?.email ?? "Локальный режим"}>
      <div className="wf-layout-tabs">
        <AccountTabs current="/account" />
        {workspace ? <div className="wf-split">
          <Panel title="API-токены">
            {workspace.tokens.length ? <Table columns={["Создан", "Истекает"]}
              rows={workspace.tokens.map((token) => [formatDate(token.created), formatDate(token.expires)])} />
              : <p className="wf-muted">Токенов пока нет.</p>}
            <small>Сервер предоставляет только сведения о сроках действия токенов.</small>
          </Panel>
          <Panel title="Сеанс">
            <p>Перед выходом скачайте черновик. После выхода он исчезнет из вкладки.</p>
            <form method="post" action="/auth/logout"><button className="wf-button wf-neutral">Выйти из аккаунта</button></form>
          </Panel>
        </div> : <Panel title="Аккаунт DirtyDocs">
          <p>Войдите, чтобы просмотреть API-токены и историю заданий.</p>
          <ActionLink href="/login" variant="primary">Перейти ко входу</ActionLink>
        </Panel>}
      </div>
    </Screen>
  );
}
