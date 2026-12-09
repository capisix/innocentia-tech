import React from "react";
import type { Metadata } from "next";
import RestaurantesClient from "./RestaurantesClient";

export const metadata: Metadata = {
  title: "Sistema POS para Restaurantes, Taquerías y Cafeterías desde $2,000/mes | Innocentia Tech",
  description:
    "Sistema operativo 360° y Punto de Venta (POS) para restaurantes, taquerías, bares y cafeterías en México desde $2,000 MXN/mes o $20,000 MXN/año con implementación gratis. Sin hardware caro ni comisiones del 30%.",
  metadataBase: new URL("https://innocentia.tech"),
  alternates: {
    canonical: "https://innocentia.tech/restaurantes",
  },
  openGraph: {
    title: "Sistema para Restaurantes 360° desde $2,000/mes o $20,000/año | Innocentia Tech",
    description:
      "Ahorra 33% frente a sistemas de $3,000/mes. POS táctil, inventarios, corte de caja en 5 minutos, menú digital QR y control multi-sucursal.",
    url: "https://innocentia.tech/restaurantes",
    siteName: "Innocentia Tech",
    images: [
      {
        url: "https://innocentia.tech/images/apps/app_tacoslarry.png",
        width: 1280,
        height: 800,
        alt: "Sistema POS 360 para Restaurantes Innocentia Tech",
      },
    ],
  },
};

export default function RestaurantesPage() {
  return <RestaurantesClient />;
}
