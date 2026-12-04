import { useCallback, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { createRunId } from '../core/common/ids.ts';
import { CodeEditor } from './editor/CodeEditor.tsx';
import { DEMO_SOURCE, EXAMPLES } from './editor/samples.ts';
import { Sidebar } from './shell/Sidebar.tsx';
import { TopBar } from './shell/TopBar.tsx';
import { Splash } from './shell/Splash.tsx';
import type { ViewId } from './navigation.ts';
import { lex } from '../core/lexer/lexer.ts';
import type { LexResult, Token } from '../core/lexer/tokens.ts';
import { LexView, type LexMode } from './views/LexView.tsx';
import { parse } from '../core/parsers/recursiveDescent.ts';
import type { ParseResult } from '../core/parsers/cst.ts';
import { GrammarView } from './views/GrammarView.tsx';
import { ParseView, type ParseMode } from './views/ParseView.tsx';
import { DfaView } from './views/DfaView.tsx';
import { KeywordTrieView } from './views/KeywordTrieView.tsx';
import { RegexLabView } from './views/RegexLabView.tsx';
import { GrammarLabView } from './views/GrammarLabView.tsx';
import { HomeView, type HomeSection } from './views/HomeView.tsx';
import { PhaseView } from './views/PhaseView.tsx';
import { CanvasDock, StatusBar, TokenDock } from './views/Docks.tsx';

const SPLASH_KEY = 'pixelcraft.splash.skip';

function safeGetSkip(): boolean {
  try {
    return localStorage.getItem(SPLASH_KEY) === '1';
  } catch {
    return false;
  }
}

function safeSetSkip(): void {
  try {
    localStorage.setItem(SPLASH_KEY, '1');
  } catch {
    /* storage may be blocked; the splash is still skippable */
  }
}

const HOME_SECTIONS: Partial<Record<ViewId, HomeSection>> = {
  home: 'overview',
  keywords: 'keywords',
  operators: 'operators',
  language: 'language',
};

export function App() {
  const [view, setView] = useState<ViewId>('home');
  const [source, setSource] = useState(DEMO_SOURCE);
  const [fileName, setFileName] = useState('animation.pxl');
  const [savedSource, setSavedSource] = useState(DEMO_SOURCE);
  const [message, setMessage] = useState('');
  const [runId, setRunId] = useState(() => createRunId());
  const [lexResult, setLexResult] = useState<LexResult | null>(null);
  const [lexStatus, setLexStatus] = useState<'not-run' | 'ok' | 'error'>('not-run');
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [syntaxStatus, setSyntaxStatus] = useState<'not-run' | 'ok' | 'error'>('not-run');
  const [splashOpen, setSplashOpen] = useState(() => !safeGetSkip());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const dirty = source !== savedSource;
  const homeSection = HOME_SECTIONS[view];
  const lineCount = useMemo(() => source.split(/\r\n|\r|\n/).length, [source]);

  const navigate = useCallback((next: ViewId) => {
    setView(next);
  }, []);

  const loadSource = useCallback((text: string, name: string) => {
    setSource(text);
    setSavedSource(text);
    setFileName(name);
    setMessage(`Loaded ${name}. Press Compile to run the lexer and parser.`);
    setRunId(createRunId());
    setLexResult(null);
    setLexStatus('not-run');
    setParseResult(null);
    setSyntaxStatus('not-run');
  }, []);

  const handleOpen = () => fileInputRef.current?.click();

  const handleFileChosen = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.name.endsWith('.pxl')) {
      setMessage('Only .pxl source files are accepted.');
      return;
    }
    if (file.size > 256 * 1024) {
      setMessage('File exceeds the 256 KiB source limit (IOF003).');
      return;
    }
    try {
      const text = await file.text();
      loadSource(text, file.name);
    } catch {
      setMessage('Could not read the file (IOF001).');
    }
  };

  const handleSave = () => {
    const blob = new Blob([source], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName.endsWith('.pxl') ? fileName : `${fileName}.pxl`;
    anchor.click();
    URL.revokeObjectURL(url);
    setSavedSource(source);
    setMessage(`Saved ${anchor.download}.`);
  };

  const handleCompile = () => {
    const nextRunId = createRunId();
    setRunId(nextRunId);
    const result = lex(source);
    setLexResult(result);
    if (result.diagnostics.length > 0) {
      setLexStatus('error');
      setSyntaxStatus('not-run');
      setParseResult(null);
      setMessage(
        `Lexical analysis found ${result.diagnostics.length} error(s). Later phases are skipped.`,
      );
      return;
    }
    setLexStatus('ok');
    const parsed = parse(result, source);
    setParseResult(parsed);
    if (parsed.diagnostics.length > 0) {
      setSyntaxStatus('error');
      setMessage(
        `Lexical analysis OK. Syntax analysis found ${parsed.diagnostics.length} error(s); semantic phases are skipped.`,
      );
    } else {
      setSyntaxStatus('ok');
      setMessage(
        `Lexical analysis OK: ${result.tokenCount} tokens. Syntax OK: ${parsed.astNodeCount} AST nodes, ${parsed.tokensConsumed}/${parsed.tokenCount} tokens consumed. Semantic analysis is the next gate (G5).`,
      );
    }
  };

  const handleTokenClick = (token: Token) => {
    setMessage(
      `Token ${token.kind} at line ${token.span.line}, col ${token.span.col}: ${JSON.stringify(token.lexeme)}`,
    );
  };

  const lexMode: LexMode | null =
    view === 'tokens'
      ? 'tokens'
      : view === 'token-summary'
        ? 'summary'
        : view === 'line-dfa'
          ? 'line-dfa'
          : view === 'lexical-errors'
            ? 'errors'
            : null;

  const parseMode: ParseMode | null =
    view === 'rd-trace'
      ? 'rd-trace'
      : view === 'parse-tree'
        ? 'parse-tree'
        : view === 'syntax-errors'
          ? 'syntax-errors'
          : null;

  const handleLoadDemo = () => {
    loadSource(EXAMPLES[0].source, 'animation.pxl');
  };

  const handleDontShowAgain = () => {
    safeSetSkip();
  };

  return (
    <div className="app">
      {splashOpen ? (
        <Splash
          onDone={() => setSplashOpen(false)}
          onDontShowAgain={handleDontShowAgain}
        />
      ) : null}

      <TopBar
        fileName={fileName}
        dirty={dirty}
        onOpen={handleOpen}
        onSave={handleSave}
        onLoadDemo={handleLoadDemo}
        onCompile={handleCompile}
        fileInputRef={fileInputRef}
        onFileChosen={handleFileChosen}
        message={message}
      />

      <div className="workspace">
        <Sidebar activeView={view} onSelect={navigate} />

        <main className="main-column">
          <section className="editor-panel" aria-label="Source editor">
            <header className="panel-bar">
              <span>
                <strong>{fileName}</strong>
                {dirty ? ' • unsaved' : ''}
              </span>
              <span className="panel-meta">
                {lineCount} lines · run <code>{runId}</code>
              </span>
            </header>
            <CodeEditor value={source} onChange={setSource} />
          </section>

          <section className="phase-area" aria-label="Phase view">
            {homeSection ? (
              <HomeView
                section={homeSection}
                onNavigate={(destination) => navigate(destination)}
                onLoadExample={(text) => loadSource(text, 'example.pxl')}
              />
            ) : lexMode ? (
              <LexView
                mode={lexMode}
                result={lexResult}
                onBack={() => navigate('home')}
                onTokenClick={handleTokenClick}
              />
            ) : view === 'master-dfa' ? (
              <DfaView onBack={() => navigate('home')} />
            ) : view === 'keyword-dfa' ? (
              <KeywordTrieView onBack={() => navigate('home')} />
            ) : view === 'regex-lab' ? (
              <RegexLabView onBack={() => navigate('home')} />
            ) : view === 'grammar' ? (
              <GrammarView onNavigate={(destination) => navigate(destination)} />
            ) : view === 'grammar-lab' ? (
              <GrammarLabView onBack={() => navigate('home')} />
            ) : parseMode ? (
              <ParseView
                mode={parseMode}
                result={parseResult}
                onBack={() => navigate('home')}
              />
            ) : (
              <PhaseView view={view} onBack={() => navigate('home')} />
            )}
          </section>
        </main>

        <aside className="right-dock" aria-label="Live results">
          <TokenDock result={lexResult} onTokenClick={handleTokenClick} />
          <CanvasDock stale={false} />
          <section className="dock" aria-label="Build status">
            <header className="dock-head">
              <h2>Build</h2>
            </header>
            <p className="dock-empty">
              Phase 3: full recursive-descent parser with CST/AST and panic-mode recovery.
              Next gate: semantic analysis and typed AST (G5).
            </p>
            <button
              type="button"
              className="button small"
              onClick={() => setSplashOpen(true)}
            >
              Replay splash
            </button>
          </section>
        </aside>
      </div>

      <StatusBar
        fileName={fileName}
        dirty={dirty}
        message={message || 'P1 foundation'}
        lexicalStatus={lexStatus}
        syntaxStatus={syntaxStatus}
      />
    </div>
  );
}
