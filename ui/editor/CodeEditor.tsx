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
      color: '#000018',
      backgroundColor: '#ffffff',
      fontSize: '14px',
      height: '100%',
    },
    '.cm-content': {
      fontFamily: "'Geist Mono Variable', 'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      padding: '12px 0',
      caretColor: '#1078ff',
    },
    '.cm-gutters': {
      backgroundColor: '#f7f9fe',
      // 5.1:1 against #f7f9fe at 14px (WCAG AA body text).
      color: '#64748b',
      border: 'none',
    },
    '.cm-activeLine': { backgroundColor: 'rgba(16, 120, 255, 0.05)' },
    '.cm-activeLineGutter': { backgroundColor: 'rgba(16, 120, 255, 0.08)' },
    '.cm-selectionBackground, &.cm-focused .cm-selectionBackground': {
      backgroundColor: 'rgba(16, 120, 255, 0.16)',
    },
    '.cm-keyword': { color: '#0a5fd6', fontWeight: '500' },
    '.cm-variableName': { color: '#000018' },
    '.cm-number': { color: '#a15c00' },
    '.cm-string': { color: '#157a3b' },
    '.cm-string.cm-invalid': { color: '#c02626', textDecoration: 'underline wavy' },
    '.cm-comment': { color: '#64748b' },
    '.cm-operator': { color: '#475569' },
    '.cm-punctuation': { color: '#64748b' },
    '.cm-invalid': { color: '#c02626', textDecoration: 'underline wavy' },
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
