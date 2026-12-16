# Identidad visual de MySECOP

Los tokens viven en `frontend/app/design-tokens.css`. La interfaz combina un fondo crema, titulares pesados y superficies con bordes y sombras duras. En las vistas densas, el color destaca el estado o la acción y los formularios mantienen superficies neutras.

| Token | Valor | Uso |
| --- | --- | --- |
| Violeta | `#5B1FE8` / `#2A0F8F` | Hero, marca y énfasis |
| Lima | `#C8F031` | CTA, selección y puntaje alto |
| Naranja | `#FF5A1F` | Analista de Pliegos |
| Rosa | `#FF2E93` | Alertas y acciones destructivas |
| Cian y amarillo | `#19D3D6` / `#FFD93B` | Planes y estados informativos |
| Azul noche | `#0F1240` | Texto sobre claro y fondo oscuro |
| Crema y tinta | `#FFF4E0` / `#0B0B0F` | Fondo claro y contornos |

Archivo Black en titulares y DM Sans en el cuerpo se sirven localmente en WOFF2 latino con `font-display: swap`. Usa tinta sobre los acentos y los tokens `--text` y `--muted` en superficies. El tema oscuro existente cambia los tokens de superficie, texto y foco. La escala de espacios parte de 4 px.

```tsx
<Card className="p-5">
  <CardHeader title="Oportunidad" subtitle="Compatibilidad estimada" />
  <ScoreBadge score={92} />
  <Button variant="outline">Ver detalle</Button>
</Card>
```

Usa `buttonStyles` para enlaces con apariencia de botón. Conserva la etiqueta visible para comunicar el estado de las alertas y el número para comunicar la compatibilidad. Las notas del pliego muestran los campos disponibles con las referencias y la confianza que entrega el análisis. Los gráficos de fondo y los stickers decorativos se dibujan en CSS y se reducen en pantallas estrechas.

## Inventario de pantallas

- Públicas: inicio, contacto, documentos legales y enlaces de pie de página.
- Acceso: inicio de sesión, registro, restablecimiento, verificación y requisitos de perfil inicial.
- Trabajo: resumen, oportunidades SECOP y TVEC, detalle, pliegos, viabilidad, ofertas y sincronización.
- Cuenta: perfil, alertas, plan, licencia comercial, ayuda, manuales y administración.
- Herramientas internas: diagnóstico de compatibilidad y evaluación interna.
- Estados compartidos: carga, vacíos, diálogo y errores de página. El backend contiene las plantillas de correo existentes y queda fuera del alcance de este cambio de frontend.
