import '@testing-library/jest-dom/vitest';

// jsdom does not implement Blob.text(), available in every supported browser.
if (typeof Blob.prototype.text !== 'function') {
  Blob.prototype.text = function text(this: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error ?? new Error('Unable to read blob'));
      reader.readAsText(this);
    });
  };
}
