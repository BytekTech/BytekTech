import { ICON_MAX_PIXELS, ICON_MIN_PIXELS } from './client-icon';
import { encodingAttempts, fitWithin, ICON_QUALITY_STEPS } from './icon-encoding';

describe('fitWithin', () => {
  it('deja igual lo que ya entra', () => {
    expect(fitWithin({ width: 800, height: 600 })).toEqual({ width: 800, height: 600 });
  });

  it('achica una foto apaisada sin deformarla', () => {
    expect(fitWithin({ width: 4000, height: 3000 })).toEqual({ width: ICON_MAX_PIXELS, height: 768 });
  });

  it('achica una foto vertical por su lado largo', () => {
    expect(fitWithin({ width: 3000, height: 4000 })).toEqual({ width: 768, height: ICON_MAX_PIXELS });
  });
});

describe('encodingAttempts', () => {
  it('empieza por la medida que entra y la mejor calidad', () => {
    const [first] = encodingAttempts({ width: 4000, height: 3000 });

    expect(first).toEqual({ width: ICON_MAX_PIXELS, height: 768, quality: ICON_QUALITY_STEPS[0] });
  });

  it('prueba todas las calidades antes de achicar', () => {
    const attempts = encodingAttempts({ width: 1024, height: 1024 });
    const fullSize = attempts.slice(0, ICON_QUALITY_STEPS.length);

    expect(fullSize.every((attempt) => attempt.width === 1024)).toBeTrue();
    expect(attempts[ICON_QUALITY_STEPS.length].width).toBeLessThan(1024);
  });

  it('nunca achica por debajo del lado mínimo', () => {
    const attempts = encodingAttempts({ width: 600, height: 600 });

    expect(attempts.length).toBeGreaterThan(0);
    expect(attempts.every((attempt) => Math.min(attempt.width, attempt.height) >= ICON_MIN_PIXELS)).toBeTrue();
  });

  it('no ofrece nada para una imagen más chica que el mínimo', () => {
    expect(encodingAttempts({ width: ICON_MIN_PIXELS - 1, height: 2000 })).toEqual([]);
  });

  it('no ofrece nada si al encajarla el lado corto queda por debajo del mínimo', () => {
    expect(encodingAttempts({ width: 4000, height: 900 })).toEqual([]);
  });
});
