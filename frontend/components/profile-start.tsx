"use client";

import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { RUBROS_RIEGO, sugerenciasRiego } from "@/lib/riego-pilot";

type RubroId = typeof RUBROS_RIEGO[number]["id"];

const descriptions: Record<RubroId, string> = {
  equipos: "Kits, accesorios y equipos para riego por goteo.",
  instalacion: "Instalación, puesta en marcha y mantenimiento de sistemas de riego.",
  asistencia: "Acompañamiento a productores y uso eficiente del agua.",
};

export function ProfileStart({ onApply }: { onApply: (keywords: string[], codes: string[]) => void }) {
  const [selection, setSelection] = useState<RubroId[]>([]);
  const [applied, setApplied] = useState(false);
  const selected = sugerenciasRiego(selection);

  function toggle(id: RubroId) {
    setSelection((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
    setApplied(false);
  }

  function apply() {
    onApply(selected.flatMap((item) => [...item.keywords]), selected.flatMap((item) => [...item.codes]));
    setApplied(true);
  }

  return (
    <Card className="p-4 sm:p-5">
      <fieldset className="min-w-0">
        <legend className="text-xl font-bold">¿Qué vendes o qué servicios prestas?</legend>
        <p id="profile-start-hint" className="text-muted mt-1 text-sm">
          Selecciona lo que ofrece tu empresa. Te sugerimos palabras clave y códigos UNSPSC para empezar. Puedes revisarlos y editarlos antes de guardar.
        </p>
        <div className="mt-4 grid gap-3 lg:grid-cols-3" aria-describedby="profile-start-hint">
          {RUBROS_RIEGO.map((item) => (
            <label key={item.id} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-base p-3">
              <input type="checkbox" className="mt-1" checked={selection.includes(item.id)} onChange={() => toggle(item.id)} />
              <span>
                <span className="block text-sm font-bold">{item.nombre}</span>
                <span className="text-muted block text-sm">{descriptions[item.id]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {selected.length > 0 && (
        <div className="mt-4 rounded-lg border border-base p-3">
          <h2 className="text-sm font-bold">Sugerencias para tu perfil</h2>
          <p className="text-muted mt-1 text-sm">{selected.flatMap((item) => [...item.keywords]).join(" · ")}</p>
          <details className="mt-2 text-sm">
            <summary className="inline-flex min-h-11 cursor-pointer items-center">Ver códigos UNSPSC</summary>
            <p className="text-muted">{selected.flatMap((item) => [...item.codes]).join(", ")}</p>
          </details>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button onClick={apply} disabled={!selection.length || applied}>Usar sugerencias</Button>
        <a className="inline-flex min-h-11 items-center px-2 text-sm font-semibold underline" href="#datos-empresa">
          {applied ? "Continuar con mi perfil" : "Completar mi perfil manualmente"}
        </a>
      </div>
      <p role="status" className="text-muted mt-2 text-sm">
        {applied ? "Sugerencias agregadas al borrador. Puedes editarlas en Actividades y productos." : "Este piloto ofrece rubros de riego y asistencia técnica agrícola."}
      </p>
    </Card>
  );
}
