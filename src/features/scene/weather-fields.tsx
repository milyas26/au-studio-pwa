import { tr } from "@/lib/ui-language";
import { useId, type ReactNode } from "react";
import { conditionLabels } from "@/features/simulator/apps/shared/weather-labels";
import { weatherConditions, type SceneWeather } from "@/types/story";
import { cn } from "~/lib/cn";

/** The weather as typed: numbers stay text until Simpan, so "-" and an empty field can be typed. */
export interface WeatherDraft {
  /** Empty: the same as the scene before. */
  condition: SceneWeather["condition"] | "";
  city: string;
  temp: string;
  high: string;
  low: string;
  rain: string;
  alert: string;
}

const text = (n: number | undefined) => (n === undefined ? "" : String(n));
const DEFAULT_TEMP = 30;

export const weatherDraft = (w: SceneWeather | undefined): WeatherDraft => ({
  condition: w?.condition ?? "",
  city: w?.city ?? "",
  temp: text(w?.tempC ?? DEFAULT_TEMP),
  high: text(w?.highC),
  low: text(w?.lowC),
  rain: text(w?.rainPct),
  alert: w?.alert ?? "",
});

const number = (s: string) => (s.trim() === "" || Number.isNaN(Number(s)) ? undefined : Math.round(Number(s)));

export function weatherOf(d: WeatherDraft): SceneWeather | undefined {
  if (!d.condition) return undefined;
  const rain = number(d.rain);
  return {
    condition: d.condition,
    city: d.city.trim(),
    tempC: number(d.temp) ?? DEFAULT_TEMP,
    highC: number(d.high),
    lowC: number(d.low),
    rainPct: rain === undefined ? undefined : Math.min(100, Math.max(0, rain)),
    alert: d.alert.trim() || undefined,
  };
}

const field = "min-h-11 w-full rounded-xl border bg-background px-3.5 text-body outline-none focus:border-brand";

function Labelled({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block px-1 text-caption font-medium text-muted-foreground">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

/** The studio's scene weather (scene-weather.tsx) with the phone's own controls: the sheet covers the studio's lists. */
export function WeatherFields({ value, onChange, location }: { value: WeatherDraft; onChange: (w: WeatherDraft) => void; location: string }) {
  const set = (patch: Partial<WeatherDraft>) => onChange({ ...value, ...patch });
  const input = (key: "city" | "temp" | "high" | "low" | "rain" | "alert", label: string, placeholder?: string) => (
    <Labelled label={label}>
      {(id) => (
        <input
          id={id}
          value={value[key]}
          onChange={(e) => set({ [key]: e.target.value })}
          placeholder={placeholder}
          // Not inputMode numeric: iPhone's number pad has no minus sign.
          type={key === "city" || key === "alert" ? "text" : "number"}
          step={1}
          autoComplete="off"
          className={field}
        />
      )}
    </Labelled>
  );
  return (
    <div className="space-y-3">
      <Labelled label={tr("Cuaca")}>
        {(id) => (
          <select
            id={id}
            value={value.condition}
            onChange={(e) => {
              const condition = weatherConditions.find((c) => c === e.target.value) ?? "";
              // First time: the city is where the scene is, as in the studio.
              set({ condition, city: !value.condition && condition && !value.city ? location.trim() : value.city });
            }}
            className={cn(field, !value.condition && "text-muted-foreground")}
          >
            <option value="">{tr("Ikut scene sebelumnya")}</option>
            {weatherConditions.map((c) => (
              <option key={c} value={c}>
                {tr(conditionLabels[c])}
              </option>
            ))}
          </select>
        )}
      </Labelled>
      {value.condition && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {input("city", tr("Kota"))}
            {input("temp", tr("Suhu (°C)"), String(DEFAULT_TEMP))}
            {input("high", tr("Tertinggi"), tr("otomatis"))}
            {input("low", tr("Terendah"), tr("otomatis"))}
          </div>
          {input("rain", tr("Potensi hujan (%)"), tr("otomatis"))}
          {input("alert", tr("Peringatan cuaca"), tr("mis. Peringatan Hujan Lebat"))}
          <p className="px-1 text-caption text-muted-foreground">{tr("Berlaku sampai scene lain mengubahnya.")}</p>
        </>
      )}
    </div>
  );
}
