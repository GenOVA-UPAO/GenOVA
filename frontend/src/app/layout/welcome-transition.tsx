import * as m from "motion/react-m";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useCurrentUser } from "@/core/auth/auth-store";
import { EASE_IN_OUT, EASE_OUT } from "@/core/components/brand/brand-easing";
import { BrandMotionProvider } from "@/core/components/brand/brand-motion-provider";
import { useSkippableTimer } from "@/core/lib/use-skippable-timer";

import { WelcomeStory } from "./welcome-story";
import { WELCOME } from "./welcome-timing";

const LEAVE_S = 0.5;

const rise = (delay: number) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.45, ease: EASE_OUT, delay },
});

/**
 * Bienvenida a pantalla completa al iniciar sesión, sobre el azul UPAO: las fases 5E
 * entran en el OVA y aparece el saludo. Dura ~3 s y se salta con cualquier tecla, clic
 * o toque. El saludo se anuncia (role="status").
 */
export function WelcomeTransition({ onDone }: Readonly<{ onDone: () => void }>) {
  const { t } = useTranslation("shell");
  const user = useCurrentUser();
  const firstName = user?.full_name?.trim().split(/\s+/)[0];
  const [leaving, setLeaving] = useState(false);
  useSkippableTimer(WELCOME.done * 1000, () => {
    setLeaving(true);
  });

  // Aviso único: al terminar el fundido o, si no llega (pestaña oculta), por tiempo.
  const done = useRef(false);
  const finish = useRef(onDone);
  useEffect(() => {
    finish.current = onDone;
  }, [onDone]);
  const close = useCallback(() => {
    if (done.current) return;
    done.current = true;
    finish.current();
  }, []);
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(close, LEAVE_S * 1000 + 300);
    return () => {
      window.clearTimeout(timer);
    };
  }, [leaving, close]);

  return (
    <BrandMotionProvider>
      <m.div
        role="status"
        className="genova-welcome fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-brand-surface px-6 text-brand-surface-foreground"
        initial={false}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: LEAVE_S, ease: EASE_IN_OUT }}
        onAnimationComplete={() => {
          if (leaving) close();
        }}
      >
        <m.div
          className="flex flex-col items-center text-center"
          animate={leaving ? { y: -16 } : { y: 0 }}
          transition={{ duration: LEAVE_S, ease: EASE_IN_OUT }}
        >
          <WelcomeStory />
          <m.p className="font-display text-3xl font-semibold tracking-tight text-pretty" {...rise(WELCOME.greeting)}>
            {firstName ? t("hola_nombre", { name: firstName }) : t("te_damos_la_bienvenida")}
          </m.p>
          <m.p className="mt-2 text-base text-brand-surface-foreground/90" {...rise(WELCOME.subtitle)}>
            {t("tu_espacio_esta_listo")}
          </m.p>
        </m.div>
      </m.div>
    </BrandMotionProvider>
  );
}
