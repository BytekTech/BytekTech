import { ICON_MAX_BYTES, IconIssue, iconIssue } from '../../../domain/models/client-icon';
import {
  EncodingAttempt,
  encodingAttempts,
  ICON_TARGET_BYTES,
} from '../../../domain/models/icon-encoding';

/**
 * Convierte el archivo que se elige en el panel en un icono publicable.
 *
 * Lo que ya cumple las reglas y es liviano se guarda tal cual: volver a
 * codificarlo sólo le quitaría calidad. Lo demás —una foto JPG de varios megas,
 * un PNG de 4000px, uno que cumple pero pesa 90 KB— se achica y se pasa a WebP
 * en el navegador hasta quedar en `ICON_TARGET_BYTES`. El resultado se valida
 * con las mismas reglas que aplica el servidor, que no cambia.
 */

/**
 * Tope del archivo original. No es el peso del icono, que lo fija el dominio:
 * es lo máximo que vale la pena decodificar en memoria para achicarlo.
 */
export const ICON_MAX_SOURCE_BYTES = 20 * 1024 * 1024;

/** Lo que puede salir mal al subir, además de lo que mira el dominio. */
export type IconUploadIssue = IconIssue | 'sourceWeight';

export type PreparedIcon = { source: string } | { issue: IconUploadIssue };

const SVG = 'image/svg+xml';
const WEBP = 'image/webp';

/** Lee el archivo como data URI. Devuelve vacío si el navegador no pudo. */
function readAsDataUri(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => resolve('');
    reader.readAsDataURL(blob);
  });
}

/** El archivo tal como vino, si ya sirve; si no, por qué. */
async function asIs(file: File): Promise<PreparedIcon> {
  // El peso se mira antes de leerlo: no tiene sentido cargar en memoria un
  // data URI que ya se sabe que no entra.
  if (file.size > ICON_MAX_BYTES) {
    return { issue: 'weight' };
  }
  const source = await readAsDataUri(file);
  const issue = source ? iconIssue(source) : 'unreadable';
  return issue ? { issue } : { source };
}

async function decode(file: File): Promise<ImageBitmap | null> {
  try {
    return await createImageBitmap(file);
  } catch {
    return null;
  }
}

function encode(bitmap: ImageBitmap, attempt: EncodingAttempt): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = attempt.width;
  canvas.height = attempt.height;
  const context = canvas.getContext('2d');
  if (!context) {
    return Promise.resolve(null);
  }
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, attempt.width, attempt.height);
  return new Promise((resolve) => canvas.toBlob(resolve, WEBP, attempt.quality));
}

/** Prueba medidas y calidades en orden hasta dar con un icono que pase. */
async function reencode(bitmap: ImageBitmap): Promise<PreparedIcon> {
  const attempts = encodingAttempts({ width: bitmap.width, height: bitmap.height });
  if (attempts.length === 0) {
    return { issue: 'tooSmall' };
  }

  for (const attempt of attempts) {
    const blob = await encode(bitmap, attempt);
    if (!blob || blob.size > ICON_TARGET_BYTES) {
      continue;
    }
    const source = await readAsDataUri(blob);
    if (source && !iconIssue(source)) {
      return { source };
    }
  }
  return { issue: 'weight' };
}

export async function prepareIcon(file: File): Promise<PreparedIcon> {
  if (file.size > ICON_MAX_SOURCE_BYTES) {
    return { issue: 'sourceWeight' };
  }

  const original = await asIs(file);
  const usable = 'source' in original;
  // Un SVG no se rasteriza: perdería justo lo que lo hace preferible, y uno
  // con código adentro no se publica de ninguna forma.
  if (file.type === SVG || (usable && file.size <= ICON_TARGET_BYTES)) {
    return original;
  }

  const bitmap = await decode(file);
  if (!bitmap) {
    // Si el navegador no la puede abrir, el motivo original es el más útil.
    return original;
  }
  try {
    const reencoded = await reencode(bitmap);
    // Si no se logró aliviarlo, lo que ya cumplía las reglas sigue sirviendo.
    return 'source' in reencoded || !usable ? reencoded : original;
  } finally {
    bitmap.close();
  }
}
