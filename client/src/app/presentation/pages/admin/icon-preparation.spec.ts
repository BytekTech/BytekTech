import { ICON_MIN_PIXELS, iconIssue, parseIconDataUri, readPixelSize } from '../../../domain/models/client-icon';
import { ICON_TARGET_BYTES, ICON_TARGET_PIXELS } from '../../../domain/models/icon-encoding';
import { pngFile } from './admin.testing';
import { ICON_MAX_SOURCE_BYTES, prepareIcon, PreparedIcon } from './icon-preparation';

/** Una imagen real, dibujada en el navegador, como la que saldría de una cámara. */
function photo(width: number, height: number, type: 'image/jpeg' | 'image/png'): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d') as CanvasRenderingContext2D;
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#e8590c');
  gradient.addColorStop(1, '#1c7ed6');
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#ffffff';
  context.font = `${Math.round(height / 4)}px sans-serif`;
  context.fillText('Bytek', width / 10, height / 2);

  return new Promise((resolve) =>
    canvas.toBlob((blob) => resolve(new File([blob as Blob], 'foto', { type })), type, 0.95),
  );
}

function sourceOf(prepared: PreparedIcon): string {
  if (!('source' in prepared)) {
    throw new Error(`Se esperaba un icono y vino un rechazo: ${prepared.issue}`);
  }
  return prepared.source;
}

describe('prepareIcon', () => {
  it('convierte una foto JPG grande en un WebP que el servidor acepta', async () => {
    const source = sourceOf(await prepareIcon(await photo(3000, 2000, 'image/jpeg')));
    const icon = parseIconDataUri(source);

    expect(icon?.format).toBe('image/webp');
    expect(iconIssue(source)).toBeNull();
    expect(readPixelSize(icon!)).toEqual({ width: ICON_TARGET_PIXELS, height: 341 });
    expect(icon!.bytes.length).toBeLessThanOrEqual(ICON_TARGET_BYTES);
  });

  it('acepta un logo apaisado', async () => {
    const source = sourceOf(await prepareIcon(await photo(2400, 400, 'image/png')));

    expect(iconIssue(source)).toBeNull();
  });

  it('achica un PNG que se pasa del lado máximo', async () => {
    const source = sourceOf(await prepareIcon(await photo(2048, 2048, 'image/png')));

    expect(iconIssue(source)).toBeNull();
  });

  it('guarda tal cual lo que ya cumple, sin recodificarlo', async () => {
    const source = sourceOf(await prepareIcon(pngFile(ICON_MIN_PIXELS)));

    expect(source).toMatch(/^data:image\/png;base64,/);
  });

  it('no agranda una imagen más chica que el mínimo', async () => {
    const prepared = await prepareIcon(await photo(ICON_MIN_PIXELS - 56, ICON_MIN_PIXELS - 56, 'image/jpeg'));

    expect(prepared).toEqual({ issue: 'tooSmall' });
  });

  it('no intenta abrir un archivo desmedido', async () => {
    const huge = new File([new Uint8Array(ICON_MAX_SOURCE_BYTES + 1)], 'foto.jpg', { type: 'image/jpeg' });

    expect(await prepareIcon(huge)).toEqual({ issue: 'sourceWeight' });
  });

  it('no rasteriza un SVG con código adentro', async () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>';
    const file = new File([svg], 'logo.svg', { type: 'image/svg+xml' });

    expect(await prepareIcon(file)).toEqual({ issue: 'unsafe' });
  });
});
