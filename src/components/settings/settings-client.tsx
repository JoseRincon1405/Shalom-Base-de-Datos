"use client";

import { Contrast, Eye, Moon, RotateCcw, Sun, Type } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { usePreferences } from "@/components/providers/preferences-provider";
import {
  FONT_SCALE_OPTIONS,
  THEME_OPTIONS,
  type Theme,
} from "@/lib/preferences";
import { cn } from "@/lib/utils";

const THEME_ICONS = {
  dark: Moon,
  light: Sun,
  contrast: Contrast,
} satisfies Record<Theme, typeof Moon>;

export function SettingsClient() {
  const { theme, fontScale, setTheme, setFontScale, reset } = usePreferences();

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-zinc-50">
          Ajustes de accesibilidad
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Adapta la apariencia del sistema a tus necesidades visuales.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Tema"
            description="Cambia los colores de toda la aplicación."
          />
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="Tema">
              {THEME_OPTIONS.map((option) => {
                const Icon = THEME_ICONS[option.value];
                const selected = theme === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTheme(option.value)}
                    className={cn(
                      "flex min-h-28 flex-col items-start gap-2 rounded-xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60",
                      selected
                        ? "border-gold/60 bg-gold/10 gold-ring"
                        : "border-line bg-ink-950/40 hover:border-gold/30 hover:bg-gold/5",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-5 w-5",
                        selected ? "text-gold-soft" : "text-zinc-500",
                      )}
                    />
                    <span
                      className={cn(
                        "text-sm font-medium",
                        selected ? "text-gold-soft" : "text-zinc-200",
                      )}
                    >
                      {option.label}
                    </span>
                    <span className="text-[11px] leading-snug text-zinc-500">
                      {option.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            title="Tamaño de la fuente"
            description="Aumenta el texto para leerlo con más comodidad."
          />
          <CardContent>
            <div
              className="grid grid-cols-2 gap-3 sm:grid-cols-4"
              role="group"
              aria-label="Tamaño de la fuente"
            >
              {FONT_SCALE_OPTIONS.map((option) => {
                const selected = fontScale === option.value;

                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setFontScale(option.value)}
                    className={cn(
                      "flex min-h-28 flex-col items-center justify-center gap-1 rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/60",
                      selected
                        ? "border-gold/60 bg-gold/10 gold-ring"
                        : "border-line bg-ink-950/40 hover:border-gold/30 hover:bg-gold/5",
                    )}
                  >
                    <Type
                      className={cn(
                        "h-6 w-6",
                        selected ? "text-gold-soft" : "text-zinc-500",
                      )}
                    />
                    <span
                      className={cn(
                        "text-xs font-medium",
                        selected ? "text-gold-soft" : "text-zinc-200",
                      )}
                    >
                      {option.label}
                    </span>
                    <span className="text-[11px] text-zinc-500">
                      {option.percent}
                    </span>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold-soft">
              <Eye className="h-4 w-4" />
            </span>
            <div>
              <p className="text-sm font-medium text-zinc-100">
                Preferencias guardadas en este dispositivo
              </p>
              <p className="mt-0.5 text-xs text-zinc-500">
                Los cambios se aplican de inmediato y se conservan al volver a
                abrir la aplicación en este navegador.
              </p>
            </div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={reset}
            className="shrink-0"
          >
            Restablecer
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
