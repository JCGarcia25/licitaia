"use client";

import { Button } from "@/components/ui";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="hero-grid grid min-h-[70svh] place-items-center p-5">
      <section className="surface-card w-full max-w-md p-6 text-center" aria-labelledby="error-title">
        <h1 id="error-title" className="text-2xl">No se pudo cargar esta página</h1>
        <Button className="mt-5" onClick={reset}>Intentar de nuevo</Button>
      </section>
    </main>
  );
}
