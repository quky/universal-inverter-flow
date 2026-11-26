/**
 * Standalone native HTML top-layer <dialog> popup controller mounted per card instance
 * inside Shadow DOM. Zero dependency on browser_mod, button-card, or external modals.
 */

import type { HitTargetId } from '../svg/svg-renderer';
import type { PopupContentModel, PopupRow } from './popup-definitions';

export interface FlowPopupCallbacks {
  readonly onMoreInfo: (entityId: string) => void;
  readonly onClose?: (target: HitTargetId | undefined) => void;
}

export class FlowPopupDialog {
  private readonly callbacks: FlowPopupCallbacks;
  private readonly dialog: HTMLDialogElement;
  private readonly titleEl: HTMLElement;
  private readonly closeBtn: HTMLButtonElement;
  private readonly bodyEl: HTMLElement;

  private activeTarget?: HitTargetId;
  private triggerEl: HTMLElement | SVGElement | null = null;
  private disposed = false;

  private readonly handleBackdropClick = (ev: MouseEvent): void => {
    if (ev.target === this.dialog) {
      this.close();
    }
  };

  private readonly handleCancel = (ev: Event): void => {
    ev.preventDefault();
    this.close();
  };

  private readonly handleKeyDown = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      ev.preventDefault();
      ev.stopPropagation();
      this.close();
      return;
    }

    if (ev.key === 'Tab' && this.isOpen()) {
      const focusables = this.getFocusableElements();
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const root = this.dialog.getRootNode() as Document | ShadowRoot;
      const current = root.activeElement ?? document.activeElement;

      if (ev.shiftKey && (current === first || !this.dialog.contains(current as Node))) {
        ev.preventDefault();
        last.focus();
      } else if (!ev.shiftKey && current === last) {
        ev.preventDefault();
        first.focus();
      }
    }
  };

  constructor(callbacks: FlowPopupCallbacks) {
    this.callbacks = callbacks;

    this.dialog = document.createElement('dialog');
    this.dialog.className = 'uif-popup-dialog';
    this.dialog.setAttribute('aria-modal', 'true');

    const surface = document.createElement('div');
    surface.className = 'uif-popup-surface';

    const header = document.createElement('div');
    header.className = 'uif-popup-header';

    this.titleEl = document.createElement('h2');
    this.titleEl.className = 'uif-popup-title';
    this.titleEl.id = `uif-popup-title-${Math.random().toString(36).slice(2, 8)}`;
    this.dialog.setAttribute('aria-labelledby', this.titleEl.id);

    this.closeBtn = document.createElement('button');
    this.closeBtn.type = 'button';
    this.closeBtn.className = 'uif-popup-close';
    this.closeBtn.textContent = '✕';
    this.closeBtn.addEventListener('click', () => this.close());

    header.append(this.titleEl, this.closeBtn);

    this.bodyEl = document.createElement('div');
    this.bodyEl.className = 'uif-popup-body';

    surface.append(header, this.bodyEl);
    this.dialog.appendChild(surface);

    this.dialog.addEventListener('click', this.handleBackdropClick);
    this.dialog.addEventListener('cancel', this.handleCancel);
    this.dialog.addEventListener('keydown', this.handleKeyDown);
  }

  public get element(): HTMLDialogElement {
    return this.dialog;
  }

  public isOpen(): boolean {
    return this.dialog.open || this.dialog.hasAttribute('open');
  }

  public getOpenTarget(): HitTargetId | undefined {
    return this.isOpen() ? this.activeTarget : undefined;
  }

  public open(
    model: PopupContentModel,
    triggerEl?: HTMLElement | SVGElement | null,
  ): void {
    if (this.disposed) return;

    this.activeTarget = model.target;
    this.triggerEl = triggerEl ?? null;
    this.dialog.setAttribute('data-popup-target', model.target);
    this.patchContent(model);

    if (!this.isOpen()) {
      if (typeof this.dialog.showModal === 'function') {
        try {
          this.dialog.showModal();
        } catch {
          this.dialog.setAttribute('open', '');
        }
      } else {
        this.dialog.setAttribute('open', '');
      }
    }

    this.closeBtn.focus({ preventScroll: true });
  }

  /**
   * Patches open dialog DOM smoothly while live telemetry updates arrive,
   * preserving scroll position & focus without reopening the dialog.
   */
  public update(model: PopupContentModel): void {
    if (!this.isOpen() || this.activeTarget !== model.target) {
      return;
    }
    this.patchContent(model);
  }

  public close(): void {
    const prevTarget = this.activeTarget;
    if (this.isOpen()) {
      if (typeof this.dialog.close === 'function') {
        try {
          this.dialog.close();
        } catch {
          this.dialog.removeAttribute('open');
        }
      } else {
        this.dialog.removeAttribute('open');
      }
    }
    this.activeTarget = undefined;

    const toRestore = this.triggerEl;
    this.triggerEl = null;
    if (toRestore && toRestore.isConnected && typeof toRestore.focus === 'function') {
      toRestore.focus({ preventScroll: true });
    }
    this.callbacks.onClose?.(prevTarget);
  }

  public dispose(): void {
    this.disposed = true;
    if (this.isOpen()) {
      if (typeof this.dialog.close === 'function') {
        try {
          this.dialog.close();
        } catch {
          this.dialog.removeAttribute('open');
        }
      } else {
        this.dialog.removeAttribute('open');
      }
    }
    this.activeTarget = undefined;
    this.triggerEl = null;
    this.dialog.removeEventListener('click', this.handleBackdropClick);
    this.dialog.removeEventListener('cancel', this.handleCancel);
    this.dialog.removeEventListener('keydown', this.handleKeyDown);
    this.dialog.remove();
  }

  private getFocusableElements(): HTMLElement[] {
    const candidates = Array.from(
      this.dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    return candidates;
  }

  private patchContent(model: PopupContentModel): void {
    if (this.titleEl.textContent !== model.title) {
      this.titleEl.textContent = model.title;
    }
    this.closeBtn.setAttribute('aria-label', model.closeAriaLabel);

    const prevScrollTop = this.bodyEl.scrollTop;
    const sectionKeySig = model.sections
      .map((s) => `${s.title}:${s.rows.map((r) => r.id).join(',')}`)
      .join('|');

    if (this.bodyEl.getAttribute('data-structure-sig') === sectionKeySig) {
      // Fast live-update path: preserve existing DOM buttons/focus & patch value/tone text only
      for (const sec of model.sections) {
        for (const row of sec.rows) {
          const rowEl = this.bodyEl.querySelector<HTMLElement>(
            `[data-row-id="${row.id}"]`,
          );
          if (!rowEl) continue;
          if (row.multiline) {
            rowEl.setAttribute('data-multiline', 'true');
          } else {
            rowEl.removeAttribute('data-multiline');
          }
          const valEl = rowEl.querySelector<HTMLElement>('.uif-popup-val');
          if (valEl && valEl.textContent !== row.value) {
            valEl.textContent = row.value;
          }
          if (valEl) {
            valEl.setAttribute('data-tone', row.tone ?? 'normal');
          }
          let noteEl = rowEl.querySelector<HTMLElement>('.uif-popup-note');
          if (row.note) {
            if (!noteEl) {
              noteEl = document.createElement('div');
              noteEl.className = 'uif-popup-note';
              rowEl.appendChild(noteEl);
            }
            if (noteEl.textContent !== row.note) {
              noteEl.textContent = row.note;
            }
          } else if (noteEl) {
            noteEl.remove();
          }
        }
      }
      return;
    }

    // Structural render path (initial open or config/entity map change)
    this.bodyEl.innerHTML = '';
    this.bodyEl.setAttribute('data-structure-sig', sectionKeySig);

    for (const sec of model.sections) {
      const secEl = document.createElement('section');
      secEl.className = 'uif-popup-section';

      const secHeader = document.createElement('div');
      secHeader.className = 'uif-popup-section-title';
      secHeader.textContent = sec.title;
      secEl.appendChild(secHeader);

      const listEl = document.createElement('div');
      listEl.className = 'uif-popup-list';

      for (const row of sec.rows) {
        listEl.appendChild(this.createRowElement(row, model.moreInfoAriaLabel));
      }

      secEl.appendChild(listEl);
      this.bodyEl.appendChild(secEl);
    }
    this.bodyEl.scrollTop = prevScrollTop;
  }

  private createRowElement(row: PopupRow, moreInfoAria: string): HTMLElement {
    const interactive = Boolean(row.entityId);
    const el = document.createElement(interactive ? 'button' : 'div');
    if (el instanceof HTMLButtonElement) {
      el.type = 'button';
      el.setAttribute('aria-label', `${row.label}: ${row.value} (${moreInfoAria})`);
      el.addEventListener('click', () => {
        if (row.entityId) {
          this.callbacks.onMoreInfo(row.entityId);
        }
      });
    }
    el.className = interactive
      ? 'uif-popup-row is-interactive'
      : 'uif-popup-row';
    el.setAttribute('data-row-id', row.id);
    if (row.multiline) {
      el.setAttribute('data-multiline', 'true');
    }
    if (row.entityId) {
      el.setAttribute('data-entity-id', row.entityId);
    }

    const mainLine = document.createElement('div');
    mainLine.className = 'uif-popup-main';

    const labelEl = document.createElement('span');
    labelEl.className = 'uif-popup-label';
    labelEl.textContent = row.label;

    const valEl = document.createElement('span');
    valEl.className = 'uif-popup-val';
    valEl.setAttribute('data-tone', row.tone ?? 'normal');
    valEl.textContent = row.value;

    mainLine.append(labelEl, valEl);
    el.appendChild(mainLine);

    if (row.note) {
      const noteEl = document.createElement('div');
      noteEl.className = 'uif-popup-note';
      noteEl.textContent = row.note;
      el.appendChild(noteEl);
    }

    return el;
  }
}
