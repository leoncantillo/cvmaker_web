import { useState, type ReactElement } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import RichText from '../src/components/RichText';
import RichTextEditor from '../src/components/RichTextEditor';
import { richTextToPlain, toRichHtml } from '../src/config/richText';

afterEach(cleanup);

describe('rich text conversion', () => {
  it('reads earlier plain text with dashes as a list', () => {
    expect(toRichHtml('Responsabilidades:\n- Ventas & caja\n\n- Inventario')).toBe(
      '<p>Responsabilidades:</p><ul><li><p>Ventas &amp; caja</p></li><li><p>Inventario</p></li></ul>',
    );
    expect(toRichHtml('Uno\nDos\n\nTres <b>')).toBe('<p>Uno<br>Dos</p><p>Tres &lt;b&gt;</p>');
    expect(toRichHtml('')).toBe('');
  });

  it('gives the ATS analysis plain text without markup', () => {
    const plain = 'Responsabilidades:\n- Ventas & caja\n- Inventario';
    expect(richTextToPlain(plain)).toBe(plain);
    expect(richTextToPlain('<p>Lideré <strong>5</strong> personas</p><ul><li><p>Uno</p></li></ul>')).toBe(
      'Lideré 5 personas\n- Uno',
    );
  });
});

describe('RichText', () => {
  it('renders lists and drops unsafe markup', () => {
    const { container } = render(
      <RichText
        className="x"
        value={'<p onclick="a()">Hola <a href="javascript:a()">tú</a><img src=x onerror="a()"></p><script>a()</script><ul><li>Uno</li></ul>'}
      />,
    );
    expect(container.innerHTML).toBe(
      '<div class="a4-rich-text x"><p>Hola tú</p><ul><li>Uno</li></ul></div>',
    );
  });
});

describe('RichTextEditor', () => {
  it('does not report changes until the user edits, then toggles bullets', async () => {
    const onChange = vi.fn();
    render(<RichTextEditor label="Logros" value="Vendí más" onChange={onChange} />);
    expect(screen.getByRole('textbox', { name: 'Logros' })).toHaveTextContent('Vendí más');
    expect(onChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Viñetas' }));
    expect(onChange).toHaveBeenLastCalledWith('<ul><li><p>Vendí más</p></li></ul>');
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Viñetas' })).toHaveAttribute('aria-pressed', 'true');
    });
  });

  it('shows the right text after an earlier item is removed', () => {
    function List(): ReactElement {
      const [items, setItems] = useState(['Primero', 'Segundo']);
      return (
        <>
          {items.map((item, i) => (
            <RichTextEditor
              key={i}
              label={`Item ${i}`}
              value={item}
              onChange={(html) => setItems(items.map((old, j) => (j === i ? html : old)))}
            />
          ))}
          <button type="button" onClick={() => setItems(items.slice(1))}>Quitar</button>
        </>
      );
    }
    render(<List />);
    fireEvent.click(screen.getByRole('button', { name: 'Quitar' }));
    expect(screen.getAllByRole('textbox')).toHaveLength(1);
    expect(screen.getByRole('textbox')).toHaveTextContent('Segundo');
  });
});
