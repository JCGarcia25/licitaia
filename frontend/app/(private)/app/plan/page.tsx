"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { Button, Card, CardHeader } from "@/components/ui";

type Billing = { plan: string; nombre: string; es_pro: boolean; status: string; periodo_hasta?: string | null; mensaje_cancelacion?: string; usage?: { used: number; limit: number } };

const free = ["Búsqueda en SECOP y filtros", "Compatibilidad básica con tu perfil", "Guardar y descartar oportunidades"];
const pro = ["Todo lo incluido en Free", "Análisis de pliegos y anexos", "Evaluación de viabilidad", "Alertas y resumen por correo", "Preparador de ofertas y exportación", "Importación de documentos públicos"];

export default function PlanPage() {
  const returnedSubscription = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("preapproval_id") : null;
  const [billing, setBilling] = useState<Billing | null>(null);
  const [msg, setMsg] = useState("");
  const [checkoutStarted, setCheckoutStarted] = useState(Boolean(returnedSubscription));
  const [showWelcome, setShowWelcome] = useState(false);
  useEffect(() => { api<Billing>("/api/billing").then(setBilling).catch(() => undefined); }, []);
  useEffect(() => {
    if (!checkoutStarted || billing?.es_pro) return;
    const timer = window.setInterval(async () => {
      try {
        const suffix = returnedSubscription ? `?external_id=${encodeURIComponent(returnedSubscription)}` : "";
        const next = await api<Billing>(`/api/billing/refresh${suffix}`, { method: "POST" });
        setBilling((previous) => {
          if (!previous?.es_pro && next.es_pro) setShowWelcome(true);
          window.dispatchEvent(new CustomEvent("mysecop:billing-updated", { detail: next }));
          return next;
        });
        if (next.es_pro) window.clearInterval(timer);
      } catch { /* el usuario puede seguir pagando en la otra ventana */ }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [checkoutStarted, billing?.es_pro, returnedSubscription]);
  async function solicitarPro() {
    try {
      const result = await api<{ status: string; checkout_url?: string }>("/api/billing/subscribe", { method: "POST", body: JSON.stringify({ plan: "profesional" }) });
      if (result.checkout_url) {
        const paymentWindow = window.open(result.checkout_url, "mysecop-mercadopago", "popup,width=520,height=760,resizable=yes,scrollbars=yes");
        setCheckoutStarted(true);
        setMsg(paymentWindow ? "Mercado Pago se abrió en otra ventana. Puedes volver aquí; te avisaremos cuando el pago sea confirmado." : "Tu navegador bloqueó la ventana de pago. Permite ventanas emergentes para continuar.");
        return;
      }
      setMsg(result.status === "pendiente_pago" ? "Solicitud registrada. El acceso Pro se activa al confirmar el pago." : "Plan actualizado.");
      const next = await api<Billing>("/api/billing"); setBilling(next);
      window.dispatchEvent(new CustomEvent("mysecop:billing-updated", { detail: next }));
    } catch (e) { setMsg(e instanceof Error ? e.message : "No fue posible iniciar la suscripción."); }
  }
  async function cancelarSuscripcion() {
    if (!window.confirm("¿Quieres dar de baja tu suscripción Pro? Perderás el acceso a las funciones Pro al confirmar.")) return;
    try {
      const next = await api<Billing>("/api/billing/cancel", { method: "POST" });
      setBilling(next);
      setMsg(next.mensaje_cancelacion || "La renovación fue cancelada. Tu acceso Pro seguirá activo hasta finalizar el periodo pagado.");
      window.dispatchEvent(new CustomEvent("mysecop:billing-updated", { detail: next }));
    } catch (e) { setMsg(e instanceof Error ? e.message : "No fue posible cancelar la suscripción."); }
  }
  return <div className="space-y-6">
    <div><Link href="/app" className="text-sm text-teal hover:underline">← Volver al dashboard</Link><h1 className="mt-3 text-2xl font-bold">Tu plan MySECOP</h1><p className="text-muted mt-1">Empieza gratis y desbloquea el flujo completo cuando estés listo para competir.</p></div>
    {billing && <Card className="border-teal/30"><CardHeader title={billing.nombre} subtitle={`Consumo de análisis: ${billing.usage?.used ?? 0}/${billing.usage?.limit ?? 0} este mes · Estado: ${billing.status}`} /></Card>}
    <div className="grid gap-5 md:grid-cols-2">
      <Card className="billing-free p-4"><span className="price-sticker m-3">$0</span><CardHeader title="MySECOP Free" subtitle="Para descubrir oportunidades y crear el hábito." /><ul className="mt-4 space-y-2 text-sm">{free.map(x => <li key={x}>✓ {x}</li>)}</ul></Card>
      <Card className="p-4"><CardHeader title="MySECOP Pro · $59.900/mes" subtitle="Para analizar, decidir y preparar propuestas más rápido." /><ul className="mt-4 space-y-2 text-sm">{pro.map(x => <li key={x} className="text-teal">✓ <span className="text-[var(--text)]">{x}</span></li>)}</ul><Button className="mt-6 w-full" onClick={solicitarPro} disabled={billing?.es_pro}>{billing?.es_pro ? "Plan Pro activo" : "Desbloquear MySECOP Pro"}</Button>{billing?.es_pro ? <Button variant="outline" className="mt-2 w-full text-red-300" onClick={cancelarSuscripcion}>Dar de baja la suscripción</Button> : null}</Card>
    </div>
    <p className="text-muted text-xs">El pago se procesa en una ventana segura de Mercado Pago. MySECOP nunca presenta ofertas automáticamente en SECOP.</p>
    {showWelcome && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4" role="presentation">
      <div className="surface-card w-full max-w-md p-7 text-center" role="dialog" aria-modal="true" aria-labelledby="pro-welcome-title">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal/15 text-3xl text-teal">✓</div>
        <h2 id="pro-welcome-title" className="mt-4 text-xl font-bold">¡Bienvenido, ahora eres Pro!</h2>
        <p className="text-muted mt-2 text-sm">Disfruta todas las funcionalidades de MySECOP Pro.</p>
        <Button className="mt-6 w-full" onClick={() => setShowWelcome(false)}>Continuar en MySECOP</Button>
      </div>
    </div>}
    {msg && !showWelcome && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4" role="presentation">
      <div className="surface-card w-full max-w-md p-7 text-center" role="dialog" aria-modal="true" aria-labelledby="plan-message-title">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal/15 text-3xl text-teal">✓</div>
        <h2 id="plan-message-title" className="mt-4 text-xl font-bold">Actualización de tu suscripción</h2>
        <p className="text-muted mt-2 text-sm">{msg}</p>
        <Button className="mt-6 w-full" onClick={() => setMsg("")}>Continuar en MySECOP</Button>
      </div>
    </div>}
  </div>;
}
