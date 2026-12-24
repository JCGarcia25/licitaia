"use client";

import { useState } from "react";
import { Badge, Button, Card, CardHeader, fmtCOP } from "@/components/ui";
import { compararRiego, RUBROS_RIEGO, sugerenciasRiego } from "@/lib/riego-pilot";

type RubroId = typeof RUBROS_RIEGO[number]["id"];

export function RiegoPilot({ onApply }: { onApply: (keywords: string[], codes: string[]) => void }) {
  const [seleccion, setSeleccion] = useState<RubroId[]>(RUBROS_RIEGO.map((rubro) => rubro.id));
  const [aplicada, setAplicada] = useState(false);
  const resultados = compararRiego(seleccion);

  function seleccionar(id: RubroId) {
    setSeleccion((actual) => actual.includes(id) ? actual.filter((item) => item !== id) : [...actual, id]);
    setAplicada(false);
  }

  function aplicar() {
    const sugerencias = sugerenciasRiego(seleccion);
    onApply(sugerencias.flatMap((rubro) => [...rubro.keywords]), sugerencias.flatMap((rubro) => [...rubro.codes]));
    setAplicada(true);
  }

  return (
    <Card>
      <CardHeader title="Piloto DEV · Riego y asistencia técnica agrícola" subtitle="Compara el perfil manual y la plantilla con siete procesos ficticios." />
      <div className="space-y-4 p-4 sm:p-5">
        <p className="text-muted text-sm">Simulación de procesos abiertos en Tolima y Huila, con un tope de $250 millones. Los resultados comparan coincidencias de texto y los filtros del caso.</p>
        <fieldset className="grid gap-2 md:grid-cols-3">
          <legend className="mb-2 text-sm font-semibold">Rubros de la plantilla</legend>
          {RUBROS_RIEGO.map((rubro) => (
            <label key={rubro.id} className="flex min-h-11 items-start gap-2 rounded-lg border border-base p-3 text-sm">
              <input type="checkbox" className="mt-1 accent-teal" checked={seleccion.includes(rubro.id)} onChange={() => seleccionar(rubro.id)} />
              <span>
                <span className="block font-medium">{rubro.nombre}</span>
                <span className="text-muted text-xs">UNSPSC {rubro.codes.join(", ")}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <p role="status" className="text-sm font-semibold">
          Manual: {resultados.filter((r) => r.manual).length} coincidencias · Plantilla: {resultados.filter((r) => r.plantilla.incluido).length} coincidencias
        </p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {resultados.map((proceso) => (
            <li key={proceso.id} className="space-y-1 rounded-lg border border-base p-3">
              <p className="text-sm font-semibold">{proceso.objeto}</p>
              <p className="text-muted text-xs">{proceso.departamento} · {fmtCOP(proceso.presupuesto)}</p>
              <div className="flex flex-wrap gap-2">
                <Badge tone={proceso.manual ? "blue" : "gray"}>Manual: {proceso.manual ? "incluido" : "fuera"}</Badge>
                <Badge tone={proceso.plantilla.incluido ? "green" : "gray"}>Plantilla: {proceso.plantilla.incluido ? "incluido" : "fuera"}</Badge>
              </div>
              <p className="text-muted text-xs">{proceso.plantilla.motivo}</p>
            </li>
          ))}
        </ul>
        <Button onClick={aplicar} disabled={!seleccion.length}>Agregar rubros al borrador del perfil</Button>
        <p className="text-muted text-xs" aria-live="polite">
          {aplicada ? "Sugerencias agregadas. Revisa los campos y guarda el perfil para aplicarlas." : "Puedes editar las sugerencias antes de guardar. Se conservan tus palabras y códigos anteriores."}
        </p>
      </div>
    </Card>
  );
}
