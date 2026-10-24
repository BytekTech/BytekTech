import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { floatingPosition } from './floating-card';

/** Lo que abre la ficha: el puntero encima o el foco adentro. */
const ENGAGED = ':hover, :focus-within';

/**
 * Saca la ficha de una marca por encima de todo mientras se muestra.
 *
 * Dentro del contenedor la ficha queda recortada por cualquier `overflow` o
 * máscara que tengan sus ancestros, y ningún `z-index` la rescata de eso. Al
 * abrirse pasa a la capa superior del navegador (Popover API), donde no la
 * alcanza ningún recorte, y la directiva la sigue cuadro a cuadro: la cinta
 * puede seguir corriendo y la página desplazándose con la ficha abierta.
 *
 * Escucha por delegación desde el contenedor porque las copias del carrusel son
 * clones del DOM, sin Angular detrás. Cada marca se declara con
 * `data-floating-anchor` y lleva su ficha como hija directa con `popover`.
 *
 * Donde no hay Popover API la ficha se queda donde estaba: se ve igual, sólo
 * que sin escapar del recorte.
 */
@Directive({
  selector: '[appFloatingCards]',
  host: {
    '(pointerover)': 'open($event.target)',
    '(focusin)': 'open($event.target)',
  },
})
export class FloatingCardsDirective {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private anchor: HTMLElement | null = null;
  private card: HTMLElement | null = null;
  private gap = 0;
  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.close());
  }

  protected open(target: EventTarget | null): void {
    const anchor = target instanceof Element ? target.closest<HTMLElement>('[data-floating-anchor]') : null;
    if (!anchor || anchor === this.anchor) {
      return;
    }

    const card = anchor.querySelector<HTMLElement>(':scope > [popover]');
    if (!card || typeof card.showPopover !== 'function') {
      return;
    }

    this.close();
    // La separación con la marca la decide la hoja de estilos; se lee antes de
    // abrir porque abierta la ficha la posiciona la directiva y va sin margen.
    this.gap = parseFloat(getComputedStyle(card).marginTop) || 0;
    card.showPopover();
    this.anchor = anchor;
    this.card = card;
    this.follow();
  }

  private readonly follow = (): void => {
    const { anchor, card } = this;
    if (!anchor || !card) {
      return;
    }

    // Se cierra recién cuando terminó de desvanecerse: cerrarla antes la
    // devolvería al contenedor en plena salida, recortada y en otro lugar.
    if (!anchor.matches(ENGAGED) && Number(getComputedStyle(card).opacity) === 0) {
      this.close();
      return;
    }

    this.place(anchor, card);
    this.frame = requestAnimationFrame(this.follow);
  };

  /**
   * Las coordenadas se escriben en el contenedor y la ficha las hereda. Escritas
   * en la ficha serían un cambio de atributo por cuadro, y el carrusel rehace
   * sus copias con cada cambio que ve en una marca.
   */
  private place(anchor: HTMLElement, card: HTMLElement): void {
    const { top, left } = floatingPosition(
      anchor.getBoundingClientRect(),
      { width: card.offsetWidth, height: card.offsetHeight },
      { width: document.documentElement.clientWidth, height: window.innerHeight },
      this.gap,
    );
    this.host.style.setProperty('--floating-top', top + 'px');
    this.host.style.setProperty('--floating-left', left + 'px');
  }

  private close(): void {
    cancelAnimationFrame(this.frame);
    if (this.card?.matches(':popover-open')) {
      this.card.hidePopover();
    }
    this.anchor = null;
    this.card = null;
  }
}
