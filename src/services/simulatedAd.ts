import type { AdResult } from './ads';

const AD_SECONDS = 6;

/** Stands in for Google while developing, with a button for each way an ad can end. */
export function showSimulatedAd(): Promise<AdResult> {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'simulated-ad';
    const text = document.createElement('p');
    dialog.append(text);

    let secondsLeft = AD_SECONDS;
    const finish = (result: AdResult): void => {
      clearInterval(timer);
      dialog.remove();
      resolve(result);
    };
    const addButton = (label: string, result: AdResult): HTMLButtonElement => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => finish(result);
      dialog.append(button);
      return button;
    };

    const done = addButton('Terminar anuncio', 'viewed');
    addButton('Cerrar antes', 'dismissed');
    addButton('Simular sin anuncio', 'unavailable');
    addButton('Simular bloqueador', 'blocked');

    const update = (): void => {
      done.disabled = secondsLeft > 0;
      text.textContent = secondsLeft > 0 ? `ANUNCIO SIMULADO: ${secondsLeft} s` : 'ANUNCIO SIMULADO: terminado';
    };
    const timer = setInterval(() => {
      secondsLeft -= 1;
      update();
    }, 1000);

    update();
    dialog.addEventListener('cancel', () => finish('dismissed'));
    document.body.append(dialog);
    dialog.showModal();
  });
}
