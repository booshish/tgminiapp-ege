"use client";

import { ArrowRight, CircleHelp, Focus, Moon, Sun, UserRound } from "lucide-react";
import { ExamPicker, PageIntro } from "@/components/ui";
import { SubscriptionStatusCard } from "@/components/subscription-status-card";
import type { LearningState } from "@/lib/learning-events";
import type { Exam } from "@/lib/navigation";
import { usePhoneLayout } from "@/hooks/use-phone-layout";
import "./home-profile-mobile.css";

type Props = {
  state: LearningState;
  isPremium: boolean;
  demoAllowed: boolean;
  onToggleDemo: () => void;
  onExamChange: (exam: Exam) => void;
  onFontScale: (scale: LearningState["fontScale"]) => void;
  onThemeChange: (theme: "light" | "dark") => void;
  onFocusModeChange: (enabled: boolean) => void;
  onBreakReminderChange: (minutes: 90 | 120 | 0) => void;
  onRepetitionHours: (hours:24|72|168) => void;
  onHelp: () => void;
  onClear: () => boolean;
  onPremium: () => void;
};

export function ProfileScreen({
  state,
  isPremium,
  demoAllowed,
  onToggleDemo,
  onExamChange,
  onFontScale,
  onThemeChange,
  onFocusModeChange,
  onBreakReminderChange,
  onRepetitionHours,
  onHelp,
  onPremium,
}: Props) {
  const isPhone = usePhoneLayout();
  const repetitionSetting=<div key="repetition" className="setting-row">
    <div><h3>Повторное появление решённых заданий</h3><p>От последнего успешного решения каждой задачи. История и XP сохраняются.</p></div>
    <div className="segmented reminder-options" role="group" aria-label="Повторное появление решённых заданий">
      {([{value:24,label:"1 день"},{value:72,label:"3 дня"},{value:168,label:"1 неделя"}] as const).map(option=><button
        key={option.value} type="button" aria-pressed={(state.repetitionHours??72)===option.value}
        className={(state.repetitionHours??72)===option.value?"selected":""}
        onClick={()=>onRepetitionHours(option.value)}>{option.label}</button>)}
    </div>
  </div>;
  const textSetting = (
    <div key="text" data-setting="text" className="setting-row">
      <div>
        <h3>Размер текста</h3>
        <p>Выбери удобный размер для чтения.</p>
      </div>
      <div className="segmented font-options" role="group" aria-label="Размер текста">
        <button
          aria-pressed={state.fontScale === "standard"}
          className={state.fontScale === "standard" ? "selected" : ""}
          onClick={() => onFontScale("standard")}
        >
          Обычный
        </button>
        <button
          aria-pressed={state.fontScale === "large"}
          className={state.fontScale === "large" ? "selected" : ""}
          onClick={() => onFontScale("large")}
        >
          Крупный
        </button>
        <button
          aria-pressed={state.fontScale === "huge"}
          className={state.fontScale === "huge" ? "selected" : ""}
          onClick={() => onFontScale("huge")}
        >
          Очень крупный
        </button>
      </div>
    </div>
  );

  const appearanceSetting = (
    <div key="appearance" data-setting="appearance" className="setting-row appearance-setting">
      <div>
        <h3>Оформление</h3>
        <p id="appearance-description">
          Для всех страниц, включая концентрацию. Выбор сохраняется в этом браузере.
        </p>
      </div>
      <div
        className="segmented theme-options"
        role="group"
        aria-label="Тема оформления"
        aria-describedby="appearance-description"
      >
        {([
          { value: "light", label: "Светлая", icon: Sun },
          { value: "dark", label: "Тёмная", icon: Moon },
        ] as const).map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            className={state.theme === value ? "selected" : ""}
            aria-pressed={state.theme === value}
            onClick={() => onThemeChange(value)}
          >
            <Icon size={18} aria-hidden="true" />
            <span>{label}</span>
          </button>
        ))}
      </div>
    </div>
  );

  const focusSetting = (
    <div key="focus" data-setting="focus" className="setting-row focus-setting">
      <div>
        <h3><Focus size={19} aria-hidden="true" /> Режим концентрации</h3>
        <p id="focus-description">
          Убирает лишние панели в заданиях и теории. Кнопка «Выйти» остаётся вверху страницы.
        </p>
      </div>
      <button
        type="button"
        className="focus-switch"
        role="switch"
        aria-checked={state.focusMode}
        aria-label="Режим концентрации"
        aria-describedby="focus-description"
        onClick={() => onFocusModeChange(!state.focusMode)}
      >
        <span className="focus-switch-track" aria-hidden="true"><span /></span>
        <span>{state.focusMode ? "Включён" : "Выключен"}</span>
      </button>
    </div>
  );

  const breaksSetting = (
    <div key="breaks" data-setting="breaks" className="setting-row appearance-setting">
      <div>
        <h3>Напоминания о перерыве</h3>
        <p id="break-description">
          После непрерывной работы, без прерывания решения. После 15 минут
          неактивности отсчёт начинается заново.
        </p>
      </div>
      <div className="segmented reminder-options" role="group" aria-label="Интервал напоминания о перерыве" aria-describedby="break-description">
        {([
          { value: 90, label: "1,5 часа" },
          { value: 120, label: "2 часа" },
          { value: 0, label: "Выкл." },
        ] as const).map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={state.breakReminderMinutes === option.value}
            className={state.breakReminderMinutes === option.value ? "selected" : ""}
            onClick={() => onBreakReminderChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );

  const helpSection = (
    <section key="help" className="settings-card profile-help">
      <h2><CircleHelp size={22} aria-hidden="true" /> Помощь и объяснения</h2>
      <p>Ответы о начислении XP, цвете шкал, сериях и самопроверке.</p>
      <button type="button" className="text-button" onClick={onHelp}>
        Открыть справку <ArrowRight size={18} aria-hidden="true" />
      </button>
    </section>
  );

  const accountSection = (
    <section key="account" className="profile-card">
      <div className="profile-heading">
        <span className="profile-avatar">
          <UserRound size={30} />
        </span>
        <div>
          <h2>Гостевой профиль</h2>
          <p>Авторизация и синхронизация ещё не подключены.</p>
        </div>
      </div>
      <h2>Моя подготовка</h2>
      <ExamPicker exam={state.exam} onChange={onExamChange} />
    </section>
  );

  const settingsSection = (
    <section key="settings" className="settings-card profile-settings">
      <h2>Настройки</h2>
      {isPhone
        ? [appearanceSetting, focusSetting, breaksSetting, textSetting, repetitionSetting]
        : [textSetting, appearanceSetting, focusSetting, breaksSetting, repetitionSetting]}

    </section>
  );

  const subscriptionSection = (
    <SubscriptionStatusCard key="subscription" onPremium={onPremium} developerPreview={isPremium} />
  );


  return (
    <>
      <PageIntro eyebrow="ЛИЧНОЕ ПРОСТРАНСТВО" title="Мой профиль">
        Подготовка и настройки на этом устройстве.
      </PageIntro>
      <div className="profile-screen-layout">
        {isPhone
          ? [accountSection, settingsSection, subscriptionSection, helpSection]
          : [helpSection, accountSection, settingsSection, subscriptionSection]}
      </div>
      {demoAllowed && (
        <section className="developer-panel">
          <h2>Режим для разработчика</h2>
          <p>
            Переключатель показывает интерфейс Плюса без покупки. Доступ
            управляется в браузере и не защищён сервером. После перезагрузки
            снова включается Free.
          </p>
          <button className="button button-secondary" onClick={onToggleDemo}>
            {isPremium
              ? "Вернуться в Free"
              : "Включить демонстрацию Плюса"}
          </button>
        </section>
      )}
    </>
  );
}
