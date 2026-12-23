import { ICON_MIN_PIXELS } from './client-icon';
import { encodingAttempts, fitWithin, ICON_QUALITY_STEPS, ICON_TARGET_PIXELS } from './icon-encoding';

describe('fitWithin', () => {
  it('deja igual lo que ya entra', () => {
    expect(fitWithin({ width: 400, height: 300 })).toEqual({ width: 400, height: 300 });
  });

  it('achica una foto apaisada sin deformarla', () => {
    expect(fitWithin({ width: 4000, height: 3000 })).toEqual({ width: ICON_TARGET_PIXELS, height: 384 });
  });

  it('achica una foto vertical por su lado largo', () => {
    expect(fitWithin({ width: 3000, height: 4000 })).toEqual({ width: 384, height: ICON_TARGET_PIXELS });
  });
});

describe('encodingAttempts', () => {
  it('empieza por la medida que entra y la mejor calidad', () => {
    const [first] = encodingAttempts({ width: 4000, height: 3000 });

    expect(first).toEqual({ width: ICON_TARGET_PIXELS, height: 384, quality: ICON_QUALITY_STEPS[0] });
  });

  it('prueba todas las calidades antes de achicar', () => {
    const attempts = encodingAttempts({ width: 1024, height: 1024 });
    const fullSize = attempts.slice(0, ICON_QUALITY_STEPS.length);

    expect(fullSize.every((attempt) => attempt.width === ICON_TARGET_PIXELS)).toBeTrue();
    expect(attempts[ICON_QUALITY_STEPS.length].width).toBeLessThan(ICON_TARGET_PIXELS);
  });

  it('nunca achica por debajo del lado mínimo', () => {
    const attempts = encodingAttempts({ width: 600, height: 600 });

    expect(attempts.length).toBeGreaterThan(0);
    expect(attempts.every((attempt) => Math.max(attempt.width, attempt.height) >= ICON_MIN_PIXELS)).toBeTrue();
  });

  it('no ofrece nada para una imagen más chica que el mínimo', () => {
    expect(encodingAttempts({ width: ICON_MIN_PIXELS - 1, height: ICON_MIN_PIXELS - 1 })).toEqual([]);
  });

  // Los logos suelen ser apaisados: entran enteros en el cuadro de la marca,
  // así que lo que tiene que alcanzar el mínimo es el lado largo.
  it('acepta un logo apaisado aunque su lado corto quede chico', () => {
    const [first] = encodingAttempts({ width: 4000, height: 900 });

    expect(first).toEqual({ width: ICON_TARGET_PIXELS, height: 115, quality: ICON_QUALITY_STEPS[0] });
  });
});
