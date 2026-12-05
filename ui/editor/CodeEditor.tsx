import { useEffect, useRef } from 'react';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { bracketMatching, indentOnInput } from '@codemirror/language';
import { highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { pixelcraftLanguage } from './language.ts';

export interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}

const editorTheme = EditorView.theme(
  {
    '&': {
      color: '#e5e7eb',
      backgroundColor: '#0f172a',
      fontSize: '14px',
      height: '100%',
    },
    '.cm-content': {
      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      padding: '12px 0',
      caretColor: '#f97316',
    },
    '.cm-gutters': {
      backgroundColor: '#0b1220',
      // 4.5:1 against #0b1220 at 14px (WCAG AA body text).
      color: '#94a3b8',
      border: 'none',
    },
    '.cm-activeLine': { backgroundColor: 'rgba(59, 130, 246, 0.08)' },
    '.cm-activeLineGutter': { backgroundColor: 'rgba(59, 130, 246, 0.12)' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
      backgroundColor: 'rgba(59, 130, 246, 0.35)',
    },
    '.cm-keyword': { color: '#93c5fd', fontWeight: '600' },
    '.cm-variableName': { color: '#e5e7eb' },
    '.cm-number': { color: '#fbbf24' },
    '.cm-string': { color: '#86efac' },
    '.cm-string.cm-invalid': { color: '#fca5a5', textDecoration: 'underline wavy' },
    '.cm-comment': { color: '#94a3b8', fontStyle: 'italic' },
    '.cm-operator': { color: '#f9a8d4' },
    '.cm-punctuation': { color: '#94a3b8' },
    '.cm-invalid': { color: '#fca5a5', textDecoration: 'underline wavy' },
  },
  { dark: true },
);

export function CodeEditor({ value, onChange, ariaLabel = 'PixelCraft source editor' }: CodeEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const view = new EditorView({
      state: EditorState.create({
        doc: value,
        extensions: [
          lineNumbers(),
          highlightActiveLineGutter(),
          highlightActiveLine(),
          history(),
          indentOnInput(),
          bracketMatching(),
          keymap.of([...defaultKeymap, ...historyKeymap]),
          pixelcraftLanguage,
          editorTheme,
          EditorView.lineWrapping,
          EditorView.contentAttributes.of({
            'aria-label': ariaLabel,
            spellcheck: 'false',
            autocapitalize: 'off',
          }),
          EditorView.updateListener.of((update) => {
            if (update.docChanged) {
              onChangeRef.current(update.state.doc.toString());
            }
          }),
        ],
      }),
      parent: host,
    });
    viewRef.current = view;
    return () => {
      view.destroy();
      viewRef.current = null;
    };
    // The editor is created once; external value changes are applied below.
  }, [ariaLabel]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const current = view.state.doc.toString();
    if (current !== value) {
      view.dispatch({
        changes: { from: 0, to: current.length, insert: value },
      });
    }
  }, [value]);

  return <div className="code-editor" ref={hostRef} data-testid="code-editor" />;
}
