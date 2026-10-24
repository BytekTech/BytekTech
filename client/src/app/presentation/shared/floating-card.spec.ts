import { EDGE_MARGIN_PX, floatingPosition } from './floating-card';

const viewport = { width: 1000, height: 800 };
const card = { width: 200, height: 100 };
const gap = 12;

describe('floatingPosition', () => {
  it('centra la ficha bajo la marca', () => {
    const anchor = { top: 100, bottom: 160, left: 450, width: 100 };

    expect(floatingPosition(anchor, card, viewport, gap)).toEqual({ top: 172, left: 400 });
  });

  it('la sube encima de la marca cuando abajo no entra', () => {
    const anchor = { top: 650, bottom: 710, left: 450, width: 100 };

    expect(floatingPosition(anchor, card, viewport, gap).top).toBe(538);
  });

  it('la deja abajo si tampoco entra arriba', () => {
    const anchor = { top: 50, bottom: 760, left: 450, width: 100 };

    expect(floatingPosition(anchor, card, viewport, gap).top).toBe(772);
  });

  it('la corre hacia adentro cerca del borde izquierdo', () => {
    const anchor = { top: 100, bottom: 160, left: 0, width: 60 };

    expect(floatingPosition(anchor, card, viewport, gap).left).toBe(EDGE_MARGIN_PX);
  });

  it('la corre hacia adentro cerca del borde derecho', () => {
    const anchor = { top: 100, bottom: 160, left: 960, width: 60 };

    expect(floatingPosition(anchor, card, viewport, gap).left).toBe(
      viewport.width - EDGE_MARGIN_PX - card.width,
    );
  });
});
