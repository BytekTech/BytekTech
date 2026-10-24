/**
 * Geometría de la ficha flotante. Vive fuera del DOM por la misma razón que la
 * del carrusel: dónde cae la ficha —lo único que puede quedar mal— se prueba
 * sin navegador, y la directiva se limita a medir y a escribir píxeles.
 */

/** Aire mínimo entre la ficha y el borde de la ventana. */
export const EDGE_MARGIN_PX = 16;

/** Caja de la marca que abre la ficha, en coordenadas de la ventana. */
export interface AnchorBox {
  readonly top: number;
  readonly bottom: number;
  readonly left: number;
  readonly width: number;
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface Point {
  readonly top: number;
  readonly left: number;
}

/**
 * Dónde dibujar la ficha: centrada bajo la marca, y encima de ella sólo si
 * abajo no entra y arriba sí. De costado nunca se sale de la ventana: cerca
 * del borde se corre hacia adentro en vez de cortarse.
 */
export function floatingPosition(anchor: AnchorBox, card: Size, viewport: Size, gap: number): Point {
  const below = anchor.bottom + gap;
  const above = anchor.top - gap - card.height;
  const fitsBelow = below + card.height <= viewport.height - EDGE_MARGIN_PX;
  const fitsAbove = above >= EDGE_MARGIN_PX;

  const centered = anchor.left + anchor.width / 2 - card.width / 2;
  const rightmost = viewport.width - EDGE_MARGIN_PX - card.width;

  return {
    top: !fitsBelow && fitsAbove ? above : below,
    left: Math.max(EDGE_MARGIN_PX, Math.min(centered, rightmost)),
  };
}
