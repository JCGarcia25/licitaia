"use client";
/* Perfil empresarial: alimentación directa del Cazador de Oportunidades. */
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/api";
import { RiegoPilot } from "@/components/riego-pilot";
import { ProfileStart } from "@/components/profile-start";
import { Button, Card, CardHeader, Field, Input, MessageModal, Select, Spinner, Textarea } from "@/components/ui";

type Profile = {
  nombre_comercial: string; razon_social: string; nit: string; sector: string;
  actividades: string; productos_servicios: string; keywords: string[]; unspsc_codes: string[];
  departamentos: string[]; municipios: string[]; presupuesto_min: number | null; presupuesto_max: number | null;
  modalidades: string[]; experiencia: string; capacidades: string; certificaciones: string[]; acepta_consorcios: boolean;
};

const VACIO: Profile = {
  nombre_comercial: "", razon_social: "", nit: "", sector: "", actividades: "", productos_servicios: "",
  keywords: [], unspsc_codes: [], departamentos: [], municipios: [], presupuesto_min: null, presupuesto_max: null,
  modalidades: [], experiencia: "", capacidades: "", certificaciones: [], acepta_consorcios: false,
};

const DEPARTAMENTOS = ["Amazonas", "Antioquia", "Arauca", "Atlántico", "Bogotá D.C.", "Bolívar", "Boyacá", "Caldas", "Caquetá", "Casanare", "Cauca", "Cesar", "Chocó", "Córdoba", "Cundinamarca", "Huila", "La Guajira", "Magdalena", "Meta", "Nariño", "Norte de Santander", "Putumayo", "Quindío", "Risaralda", "Santander", "Sucre", "Tolima", "Valle del Cauca"];
const MODALIDADES = ["Licitación Pública", "Contratación Directa", "Contratación Mínima Cuantía", "Selección Abreviada", "Concurso de Méritos", "Régimen Especial", "Subasta", "Acuerdo Marco de Precio"];
const MUNICIPIOS = ["Bogotá D.C.", "Medellín", "Cali", "Barranquilla", "Cartagena", "Bucaramanga", "Pereira", "Manizales", "Armenia", "Ibagué", "Villavicencio", "Neiva", "Santa Marta", "Valledupar", "Pasto", "Tunja", "Popayán", "Montería", "Sincelejo", "Cúcuta", "Envigado", "Itagüí", "Soacha", "Palmira", "Buenaventura", "Apartadó", "Yopal", "Riohacha", "Quibdó", "Florencia", "Leticia", "San Andrés"];

export default function Perfil() {
  const [p, setP] = useState<Profile | null>(null);
  const [primerPerfil, setPrimerPerfil] = useState(false);
  const [msg, setMsg] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [listas, setListas] = useState<Record<string, string>>({});
  const [modal, setModal] = useState<{ title: string; message: string; tone: "success" | "error" } | null>(null);

  useEffect(() => {
    api<Profile | null>("/api/profile")
    .then((r) => {
      const perfil = r || VACIO;
      setPrimerPerfil(r === null);
      setP(perfil);
      setListas({ certificaciones: texto(perfil.certificaciones), keywords: texto(perfil.keywords), unspsc_codes: texto(perfil.unspsc_codes), departamentos: texto(perfil.departamentos), municipios: texto(perfil.municipios), modalidades: texto(perfil.modalidades) });
    })
      .catch(() => setP(VACIO));
  }, []);

  async function guardar(e: FormEvent) {
    e.preventDefault();
    if (!p) return;
    setGuardando(true);
    setMsg("");
    try {
      const normalizadas = Object.fromEntries(Object.entries(listas).map(([key, value]) => [key, lista(value)]));
      await api("/api/profile", { method: "PUT", body: JSON.stringify({ ...p, ...normalizadas }) });
      setPrimerPerfil(false);
      setMsg("");
      setModal({ title: "Perfil guardado", message: "Tus datos se actualizaron. Los cambios relevantes dejan recomendaciones pendientes de actualización. Consulta el progreso en Oportunidades.", tone: "success" });
    } catch (err) {
      setMsg("");
      setModal({ title: "No pudimos guardar tu perfil", message: err instanceof Error ? err.message : "Ocurrió un error al guardar los datos.", tone: "error" });
    } finally {
      setGuardando(false);
    }
  }

  const lista = (v: string) => v.split(",").map((s) => s.trim()).filter(Boolean);
  const listaInput = (field: string) => ({ value: listas[field] ?? "", onChange: (e: ChangeEvent<HTMLInputElement>) => setListas((prev) => ({ ...prev, [field]: e.target.value })) });
  const listaSelect = (field: string, options: string[], emptyLabel: string) => {
    const selected = lista(listas[field] ?? "");
    const allSelected = selected.length === 0;
    function toggle(option: string) {
      const next = selected.includes(option) ? selected.filter((item) => item !== option) : [...selected, option];
      setListas((prev) => ({ ...prev, [field]: next.join(", ") }));
    }
    return <div className="max-h-40 overflow-y-auto rounded-lg border border-base bg-transparent p-2">
      <label className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-teal/10">
        <input type="checkbox" checked={allSelected} onChange={() => setListas((prev) => ({ ...prev, [field]: "" }))} className="accent-teal" />
        <span>{emptyLabel}</span>
      </label>
      {options.map((option) => <label key={option} className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-teal/10">
        <input type="checkbox" checked={selected.includes(option)} onChange={() => toggle(option)} className="accent-teal" />
        <span>{option}</span>
      </label>)}
    </div>;
  };
  const texto = (arr: string[] | undefined) => (arr || []).join(", ");
  const num = (v: string) => (v === "" ? null : Number(v.replace(/[^\d.]/g, "")));

  function agregarSugerencias(keywords: string[], codes: string[]) {
    setListas((prev) => ({
      ...prev,
      keywords: texto([...new Set([...lista(prev.keywords ?? ""), ...keywords])]),
      unspsc_codes: texto([...new Set([...lista(prev.unspsc_codes ?? ""), ...codes])]),
    }));
  }

  if (!p) return <Spinner />;

  return (
    <form onSubmit={guardar} className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Perfil de la empresa</h1>
        <p className="text-muted text-sm">Estos datos alimentan al Cazador de Oportunidades. A mayor detalle, mejores coincidencias.</p>
      </div>

      {process.env.NEXT_PUBLIC_API_URL === "https://dev.mysecop.co" && (
        primerPerfil ? <ProfileStart onApply={agregarSugerencias} /> :
          <details>
            <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold">Ver la simulación de riego en DEV</summary>
            <RiegoPilot onApply={agregarSugerencias} />
          </details>
      )}

      <Card>
        <div id="datos-empresa" tabIndex={-1}><CardHeader title="Identificación" /></div>
        <div className="grid gap-4 p-5 lg:grid-cols-3">
          <Field label="Nombre comercial"><Input value={p.nombre_comercial} onChange={(e) => setP({ ...p, nombre_comercial: e.target.value })} /></Field>
          <Field label="Razón social"><Input value={p.razon_social} onChange={(e) => setP({ ...p, razon_social: e.target.value })} /></Field>
          <Field label="NIT"><Input value={p.nit} onChange={(e) => setP({ ...p, nit: e.target.value })} placeholder="900.123.456-7" /></Field>
          <Field label="Sector económico"><Input value={p.sector} onChange={(e) => setP({ ...p, sector: e.target.value })} placeholder="Tecnologías de la información" /></Field>
          <div className="md:col-span-2">
            <Field label="Certificaciones" hint="Separadas por coma: ISO 9001, ISO 14001…">
              <Input {...listaInput("certificaciones")} />
            </Field>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Qué hace la empresa" subtitle="El agente usa este texto para la búsqueda semántica" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <Field label="Actividades principales"><Textarea rows={3} value={p.actividades} onChange={(e) => setP({ ...p, actividades: e.target.value })} /></Field>
          <Field label="Productos y servicios"><Textarea rows={3} value={p.productos_servicios} onChange={(e) => setP({ ...p, productos_servicios: e.target.value })} /></Field>
          <Field label="Palabras clave" hint="Separadas por coma.">
            <Input {...listaInput("keywords")} placeholder="desarrollo de software, interoperabilidad" />
          </Field>
          <Field label="Códigos UNSPSC" hint="Separados por coma: 81101500, 81112000…">
            <Input {...listaInput("unspsc_codes")} />
          </Field>
        </div>
      </Card>

      <Card>
        <CardHeader title="Dónde y cuánto" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <Field label="Departamentos de interés" hint="Marca uno, varios o Toda Colombia.">
            {listaSelect("departamentos", DEPARTAMENTOS, "Toda Colombia")}
          </Field>
          <Field label="Municipios de interés" hint="Marca uno, varios o Todos los municipios.">{listaSelect("municipios", MUNICIPIOS, "Todos los municipios")}</Field>
          <Field label="Presupuesto mínimo (COP)"><Input value={p.presupuesto_min ?? ""} onChange={(e) => setP({ ...p, presupuesto_min: num(e.target.value) })} placeholder="100000000" /></Field>
          <Field label="Presupuesto máximo (COP)"><Input value={p.presupuesto_max ?? ""} onChange={(e) => setP({ ...p, presupuesto_max: num(e.target.value) })} placeholder="5000000000" /></Field>
          <Field label="Modalidades preferidas" hint="Marca una, varias o Todas las modalidades.">
            {listaSelect("modalidades", MODALIDADES, "Todas las modalidades")}
          </Field>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={p.acepta_consorcios} onChange={(e) => setP({ ...p, acepta_consorcios: e.target.checked })} className="accent-teal" />
              Interés en consorcios o uniones temporales
            </label>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader title="Capacidades" />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          <Field label="Experiencia contractual"><Textarea rows={3} value={p.experiencia} onChange={(e) => setP({ ...p, experiencia: e.target.value })} placeholder="10 años en proyectos públicos de…" /></Field>
          <Field label="Capacidades operativas"><Textarea rows={3} value={p.capacidades} onChange={(e) => setP({ ...p, capacidades: e.target.value })} placeholder="Equipo de 30 ingenieros; capacidad financiera…" /></Field>
        </div>
      </Card>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={guardando}>{guardando ? "Guardando…" : "Guardar perfil"}</Button>
        {msg ? <p className="text-muted text-xs">{msg}</p> : null}
      </div>
      {modal ? <MessageModal {...modal} onClose={() => setModal(null)} /> : null}
    </form>
  );
}
