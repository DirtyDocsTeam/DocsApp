"use client";

import { ActionLink, Screen } from "@/components/Wireframe";
import { AccountTabs } from "../account/AccountTabs";
import { useDemoIdentity } from "../demo/DemoProvider";
import { JobList } from "./JobList";

export function JobHistory() {
  const { signedIn } = useDemoIdentity();

  return (
    <Screen title="Задания" subtitle={signedIn ? "Последние 100 заданий аккаунта" : "Пробные задания и примеры в этой вкладке"}
      action={<ActionLink href="/#convert" variant="primary">Создать документ</ActionLink>}>
      <div className="wf-layout-tabs">
        <AccountTabs current="/jobs" />
        <JobList />
      </div>
    </Screen>
  );
}
