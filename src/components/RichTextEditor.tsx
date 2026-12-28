import { useEffect, useRef, type ReactElement } from 'react';
import { EditorContent, useEditor, useEditorState, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBold,
  faItalic,
  faListOl,
  faListUl,
  type IconDefinition,
} from '@fortawesome/free-solid-svg-icons';
import { hasBulletLines, plainTextToHtml, toRichHtml } from '../config/richText';
import '../styles/RichTextEditor.scss';

const EXTENSIONS = [
  StarterKit.configure({
    blockquote: false,
    code: false,
    codeBlock: false,
    heading: false,
    horizontalRule: false,
    link: false,
    strike: false,
    trailingNode: false,
    underline: false,
  }),
];

interface ToolbarAction {
  mark: 'bold' | 'italic' | 'bulletList' | 'orderedList';
  label: string;
  icon: IconDefinition;
  run: (editor: Editor) => void;
}

const ACTIONS: ToolbarAction[] = [
  { mark: 'bulletList', label: 'Viñetas', icon: faListUl, run: (e) => e.chain().focus().toggleBulletList().run() },
  { mark: 'orderedList', label: 'Lista numerada', icon: faListOl, run: (e) => e.chain().focus().toggleOrderedList().run() },
  { mark: 'bold', label: 'Negrita', icon: faBold, run: (e) => e.chain().focus().toggleBold().run() },
  { mark: 'italic', label: 'Cursiva', icon: faItalic, run: (e) => e.chain().focus().toggleItalic().run() },
];

interface RichTextEditorProps {
  label: string;
  value: string;
  placeholder?: string;
  onChange: (html: string) => void;
}

export default function RichTextEditor({ label, value, placeholder, onChange }: RichTextEditorProps): ReactElement {
  const currentValue = useRef(value);

  const editor = useEditor({
    extensions: EXTENSIONS,
    content: toRichHtml(value),
    editorProps: {
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': label },
      // Text copied with "- " or "•" lines becomes a real list.
      handlePaste: (view, event) => {
        const text = event.clipboardData?.getData('text/plain') ?? '';
        if (event.clipboardData?.getData('text/html') || !hasBulletLines(text)) return false;
        return view.pasteHTML(plainTextToHtml(text));
      },
    },
    onUpdate: ({ editor: updated }) => {
      const html = updated.isEmpty ? '' : updated.getHTML();
      currentValue.current = html;
      onChange(html);
    },
  });

  // Items are keyed by position, so removing one hands this editor another item's text.
  useEffect(() => {
    if (value === currentValue.current) return;
    currentValue.current = value;
    editor.commands.setContent(toRichHtml(value), { emitUpdate: false });
  }, [editor, value]);

  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      isEmpty: current.isEmpty,
      active: ACTIONS.filter(({ mark }) => current.isActive(mark)).map(({ mark }) => mark),
    }),
  });

  return (
    <div className="rich-text-editor">
      <div className="rich-text-toolbar" role="toolbar" aria-label={`Formato: ${label}`}>
        {ACTIONS.map(({ mark, label: actionLabel, icon, run }) => (
          <button
            key={mark}
            type="button"
            title={actionLabel}
            aria-label={actionLabel}
            aria-pressed={state.active.includes(mark)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => run(editor)}
          >
            <FontAwesomeIcon icon={icon} />
          </button>
        ))}
      </div>
      <div className="rich-text-body">
        {state.isEmpty && !state.active.length && placeholder && (
          <span className="rich-text-placeholder" aria-hidden="true">{placeholder}</span>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
