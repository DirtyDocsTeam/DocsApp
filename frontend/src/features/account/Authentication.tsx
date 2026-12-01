"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ActionLink, Button, CheckboxField, InputField, Panel, Screen } from "@/components/Wireframe";
import { useDemoIdentity } from "../demo/DemoProvider";

export function Authentication({ mode }: { mode: "login" | "register" | "recover" | "confirm" }) {
  const router = useRouter();
  const { setSignedIn } = useDemoIdentity();
  const [notice, setNotice] = useState("");
  const register = mode === "register";
  const recover = mode === "recover";
  const confirm = mode === "confirm";
  const title = register ? "Регистрация" : recover ? "Восстановление пароля" : confirm ? "Подтвердите электронную почту" : "Вход";
  const subtitle = register ? "Создайте аккаунт для сохранения стилей и документов." : recover ? "Укажите адрес, связанный с аккаунтом." :
    confirm ? "Завершите регистрацию аккаунта." : "Сохраните стили, шаблоны и историю документов.";

  function openDemoAccount() {
    setSignedIn(true);
    router.push("/jobs");
  }

  return (
    <Screen className="wf-auth-screen" title={title} subtitle={subtitle} back={!confirm ? <ActionLink href={mode === "login" ? "/" : "/login"}>{mode === "login" ? "Продолжить без входа" : "Назад ко входу"}</ActionLink> : undefined}>
      {confirm ? (
        <Panel title="Письмо отправлено" className="wf-center">
          <p>Так выглядит подтверждение адреса после регистрации.</p>
          <p className="wf-muted">В демонстрационном режиме письма не отправляются.</p>
          <div><Button variant="text" onClick={() => setNotice("Повторная отправка станет доступна после подключения Keycloak.")}>Отправить письмо ещё раз</Button></div>
          {notice ? <p role="status">{notice}</p> : null}
          <ActionLink href="/login" variant="primary">Вернуться ко входу</ActionLink>
        </Panel>
      ) : (
        <Panel className="wf-narrow wf-form-card">
          <form className="wf-flow wf-full-form" onSubmit={(event) => {
            event.preventDefault();
            if (recover) setNotice("В демонстрационном режиме письмо не отправляется.");
            else if (register) router.push("/register/confirm");
            else openDemoAccount();
          }}>
            <InputField label="Электронная почта" type="email" autoComplete="off" placeholder="name@example.com" required={recover || register} />
            {!recover ? <InputField label="Пароль" type="password" autoComplete="off" placeholder="••••••••••••" required={register} /> : null}
            {register ? <>
              <small>Используйте буквы, цифры и символы.</small><CheckboxField label="Принимаю условия сервиса" required />
              <ActionLink href="/privacy">Политика конфиденциальности</ActionLink>
            </> : recover ? null : <ActionLink href="/recover">Забыли пароль?</ActionLink>}
            <Button variant="primary" type="submit">{register ? "Создать аккаунт" : recover ? "Отправить инструкцию" : "Войти"}</Button>
            {mode === "login" ? <>
              <hr className="wf-rule" />
              <div className="wf-pair"><Button onClick={() => setNotice("Вход через Google появится после подключения Keycloak.")}>Google</Button><Button onClick={() => setNotice("Вход через GitHub появится после подключения Keycloak.")}>GitHub</Button></div>
              <ActionLink href="/register">Создать аккаунт</ActionLink>
            </> : <ActionLink href="/login">{register ? "Уже есть аккаунт? Войти" : "Вернуться ко входу"}</ActionLink>}
            {notice ? <div className="wf-note" role="status"><strong>{recover ? "Проверьте почту" : "Вход через провайдера"}</strong><p>{notice}</p></div> : null}
            <small>Демонстрационный режим. Используйте вымышленные данные.</small>
          </form>
        </Panel>
      )}
    </Screen>
  );
}
