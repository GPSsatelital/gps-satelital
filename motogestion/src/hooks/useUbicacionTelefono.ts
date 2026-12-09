import { useEffect, useState } from "react";
import type { UbicacionActa } from "../utils/actaVehiculo";

export type EstadoUbicacion = "buscando" | "lista" | "sin_ubicacion";

/**
 * Pide UNA vez la ubicación del teléfono, al abrir la ventana del acta (D-069, 7-nov-2026).
 *
 * A diferencia de la visita y del guardado de la moto, aquí NO es obligatoria: si no sale (el
 * computador de la oficina casi nunca la da, o el permiso está negado), el acta se guarda igual y el
 * papel dice «El teléfono no dio la ubicación». No se reintenta ni se hace esperar a nadie.
 */
export function useUbicacionTelefono(activa: boolean) {
  const [ubicacion, setUbicacion] = useState<UbicacionActa | null>(null);
  const [estado, setEstado] = useState<EstadoUbicacion>(activa ? "buscando" : "sin_ubicacion");

  useEffect(() => {
    if (!activa) return;
    // Al volver a abrir la ventana, la ubicación de la vez pasada no sirve: se pide otra.
    setUbicacion(null);
    setEstado("buscando");
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setEstado("sin_ubicacion");
      return;
    }
    let vivo = true;
    navigator.geolocation.getCurrentPosition(
      (p) => {
        if (!vivo) return;
        const precision = Number.isFinite(p.coords.accuracy) ? Math.round(p.coords.accuracy) : null;
        setUbicacion({ lat: p.coords.latitude, lng: p.coords.longitude, precision_m: precision });
        setEstado("lista");
      },
      () => { if (vivo) setEstado("sin_ubicacion"); },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
    return () => { vivo = false; };
  }, [activa]);

  return { ubicacion, estado };
}
