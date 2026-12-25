"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";
import { useT } from "@/components/i18n/text";
import { useDirection } from "@/components/direction";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { applyTextSize, storedTextSize, type TextSize } from "@/lib/text-size";

const THEMES = [
  { id: "light", icon: Sun, labelKey: "appearance.themeLight" },
  { id: "dark", icon: Moon, labelKey: "appearance.themeDark" },
  { id: "system", icon: Monitor, labelKey: "appearance.themeSystem" },
] as const;

const TEXT_SIZES = [
  { id: "small", labelKey: "appearance.textSizeSmall" },
  { id: "medium", labelKey: "appearance.textSizeMedium" },
  { id: "large", labelKey: "appearance.textSizeLarge" },
] as const;

/**
 * Appearance settings surface (Stage 6E). Theme via the existing
 * next-themes provider, language/direction via the existing direction
 * provider. All copy from the bilingual dictionary; no schema change.
 */
export function AppearanceView() {
  const t = useT();
  const { theme, setTheme } = useTheme();
  const { direction, setDirection } = useDirection();
  const [applied, setApplied] = useState(false);
  const [textSize, setTextSize] = useState<TextSize>("medium");

  useEffect(() => {
    setTextSize(storedTextSize());
  }, []);

  function chooseTextSize(id: TextSize) {
    setTextSize(id);
    applyTextSize(id);
    setApplied(true);
  }

  function chooseTheme(id: string) {
    setTheme(id);
    setApplied(true);
  }

  function chooseDirection(next: "ltr" | "rtl") {
    setDirection(next);
    setApplied(true);
  }

  function resetDefaults() {
    setTheme("system");
    setDirection("ltr");
    setTextSize("medium");
    applyTextSize("medium");
    setApplied(true);
  }

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold">{t("appearance.heading")}</h1>

      <section>
        <h2 className="text-lg font-semibold">{t("appearance.themeHeading")}</h2>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t("appearance.themeHeading")}>
          {THEMES.map(({ id, icon: Icon, labelKey }) => (
            <Button
              key={id}
              type="button"
              role="radio"
              aria-checked={theme === id}
              aria-label={t("appearance.ariaThemeOption").replace("{theme}", t(labelKey))}
              variant={theme === id ? "default" : "outline"}
              onClick={() => chooseTheme(id)}
              className={cn(theme === id && "ring-2 ring-primary/40")}
            >
              <Icon className="me-1 h-4 w-4" aria-hidden="true" />
              {t(labelKey)}
            </Button>
          ))}
        </div>
        <p className="mt-2 text-sm text-muted-foreground">{t("appearance.themeNote")}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t("appearance.themeSystemHint")}</p>
      </section>

      <section>
        <h2 className="text-lg font-semibold">{t("appearance.textSizeLabel")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("accessibility.intro")}</p>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t("appearance.textSizeLabel")}>
          {TEXT_SIZES.map(({ id, labelKey }) => (
            <Button
              key={id}
              type="button"
              role="radio"
              aria-checked={textSize === id}
              variant={textSize === id ? "default" : "outline"}
              onClick={() => chooseTextSize(id)}
              className={cn(textSize === id && "ring-2 ring-primary/40")}
            >
              {t(labelKey)}
            </Button>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">{t("settings.language")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("settings.languageDesc")}</p>
        <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={t("settings.language")}>
          <Button
            type="button"
            role="radio"
            aria-checked={direction === "ltr"}
            variant={direction === "ltr" ? "default" : "outline"}
            onClick={() => chooseDirection("ltr")}
          >
            English
          </Button>
          <Button
            type="button"
            role="radio"
            aria-checked={direction === "rtl"}
            variant={direction === "rtl" ? "default" : "outline"}
            onClick={() => chooseDirection("rtl")}
          >
            العربية
          </Button>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" variant="outline" onClick={resetDefaults}>
          {t("appearance.resetButton")}
        </Button>
        {applied ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t("appearance.appliedLine")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
