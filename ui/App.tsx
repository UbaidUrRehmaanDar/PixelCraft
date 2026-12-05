import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { createRunId } from '../core/common/ids.ts';
import type { Diagnostic } from '../core/common/diagnostic.ts';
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
import { SemanticView, type SemanticMode } from './views/SemanticView.tsx';
import { IcgView, type IcgArtifacts, type IcgMode } from './views/IcgView.tsx';
import { OptimizeView, type OptimizeMode } from './views/OptimizeView.tsx';
import { TargetView, type TargetMode } from './views/TargetView.tsx';
import { AssemblyView, type AssemblyMode } from './views/AssemblyView.tsx';
import { JsView, type JsMode } from './views/JsView.tsx';
import { ExecutionView, type ExecutionMode } from './views/ExecutionView.tsx';
import { useExecution } from './runtime/useExecution.ts';
import { buildStandaloneHtml } from '../core/runtime/standalone.ts';
import { HomeView, type HomeSection } from './views/HomeView.tsx';
import { ChecklistView } from './views/ChecklistView.tsx';
import { VivaView } from './views/VivaView.tsx';
import { DemoView } from './views/DemoView.tsx';
import { SelfTestView } from './views/SelfTestView.tsx';
import { CheatSheetsView } from './views/CheatSheetsView.tsx';
import { DiagnosticsView } from './views/DiagnosticsView.tsx';
import { OriginInspectorView } from './views/OriginInspectorView.tsx';
import { ExportView } from './views/ExportView.tsx';
import { ParserComparisonView } from './views/ParserComparisonView.tsx';
import { ReleaseView } from './views/ReleaseView.tsx';
import type { PhaseStatusRow } from './views/DiagnosticsView.tsx';
import { PhaseView } from './views/PhaseView.tsx';
import { CanvasDock, StatusBar, SymbolDock, TokenDock } from './views/Docks.tsx';
import { analyze } from '../core/semantic/analyzer.ts';
import { generateTac } from '../core/icg/generate.ts';
import { buildCfg } from '../core/icg/cfg.ts';
import type { SemanticResult } from '../core/semantic/model.ts';
import { optimize, resolveEnabled } from '../core/optimize/index.ts';
import type { OptimizeResult, PassId, SafePassId } from '../core/optimize/index.ts';
import { analyzeTarget } from '../core/target/analyze.ts';
import type { TargetAnalysisResult } from '../core/target/model.ts';
import { assemble, emitAssembly, emitJavaScript, runAssembly } from '../core/target/index.ts';
import type { AsmEmitResult, AssemblerResult, JsArtifact, VmRunResult } from '../core/target/index.ts';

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

interface AssemblyArtifacts {
  emit: AsmEmitResult;
  assembled: AssemblerResult;
  vm: VmRunResult | null;
  js: JsArtifact | null;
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
  const [semanticResult, setSemanticResult] = useState<SemanticResult | null>(null);
  const [semanticStatus, setSemanticStatus] = useState<'not-run' | 'ok' | 'error'>('not-run');
  const [icgResult, setIcgResult] = useState<IcgArtifacts | null>(null);
  const [icgStatus, setIcgStatus] = useState<'not-run' | 'ok' | 'error'>('not-run');
  const [optimizeResult, setOptimizeResult] = useState<OptimizeResult | null>(null);
  const [optimizeStatus, setOptimizeStatus] = useState<'not-run' | 'ok' | 'error'>('not-run');
  const [optimizeEnabled, setOptimizeEnabled] = useState<Record<PassId, boolean>>(() => resolveEnabled(undefined));
  const [targetResult, setTargetResult] = useState<TargetAnalysisResult | null>(null);
  const [targetStatus, setTargetStatus] = useState<'not-run' | 'ok' | 'error'>('not-run');
  const [allocatableCount, setAllocatableCount] = useState(3);
  const [assemblyArtifacts, setAssemblyArtifacts] = useState<AssemblyArtifacts | null>(null);
  const [assemblyStatus, setAssemblyStatus] = useState<'not-run' | 'ok' | 'error'>('not-run');
  const [jsStatus, setJsStatus] = useState<'not-run' | 'ok' | 'error'>('not-run');
  const [compiledSource, setCompiledSource] = useState(DEMO_SOURCE);
  const [splashOpen, setSplashOpen] = useState(() => !safeGetSkip());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingRunRef = useRef(false);
  const execution = useExecution();
  const startExecution = execution.start;

  const dirty = source !== savedSource;
  const homeSection = HOME_SECTIONS[view];
  const lineCount = useMemo(() => source.split(/\r\n|\r|\n/).length, [source]);

  const navigate = useCallback((next: ViewId) => {
    if (next === 'splash') {
      setView('home');
      setSplashOpen(true);
      return;
    }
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
    setSemanticResult(null);
    setSemanticStatus('not-run');
    setIcgResult(null);
    setIcgStatus('not-run');
    setOptimizeResult(null);
    setOptimizeStatus('not-run');
    setTargetResult(null);
    setTargetStatus('not-run');
    setAssemblyArtifacts(null);
    setAssemblyStatus('not-run');
    setJsStatus('not-run');
  }, []);

  const runOptimize = useCallback(
    (artifacts: IcgArtifacts, enabled: Record<PassId, boolean>): OptimizeResult => {
      const result = optimize(artifacts.generation.program, { enabled });
      setOptimizeResult(result);
      setOptimizeStatus(result.status === 'error' ? 'error' : 'ok');
      return result;
    },
    [],
  );

  const runTargetAnalysis = useCallback(
    (optimized: OptimizeResult, count: number): TargetAnalysisResult | null => {
      if (optimized.status === 'error') {
        setTargetResult(null);
        setTargetStatus('not-run');
        return null;
      }
      const result = analyzeTarget(optimized.optimized, {
        allocatableRegisters: Math.min(3, Math.max(1, count)) as 1 | 2 | 3,
      });
      setTargetResult(result);
      setTargetStatus(result.status === 'ok' ? 'ok' : 'error');
      return result;
    },
    [],
  );

  const runAssemblyPipeline = useCallback(
    (target: TargetAnalysisResult | null): AssemblyArtifacts | null => {
      if (!target || target.status === 'error') {
        setAssemblyArtifacts(null);
        setAssemblyStatus('not-run');
        setJsStatus('not-run');
        return null;
      }
      const emit = emitAssembly(target.program, target);
      const assembled = assemble(emit.text);
      const vm = assembled.program
        ? runAssembly(assembled.program, { renderTicks: 2, maxSteps: 20_000 })
        : null;
      const js = assembled.program ? emitJavaScript(assembled.program) : null;
      const artifacts = { emit, assembled, vm, js };
      setAssemblyArtifacts(artifacts);
      setAssemblyStatus(emit.status === 'ok' && assembled.status === 'ok' ? 'ok' : 'error');
      setJsStatus(js?.status === 'ok' ? 'ok' : js?.status === 'error' ? 'error' : 'not-run');
      return artifacts;
    },
    [],
  );

  const changeOptimizeOptions = (next: Record<PassId, boolean>) => {
    setOptimizeEnabled(next);
    if (icgResult && icgStatus === 'ok') {
      const result = runOptimize(icgResult, next);
      const target = runTargetAnalysis(result, allocatableCount);
      const assembly = runAssemblyPipeline(target);
      setMessage(
        result.noOptimization
          ? 'Optimization options changed: all safe passes are off. The IR is unchanged and still verified.'
          : `Optimization options changed: ${result.stats.inputInstructions} → ${result.stats.outputInstructions} instructions, ${result.stats.changes} change(s), equivalence ${result.equivalence.status}${target ? `, target ${target.status}` : ''}${assembly ? `, assembly ${assembly.assembled.status}` : ''}.`,
      );
    } else {
      setMessage('Optimization options changed. Compile to produce new results.');
    }
  };

  const handleAllocatableChange = (count: number) => {
    setAllocatableCount(count);
    if (!optimizeResult) return;
    const target = runTargetAnalysis(optimizeResult, count);
    const assembly = runAssemblyPipeline(target);
    setMessage(
      target
        ? `Register budget changed to ${count}: ${target.stats.allocatedToRegisters} temp(s) in registers, ${target.stats.spilled} spilled, ${target.stats.totalSlots} frame slot(s)${assembly ? `, assembly ${assembly.assembled.status}` : ''}.`
        : 'Register budget changed; target analysis did not run.',
    );
  };

  const handleToggleOptimize = (pass: SafePassId) => {
    changeOptimizeOptions({ ...optimizeEnabled, [pass]: !optimizeEnabled[pass] });
  };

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
    setCompiledSource(source);
    const nextRunId = createRunId();
    setRunId(nextRunId);
    const result = lex(source);
    setLexResult(result);
    if (result.diagnostics.length > 0) {
      setLexStatus('error');
      setSyntaxStatus('not-run');
      setParseResult(null);
      setSemanticResult(null);
      setSemanticStatus('not-run');
      setIcgResult(null);
      setIcgStatus('not-run');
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
      setSemanticResult(null);
      setSemanticStatus('not-run');
      setIcgResult(null);
      setIcgStatus('not-run');
      setOptimizeResult(null);
      setOptimizeStatus('not-run');
      setTargetResult(null);
      setTargetStatus('not-run');
      setAssemblyArtifacts(null);
      setAssemblyStatus('not-run');
      setMessage(
        `Lexical analysis OK. Syntax analysis found ${parsed.diagnostics.length} error(s); semantic analysis is skipped.`,
      );
    } else {
      setSyntaxStatus('ok');
      try {
        const semantic = analyze(parsed.ast);
        setSemanticResult(semantic);
        setSemanticStatus(semantic.status === 'ok' ? 'ok' : 'error');
        if (semantic.stats.errorCount > 0) {
          setIcgResult(null);
          setIcgStatus('not-run');
          setOptimizeResult(null);
          setOptimizeStatus('not-run');
          setTargetResult(null);
          setTargetStatus('not-run');
          setAssemblyArtifacts(null);
          setAssemblyStatus('not-run');
          setMessage(
            `Lexical analysis OK: ${result.tokenCount} tokens. Syntax OK: ${parsed.astNodeCount} AST nodes. Semantic analysis found ${semantic.stats.errorCount} error(s), ${semantic.stats.warningCount} warning(s); later phases are skipped.`,
          );
        } else {
          const generation = generateTac(semantic);
          const cfg = buildCfg(generation.program);
          const artifacts = { generation, cfg };
          setIcgResult(artifacts);
          setIcgStatus(
            generation.status === 'ok' && cfg.status === 'ok' ? 'ok' : 'error',
          );
          if (generation.status !== 'ok' || cfg.status !== 'ok') {
            setOptimizeResult(null);
            setOptimizeStatus('not-run');
            setTargetResult(null);
            setTargetStatus('not-run');
            setAssemblyArtifacts(null);
            setAssemblyStatus('not-run');
            setMessage(
              `Semantic OK, but ICG/CFG found ${generation.diagnostics.length + cfg.errors.length} error(s); later phases are skipped.`,
            );
          } else {
            const optimized = runOptimize(artifacts, optimizeEnabled);
            const target = runTargetAnalysis(optimized, allocatableCount);
            const assembly = runAssemblyPipeline(target);
            const base = `Lexical OK: ${result.tokenCount} tokens. Syntax OK: ${parsed.astNodeCount} AST nodes. Semantic OK: ${semantic.stats.symbolCount} symbols, ${semantic.stats.scopeCount} scopes. TAC OK: ${generation.instructions.length} instructions, ${cfg.functions.reduce((sum, fn) => sum + fn.blocks.length, 0)} blocks, ${generation.backpatch.filter((event) => event.kind === 'patch').length} patches.`;
            setMessage(
              optimized.status === 'error'
                ? `${base} Optimization stopped: ${optimized.diagnostics.map((diagnostic) => `${diagnostic.code} ${diagnostic.message}`).join(' ')}`
                : `${base} Optimize ${optimized.noOptimization ? 'off' : 'OK'}: ${optimized.stats.inputInstructions} → ${optimized.stats.outputInstructions} instructions, ${optimized.stats.changes} change(s), equivalence ${optimized.equivalence.status}. Target ${target ? `${target.status}: ${target.stats.allocatedToRegisters} temp(s) in registers, ${target.stats.spilled} spilled, ${target.stats.totalSlots} slot(s).` : 'not run.'} Assembly ${assembly ? `${assembly.assembled.status}: ${assembly.emit.instructions} instruction(s).` : 'not run.'}`,
            );
          }
        }
      } catch (error) {
        setSemanticResult(null);
        setSemanticStatus('error');
        setMessage(`Semantic analysis failed internally: ${(error as Error).message}`);
      }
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

  const icgMode: IcgMode | null =
    view === 'tac'
      ? 'tac'
      : view === 'quadruples'
        ? 'quadruples'
        : view === 'triples'
          ? 'triples'
          : view === 'indirect-triples'
            ? 'indirect-triples'
            : view === 'backpatching'
              ? 'backpatching'
              : view === 'basic-blocks'
                ? 'basic-blocks'
                : view === 'cfg'
                  ? 'cfg'
                  : view === 'tac-interpreter'
                    ? 'tac-interpreter'
                    : null;

  const targetMode: TargetMode | null =
    view === 'liveness'
      ? 'liveness'
      : view === 'interference'
        ? 'interference'
        : view === 'regalloc'
          ? 'regalloc'
          : view === 'frame-layout'
            ? 'frame-layout'
            : null;

  const assemblyMode: AssemblyMode | null =
    view === 'assembly' ? 'assembly' : view === 'assembler' ? 'assembler' : null;

  const jsMode: JsMode | null =
    view === 'asm-js-map' ? 'asm-js-map' : view === 'generated-js' ? 'generated-js' : null;

  const executionMode: ExecutionMode | null =
    view === 'vm-trace' ? 'vm-trace' : view === 'canvas' ? 'canvas' : view === 'execution-errors' ? 'execution-errors' : null;

  const executionStale =
    execution.state.runId !== null &&
    (execution.state.runId !== runId || source !== compiledSource);

  const allDiagnostics = useMemo(() => {
    const diagnostics: Diagnostic[] = [
      ...(lexResult?.diagnostics ?? []),
      ...(parseResult?.diagnostics ?? []),
      ...(semanticResult?.diagnostics ?? []),
      ...(icgResult?.generation.diagnostics ?? []),
      ...(icgResult?.cfg.errors ?? []).map((error) => ({
        id: `cfg:${error.code}:${error.message}`,
        code: error.code,
        phase: 'icg' as const,
        severity: 'error' as const,
        message: error.message,
        ...(error.span ? { span: error.span } : {}),
      })),
      ...(optimizeResult?.diagnostics ?? []),
      ...(targetResult?.diagnostics ?? []),
      ...(assemblyArtifacts?.emit.diagnostics ?? []),
      ...(assemblyArtifacts?.assembled.diagnostics ?? []),
      ...(assemblyArtifacts?.js?.diagnostics ?? []),
    ];
    if (execution.state.error) {
      const error = execution.state.error;
      const mapping =
        error.pc && assemblyArtifacts?.js
          ? assemblyArtifacts.js.debugMap.find(
              (entry) => entry.functionName === error.pc?.functionName && entry.pc === error.pc?.pc,
            )
          : undefined;
      diagnostics.push({
        id: `runtime:${error.code}`,
        code: error.code,
        phase: 'runtime',
        severity: 'error',
        message: error.message,
        ...(mapping?.sourceLine
          ? {
              span: {
                start: 0,
                end: 0,
                line: mapping.sourceLine,
                col: mapping.sourceColumn ?? 1,
                endLine: mapping.sourceLine,
                endCol: (mapping.sourceColumn ?? 1) + 1,
              },
            }
          : {}),
      });
    }
    return diagnostics;
  }, [
    assemblyArtifacts,
    execution.state.error,
    icgResult,
    lexResult,
    optimizeResult,
    parseResult,
    semanticResult,
    targetResult,
  ]);

  const phaseStatusRows: PhaseStatusRow[] = [
    { label: 'Lexical', status: lexStatus, detail: lexResult ? `${lexResult.tokenCount} token(s)` : 'no scanner result' },
    { label: 'Syntax', status: syntaxStatus, detail: parseResult ? `${parseResult.astNodeCount} AST node(s)` : 'no parse result' },
    {
      label: 'Semantic',
      status: semanticStatus,
      detail: semanticResult ? `${semanticResult.stats.symbolCount} symbol(s)` : 'no typed AST',
    },
    { label: 'ICG', status: icgStatus, detail: icgResult ? `${icgResult.generation.instructions.length} TAC instruction(s)` : 'no TAC' },
    { label: 'Optimize', status: optimizeStatus, detail: optimizeResult ? `${optimizeResult.stats.outputInstructions} instruction(s)` : 'not run' },
    { label: 'Target', status: targetStatus, detail: targetResult ? `${targetResult.stats.spilled} spill(s)` : 'not run' },
    { label: 'Assembly', status: assemblyStatus, detail: assemblyArtifacts ? `${assemblyArtifacts.assembled.stats.instructions} instruction(s)` : 'not run' },
    { label: 'JS', status: jsStatus, detail: assemblyArtifacts?.js ? `${assemblyArtifacts.js.metadata.instructionCount} mapped case(s)` : 'not run' },
    {
      label: 'Execution',
      status:
        execution.state.status === 'error'
          ? 'error'
          : execution.state.status === 'idle'
            ? 'not-run'
            : 'ok',
      detail: execution.state.runId ?? 'not run',
    },
  ];

  const grammarLabConfig =
    view === 'grammar-lab'
      ? { heading: 'Paste any grammar', analysis: 'll1' as const, preset: undefined }
      : view === 'ambiguity'
        ? { heading: 'Ambiguity witness', analysis: 'ambiguity' as const, preset: 'ambiguous-expression' }
        : view === 'first-follow'
          ? { heading: 'Nullable, FIRST and FOLLOW', analysis: 'first-follow' as const, preset: 'nullable-chain' }
          : view === 'll1'
            ? { heading: 'LL(1) table and driver', analysis: 'll1' as const, preset: 'll-expression' }
            : view === 'lr0'
              ? { heading: 'LR(0) items', analysis: 'lr0' as const, preset: 'lr0' }
              : view === 'slr'
                ? { heading: 'SLR(1) table', analysis: 'slr' as const, preset: 'slr-not-lr0' }
                : view === 'clr'
                  ? { heading: 'CLR(1) table', analysis: 'clr' as const, preset: 'clr-not-slr' }
                  : view === 'lalr'
                    ? { heading: 'LALR(1) table', analysis: 'lalr' as const, preset: 'clr-not-lalr' }
                    : view === 'operator-precedence'
                      ? { heading: 'Operator precedence', analysis: 'operator' as const, preset: 'operator-grammar' }
                      : view === 'recursion'
                        ? { heading: 'Left recursion and factoring', analysis: 'first-follow' as const, preset: 'direct-recursion' }
                        : null;

  const optimizeMode: OptimizeMode | null =
    view === 'constant-folding'
      ? 'constant-folding'
      : view === 'dag'
        ? 'dag'
        : view === 'cse'
          ? 'cse'
          : view === 'dead-code'
            ? 'dead-code'
            : view === 'loop-labs'
              ? 'loop-labs'
              : view === 'peephole'
                ? 'peephole'
                : view === 'machine-idioms'
                  ? 'machine-idioms'
                  : view === 'opt-stats'
                    ? 'opt-stats'
                    : null;

  const semanticMode: SemanticMode | null =
    view === 'sdd'
      ? 'sdd'
      : view === 'annotated-tree'
        ? 'annotated-tree'
        : view === 'ast'
          ? 'ast'
          : view === 'symbol-table'
            ? 'symbol-table'
            : view === 'type-trace'
              ? 'type-trace'
              : view === 'activation'
                ? 'activation'
                : view === 'semantic-errors'
                  ? 'semantic-errors'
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

  const handleRun = () => {
    pendingRunRef.current = true;
    handleCompile();
  };

  const handleExportHtml = () => {
    const js = assemblyArtifacts?.js;
    if (!js || js.status !== 'ok') {
      setMessage('Export HTML is blocked: no verified assembly-derived JavaScript artifact.');
      return;
    }
    try {
      const html = buildStandaloneHtml(js, { title: fileName, fileName });
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName.replace(/\.pxl$/i, '') + '-standalone.html';
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage(`Exported ${anchor.download}: self-contained offline HTML with generated JS and fixed runtime.`);
    } catch (error) {
      setMessage(`Export failed: ${(error as Error).message}`);
    }
  };

  /**
   * Scrollable evidence panes (assembly listings, trace tables, code samples)
   * must be reachable by keyboard: axe-core reports `scrollable-region-focusable`
   * otherwise. One effect covers every current and future pane instead of
   * hand-editing dozens of components.
   */
  useEffect(() => {
    const mark = () => {
      for (const element of Array.from(
        document.querySelectorAll<HTMLElement>('pre, .table-wrap, .graph-scroll, .step-list'),
      )) {
        if (element.tabIndex < 0) element.tabIndex = 0;
      }
    };
    mark();
    const observer = new MutationObserver(mark);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  });

  useEffect(() => {
    if (!pendingRunRef.current) return;
    const blocked =
      lexStatus === 'error' ||
      syntaxStatus === 'error' ||
      semanticStatus === 'error' ||
      icgStatus === 'error' ||
      optimizeStatus === 'error' ||
      targetStatus === 'error' ||
      assemblyStatus === 'error' ||
      jsStatus === 'error';
    if (blocked) {
      pendingRunRef.current = false;
      setMessage('Run is blocked: a production phase failed. Fix the diagnostics; no worker was started.');
      return;
    }
    if (assemblyStatus === 'ok' && jsStatus === 'ok' && assemblyArtifacts?.js?.status === 'ok') {
      pendingRunRef.current = false;
      startExecution(assemblyArtifacts.js, runId);
    }
  }, [
    assemblyArtifacts,
    assemblyStatus,
    icgStatus,
    jsStatus,
    lexStatus,
    optimizeStatus,
    runId,
    semanticStatus,
    startExecution,
    syntaxStatus,
    targetStatus,
  ]);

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
        onRun={handleRun}
        onExportHtml={handleExportHtml}
        canRun
        canExportHtml={jsStatus === 'ok' && assemblyArtifacts?.js?.status === 'ok'}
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
            ) : view === 'grammar' || view === 'syntax' ? (
              <GrammarView onNavigate={(destination) => navigate(destination)} />
            ) : grammarLabConfig ? (
              <GrammarLabView
                key={view}
                onBack={() => navigate('home')}
                heading={grammarLabConfig.heading}
                initialAnalysis={grammarLabConfig.analysis}
                initialPreset={grammarLabConfig.preset}
              />
            ) : view === 'parser-comparison' ? (
              <ParserComparisonView onNavigate={(destination) => navigate(destination)} />
            ) : icgMode ? (
              <IcgView
                mode={icgMode}
                artifacts={icgResult}
                onBack={() => navigate('home')}
              />
            ) : jsMode ? (
              assemblyArtifacts?.js && assemblyArtifacts.assembled.program ? (
                <JsView
                  mode={jsMode}
                  js={assemblyArtifacts.js}
                  program={assemblyArtifacts.assembled.program}
                />
              ) : (
                <PhaseView view={view} onBack={() => navigate('home')} />
              )
            ) : executionMode ? (
              <ExecutionView
                mode={executionMode}
                state={execution.state}
                js={assemblyArtifacts?.js ?? null}
                stale={executionStale}
                onBack={() => navigate('home')}
              />
            ) : assemblyMode ? (
              assemblyArtifacts ? (
                <AssemblyView
                  mode={assemblyMode}
                  emit={assemblyArtifacts.emit}
                  assembled={assemblyArtifacts.assembled}
                  vm={assemblyArtifacts.vm}
                />
              ) : (
                <PhaseView view={view} onBack={() => navigate('home')} />
              )
            ) : targetMode ? (
              <TargetView
                mode={targetMode}
                result={targetResult}
                allocatableCount={allocatableCount}
                onAllocatableChange={handleAllocatableChange}
              />
            ) : optimizeMode ? (
              optimizeResult ? (
                <OptimizeView
                  mode={optimizeMode}
                  result={optimizeResult}
                  enabled={optimizeEnabled}
                  onToggle={handleToggleOptimize}
                  onSetEnabled={(value) =>
                    changeOptimizeOptions({
                      ...optimizeEnabled,
                      'constant-folding': value,
                      cse: value,
                      'dead-code': value,
                      peephole: value,
                    })
                  }
                  onReset={() => changeOptimizeOptions(resolveEnabled(undefined))}
                />
              ) : (
                <PhaseView view={view} onBack={() => navigate('home')} />
              )
            ) : semanticMode ? (
              <SemanticView
                mode={semanticMode}
                result={semanticResult}
                onBack={() => navigate('home')}
                onNavigate={(destination) => navigate(destination)}
              />
            ) : parseMode ? (
              <ParseView
                mode={parseMode}
                result={parseResult}
                onBack={() => navigate('home')}
              />
            ) : view === 'checklist' ? (
              <ChecklistView onNavigate={(destination) => navigate(destination)} />
            ) : view === 'viva' ? (
              <VivaView onNavigate={(destination) => navigate(destination)} />
            ) : view === 'demo' ? (
              <DemoView onNavigate={(destination) => navigate(destination)} />
            ) : view === 'self-test' ? (
              <SelfTestView onNavigate={(destination) => navigate(destination)} />
            ) : view === 'cheat-sheets' ? (
              <CheatSheetsView onNavigate={(destination) => navigate(destination)} />
            ) : view === 'origin-inspector' ? (
              <OriginInspectorView
                icg={icgResult}
                optimize={optimizeResult}
                target={targetResult}
                assembler={assemblyArtifacts?.assembled ?? null}
                js={assemblyArtifacts?.js ?? null}
                execution={execution.state}
                lex={lexResult}
                parse={parseResult}
              />
            ) : view === 'diagnostics' ? (
              <DiagnosticsView
                diagnostics={allDiagnostics}
                source={source}
                phases={phaseStatusRows}
                onNavigate={(destination) => navigate(destination)}
              />
            ) : view === 'release' ? (
              <ReleaseView onNavigate={(destination) => navigate(destination)} />
            ) : view === 'target-errors' ? (
              <DiagnosticsView
                diagnostics={allDiagnostics}
                source={source}
                phases={phaseStatusRows}
                initialPrefixes={['TGT', 'ASM', 'JSG']}
                onNavigate={(destination) => navigate(destination)}
              />
            ) : view === 'html-export' ? (
              <ExportView
                js={assemblyArtifacts?.js ?? null}
                artifactReady={jsStatus === 'ok'}
                onExport={handleExportHtml}
                onBack={() => navigate('home')}
              />
            ) : (
              <PhaseView view={view} onBack={() => navigate('home')} />
            )}
          </section>
        </main>

        <aside className="right-dock" aria-label="Live results">
          <TokenDock result={lexResult} onTokenClick={handleTokenClick} />
          <SymbolDock result={semanticResult} onOpen={() => navigate('symbol-table')} />
          <CanvasDock
            stale={executionStale}
            js={assemblyArtifacts?.js ?? null}
            execution={execution.state}
            speed={execution.speed}
            onRun={handleRun}
            onPause={execution.pause}
            onResume={execution.resume}
            onStep={execution.step}
            onStop={execution.stop}
            onRestart={execution.restart}
            onSpeed={execution.setSpeed}
          />
          <section className="dock" aria-label="Build status">
            <header className="dock-head">
              <h2>Build</h2>
            </header>
            <p className="dock-empty">
              Phase 11: Run executes the verified assembly-derived JavaScript in an isolated Blob
              worker. Fixed 1/60 s ticks, pause/step/stop, bounded console and draw logs, stale-frame
              labelling and offline self-contained HTML export. Next gate: the error catalogue and
              cross-phase evaluation dashboard (G12).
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
        semanticStatus={semanticStatus}
        icgStatus={icgStatus}
        optimizeStatus={optimizeStatus}
        targetStatus={targetStatus}
        assemblyStatus={assemblyStatus}
        jsStatus={jsStatus}
        executionStatus={
          execution.state.status === 'error'
            ? 'error'
            : execution.state.status === 'idle'
              ? 'not-run'
              : 'ok'
        }
        errorCount={
          (lexResult?.diagnostics.length ?? 0) +
          (parseResult?.diagnostics.length ?? 0) +
          (semanticResult?.stats.errorCount ?? 0) +
          (icgResult ? icgResult.generation.diagnostics.length + icgResult.cfg.errors.length : 0) +
          (optimizeResult
            ? optimizeResult.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length
            : 0) +
          (targetResult
            ? targetResult.diagnostics.filter((diagnostic) => diagnostic.severity === 'error').length
            : 0) +
          (assemblyArtifacts
            ? assemblyArtifacts.emit.diagnostics.length +
              assemblyArtifacts.assembled.diagnostics.length +
              (assemblyArtifacts.js?.diagnostics.length ?? 0)
            : 0) +
          (execution.state.error ? 1 : 0)
        }
        symbolCount={semanticResult?.stats.symbolCount ?? 0}
        onOpenErrors={() =>
          navigate(
            semanticResult
              ? 'semantic-errors'
              : parseResult
                ? 'syntax-errors'
                : 'lexical-errors',
          )
        }
        onOpenSymbols={() => navigate('symbol-table')}
      />
    </div>
  );
}
