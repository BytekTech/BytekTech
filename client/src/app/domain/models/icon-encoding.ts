import { ICON_MAX_BYTES, ICON_MIN_PIXELS, PixelSize } from './client-icon';

/**
 * Cómo llevar una imagen cualquiera —una foto de celular, un PNG enorme— a un
 * icono que cumpla las reglas, sin pedirle a quien la sube que la prepare.
 *
 * Es sólo el plan: qué medidas y qué calidades probar, en qué orden. Dibujar y
 * codificar le toca a quien tenga un navegador a mano.
 */

/**
 * Lado al que se lleva lo que se recodifica. Es el doble de lo que la marca
 * llega a ocupar en pantalla de densidad triple: más que esto sólo suma peso.
 * El servidor acepta hasta `ICON_MAX_PIXELS`; esto es a lo que apunta el panel.
 */
export const ICON_TARGET_PIXELS = 512;

/**
 * Peso al que apunta el panel por icono. Todos los clientes viajan juntos en un
 * solo pedido y dentro del HTML de cada visita: con el tope del servidor
 * (`ICON_MAX_BYTES`) por logo, una docena ya no entraba.
 */
export const ICON_TARGET_BYTES = Math.min(32 * 1024, ICON_MAX_BYTES);

/** Calidades de WebP a probar, de la más fiel a la más liviana. */
export const ICON_QUALITY_STEPS = [0.9, 0.8, 0.7, 0.6, 0.5] as const;

/**
 * Si ni la calidad más baja entra en el peso, se achica la imagen. Antes que
 * bajar más la calidad: un logo chico y limpio se ve mejor que uno grande y
 * lleno de artefactos.
 */
const SCALE_STEPS = [1, 0.75, 0.5] as const;

export interface EncodingAttempt extends PixelSize {
  quality: number;
}

function longestSide(size: PixelSize): number {
  return Math.max(size.width, size.height);
}

function scaled(size: PixelSize, factor: number): PixelSize {
  return {
    width: Math.max(1, Math.round(size.width * factor)),
    height: Math.max(1, Math.round(size.height * factor)),
  };
}

/** La medida que entra en el lado máximo sin deformarse. Nunca agranda. */
export function fitWithin(size: PixelSize, maxSide = ICON_TARGET_PIXELS): PixelSize {
  const longest = Math.max(size.width, size.height);
  if (longest <= maxSide) {
    return size;
  }
  const fitted = scaled(size, maxSide / longest);
  return {
    width: Math.min(fitted.width, maxSide),
    height: Math.min(fitted.height, maxSide),
  };
}

/**
 * Los intentos de codificación, en orden de preferencia. Vacío si la imagen no
 * llega al lado mínimo: agrandarla no le devuelve la nitidez que no tiene.
 */
export function encodingAttempts(source: PixelSize): EncodingAttempt[] {
  const fitted = fitWithin(source);
  const sizes = SCALE_STEPS.map((factor) => scaled(fitted, factor)).filter(
    (size) => longestSide(size) >= ICON_MIN_PIXELS,
  );
  return sizes.flatMap((size) => ICON_QUALITY_STEPS.map((quality) => ({ ...size, quality })));
}
