"use client";

import { ActionLink, Panel, Screen } from "@/components/Wireframe";
import { apiEnabled } from "../api/graphql";
import { useDemoIdentity } from "../demo/DemoProvider";

export function Authentication({ mode }: { mode: "login" | "register" | "recover" | "confirm" }) {
  const { signedIn } = useDemoIdentity();
  const register = mode === "register";
  const title = {
    login: "Вход в DirtyDocs", register: "Регистрация", recover: "Восстановление пароля", confirm: "Подтверждение почты",
  }[mode];

  return (
    <Screen title={signedIn ? "Вы вошли в DirtyDocs" : title} className="auth-screen">
      <Panel className="wf-narrow">
        {signedIn ? <ActionLink href="/account" variant="primary">Открыть профиль</ActionLink> : <>
          <p>{mode === "recover" ? "На странице входа выберите «Забыли пароль?» и следуйте инструкциям." :
            mode === "confirm" ? "Перейдите по ссылке из письма и вернитесь к входу." :
            "Аккаунт даёт доступ к вашим заданиям, стилям и коллекциям."}</p>
          {apiEnabled ? <>
            <a className="wf-button wf-primary" href={register ? "/auth/register" : "/auth/login"}>
              {register ? "Зарегистрироваться" : "Войти"} через Keycloak
            </a>
            <div className="wf-inline wf-between">
              <ActionLink href={register ? "/login" : "/register"}>{register ? "Уже есть аккаунт" : "Создать аккаунт"}</ActionLink>
              {mode === "login" ? <ActionLink href="/recover">Забыли пароль?</ActionLink> : null}
            </div>
            <small>Перед переходом сохраните черновик на устройстве.</small>
          </> : <p className="wf-muted">Вход доступен при подключении к серверу. Сейчас можно работать с документами в этой вкладке.</p>}
          <ActionLink href="/" variant="neutral">Продолжить без входа</ActionLink>
        </>}
      </Panel>
    </Screen>
  );
}
