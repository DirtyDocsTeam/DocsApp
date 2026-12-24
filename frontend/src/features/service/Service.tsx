"use client";

import { ActionLink, Button, Panel, Screen, Table } from "@/components/Wireframe";
import { apiEnabled } from "../api/graphql";
import { useDemoIdentity } from "../demo/DemoProvider";

export function Service({ manage = false }: { manage?: boolean }) {
  const { server: { workspace, phase, refresh } } = useDemoIdentity();
  const status = !apiEnabled ? "Не настроено" : phase === "offline" ? "Сервер недоступен" :
    workspace ? "Подключено" : "Требуется вход";

  return (
    <Screen title="Состояние сервиса" subtitle={manage ? "Управление сервисом недоступно в веб-клиенте." : undefined}
      back={<ActionLink href="/">На главную</ActionLink>}>
      <div className="wf-split">
        <Panel title="Возможности">
          <Table columns={["Операция", "Доступность"]} rows={[
            ["Редактор и проверка Markdown", "В браузере"], ["Печать в PDF", "В браузере"],
            ["История и стили аккаунта", status], ["Передача файлов", "Шлюз недоступен"],
          ]} />
        </Panel>
        <Panel title={workspace ? "Серверный режим" : "Локальный режим"}>
          <p>Черновик и шаблоны находятся в памяти вкладки до перезагрузки.</p>
          {apiEnabled ? <Button onClick={() => void refresh()}>Обновить состояние</Button> : null}
          {apiEnabled && !workspace ? <ActionLink href="/login">Войти в аккаунт</ActionLink> : null}
          <ActionLink href="/help">Справка</ActionLink>
        </Panel>
      </div>
    </Screen>
  );
}
