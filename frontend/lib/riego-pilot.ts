export const RUBROS_RIEGO = [
  { id: "equipos", nombre: "Equipos de riego", keywords: ["kits de riego", "riego por goteo"], codes: ["21101800"] },
  { id: "instalacion", nombre: "Instalación y mantenimiento de riego", keywords: ["sistemas de microaspersión", "mantenimiento de riego", "sistema de riego", "sistemas de riego"], codes: ["70171700", "70171709"] },
  { id: "asistencia", nombre: "Asistencia técnica agrícola", keywords: ["acompañamiento técnico a productores", "manejo eficiente del agua", "asistencia técnica agrícola"], codes: ["70171708", "70171604"] },
] as const;

type RubroId = typeof RUBROS_RIEGO[number]["id"];

export const PROCESOS_PILOTO = [
  { id: "kits", objeto: "Suministro de kits de riego por goteo con mangueras y accesorios", departamento: "Tolima", presupuesto: 85_000_000 },
  { id: "instalacion", objeto: "Instalación y puesta en marcha de sistemas de microaspersión", departamento: "Huila", presupuesto: 140_000_000 },
  { id: "asistencia", objeto: "Acompañamiento técnico a productores para el manejo eficiente del agua", departamento: "Tolima", presupuesto: 62_000_000 },
  { id: "incendio", objeto: "Suministro de mangueras contra incendio", departamento: "Tolima", presupuesto: 48_000_000 },
  { id: "fertilizantes", objeto: "Suministro de fertilizantes", departamento: "Tolima", presupuesto: 50_000_000 },
  { id: "antioquia", objeto: "Instalación de sistemas de microaspersión", departamento: "Antioquia", presupuesto: 95_000_000 },
  { id: "presupuesto", objeto: "Modernización y mantenimiento de riego", departamento: "Huila", presupuesto: 310_000_000 },
] as const;

export function sugerenciasRiego(rubros: readonly RubroId[]) {
  return RUBROS_RIEGO.filter((rubro) => rubros.includes(rubro.id));
}

const normalizar = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "");

export function compararRiego(rubros: readonly RubroId[]) {
  const sugerencias = sugerenciasRiego(rubros);
  return PROCESOS_PILOTO.map((proceso) => {
    const objeto = normalizar(proceso.objeto);
    const motivoFiltro = proceso.departamento === "Antioquia" ? "Fuera de Tolima y Huila" :
      proceso.presupuesto > 250_000_000 ? "Supera $250 millones" : null;
    const coincidencia = sugerencias.find((rubro) => rubro.keywords.some((keyword) => objeto.includes(normalizar(keyword))));
    return {
      ...proceso,
      manual: !motivoFiltro && objeto.includes("mangueras"),
      plantilla: motivoFiltro
        ? { incluido: false, motivo: motivoFiltro }
        : { incluido: Boolean(coincidencia), motivo: coincidencia?.nombre ?? "Sin afinidad con los rubros seleccionados" },
    };
  });
}
