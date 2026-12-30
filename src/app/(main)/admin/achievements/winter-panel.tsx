"use client";
import { useState, useTransition } from "react";
import Link from "next/link";
import { setWinterGreeting } from "@/lib/actions/winter";
import { Button } from "@/components/ui/button";
import { WinterBug } from "@/components/winter/winter-bug";

export function WinterPanel({
  enabled,
  count,
}: {
  enabled: boolean;
  count: number;
}) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  return (
    <section
      aria-label="Новогоднее поздравление"
      className="mt-6 rounded-2xl border-2 border-violet-200 bg-violet-50 p-5 text-neutral-700"
    >
      <div className="flex flex-wrap items-center gap-3">
        <WinterBug size={64} />
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-extrabold">Баг Мороз · 2027</h2>
          <p className="font-bold" role="status">
            {enabled ? "Поздравление включено" : "Поздравление выключено"} ·
            Получили награду: {count}
          </p>
        </div>
      </div>
      <p className="mt-2">
        При открытии уроков поздравление увидят ученики всех групп, которые ещё
        не получили подарок. После выключения награда останется в коллекции и
        профиле.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button
          variant={enabled ? "secondaryOutline" : "secondary"}
          disabled={pending}
          onClick={() => {
            setFailed(false);
            start(async () => {
              try {
                await setWinterGreeting(!enabled);
              } catch {
                setFailed(true);
              }
            });
          }}
        >
          {pending
            ? "Сохраняем…"
            : enabled
              ? "Выключить поздравление"
              : "Включить поздравление"}
        </Button>
        <Button asChild variant="default">
          <Link href="/holiday" prefetch={false}>
            Предпросмотр
          </Link>
        </Button>
      </div>
      {failed && (
        <p role="alert" className="mt-3 font-bold">
          Не удалось сохранить. Обнови страницу и попробуй снова.
        </p>
      )}
    </section>
  );
}
