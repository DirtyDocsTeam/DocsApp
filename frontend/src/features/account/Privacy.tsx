"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, Panel, Screen, Table } from "@/components/Wireframe";
import { useDemoJobs, useWorkspaceDraft } from "../demo/DemoProvider";
import { useTemplateDemo } from "../templates/TemplateDemoProvider";
import { AccountTabs } from "./AccountTabs";

export function Privacy({ deleting = false }: { deleting?: boolean }) {
  const router = useRouter();
  const { jobs, clearFiles } = useDemoJobs();
  const { draft } = useWorkspaceDraft();
  const { result, setResult } = useTemplateDemo();
  const [policy, setPolicy] = useState(false);
  const documents = jobs.filter((job) => !job.filesRemoved).length + (result?.rows.length ?? 0);

  if (deleting) return (
    <Screen title="Удалить все мои файлы?" subtitle="Аккаунт · Конфиденциальность" back={<ActionLink href="/privacy">Назад</ActionLink>}>
      <Panel title={`Будут удалены файлы в этой вкладке: документов — ${documents}, вложений — ${draft.attachments.length}`} className="wf-center">
        <p>Восстановить файлы не получится. Для новой обработки потребуется загрузить исходники.</p>
        <small>Стили, шаблоны и аккаунт сохранятся.</small>
        <div className="wf-pair"><ActionLink href="/privacy" variant="neutral">Отмена</ActionLink>
          <Button variant="primary" onClick={() => { clearFiles(); setResult(null); router.push("/privacy"); }}>Удалить файлы</Button>
        </div>
      </Panel>
    </Screen>
  );

  return (
    <Screen title="Конфиденциальность" subtitle="Аккаунт · управление файлами и данными" back={<ActionLink href="/jobs">К документам</ActionLink>}>
      <div className="wf-layout-tabs">
        <AccountTabs current="/privacy" />
        <div className="wf-split">
          <Panel title="Хранение файлов">
            <Table columns={["Файлы", "Автоматическое удаление"]} rows={[
              ["Исходные документы", "Через 3 часа"], ["Готовые документы и отчёты", "Через 3 часа"], ["Вложения", "Через 7 дней"],
            ]} />
            <small>Можно удалить файлы раньше.</small>
            <div><ActionLink href="/privacy/delete" variant="neutral">Удалить все мои файлы</ActionLink></div>
          </Panel>
          <Panel title="Доступ к данным">
            <p>Файлы доступны только в вашем аккаунте. В демонстрационном режиме файлы остаются в браузере.</p>
            <div><Button variant="text" aria-expanded={policy} onClick={() => setPolicy((open) => !open)}>Политика конфиденциальности</Button></div>
            {policy ? <div className="wf-note"><p>Демонстрационные документы и настройки хранятся в памяти вкладки до обновления страницы.</p></div> : null}
            <div><ActionLink href="/account">Управлять API-токенами</ActionLink></div>
          </Panel>
        </div>
      </div>
    </Screen>
  );
}
