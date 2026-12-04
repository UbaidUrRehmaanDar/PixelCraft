import { describe, expect, it } from 'vitest';
import { lex } from '../../core/lexer/lexer.ts';
import { parse } from '../../core/parsers/recursiveDescent.ts';
import { analyze } from '../../core/semantic/analyzer.ts';
import { generateTac } from '../../core/icg/generate.ts';
import { optimize } from '../../core/optimize/index.ts';
import { analyzeTarget } from '../../core/target/analyze.ts';
import { assemble, emitAssembly, emitJavaScript, runAssembly } from '../../core/target/index.ts';
import type { JsArtifact } from '../../core/target/jsgen.ts';
import { createDeterministicHost } from '../../core/runtime/host.ts';
import { buildExecutionWorkerSource } from '../../core/runtime/workerSource.ts';
import { buildStandaloneHtml } from '../../core/runtime/standalone.ts';
import { DEMO_SOURCE } from '../../ui/editor/samples.ts';

function compile(source: string) {
  const parsed = parse(lex(source), source);
  const semantic = analyze(parsed.ast);
  expect(semantic.status).toBe('ok');
  const generation = generateTac(semantic);
  const optimized = optimize(generation.program);
  const target = analyzeTarget(optimized.optimized);
  const assembled = assemble(emitAssembly(optimized.optimized, target).text);
  expect(assembled.program).not.toBeNull();
  if (!assembled.program) throw new Error('assembly failed');
  const js = emitJavaScript(assembled.program, { maxSteps: 5_000 });
  expect(js.status).toBe('ok');
  return { js, assembled: assembled.program, target };
}

interface GeneratedApi {
  init: () => Record<string, unknown>;
  tick: () => Record<string, unknown>;
  setTrace: (enabled: boolean) => void;
  takeTrace: () => { events: Array<Record<string, unknown>>; truncated: boolean; dropped: number };
  state: () => Record<string, unknown>;
  run: (options?: { renderTicks?: number }) => Record<string, unknown>;
}

function createApi(js: JsArtifact, host: unknown = createDeterministicHost()): GeneratedApi {
  const factory = new Function(`${js.source}; return globalThis.PixelCraftCreateProgram;`) as () => (
    host: unknown,
  ) => GeneratedApi;
  return factory()(host);
}

describe('runtime host and worker source', () => {
  it('clamps colors, validates geometry and bounds console output', () => {
    const host = createDeterministicHost({ maxLines: 2 });
    expect(host.invoke('rgb', [300, -4, 12])).toBe('#ff000c');
    expect(host.invoke('rgba', [0, 16, 255, 0.5])).toBe('#0010ff80');
    host.invoke('print', [1]);
    host.invoke('print', [2]);
    host.invoke('print', [3]);
    const batch = host.drain();
    expect(batch.output).toEqual(['2', '3']);
    expect(batch.droppedLines).toBe(1);
    expect(() => host.invoke('draw_circle', [1, 2, -1, '#fff'])).toThrow(/radius/);
    expect(() => host.invoke('draw_rect', [1, 2, 3, 4, 'red'])).toThrow(/color/);
    try {
      host.invoke('print', [Number.NaN]);
    } catch {
      throw new Error('NaN print should stringify, not fault');
    }
  });

  it('executes the generated init/tick API with matching ordered output and draws', () => {
    const { js, assembled } = compile(DEMO_SOURCE);
    const host = createDeterministicHost();
    const api = createApi(js, host);
    api.setTrace(true);
    const initial = api.init();
    const initialBatch = host.drain();
    const ticks = [api.tick(), api.tick(), api.tick()];
    const tickBatch = host.drain();
    const trace = api.takeTrace();
    const batches = [initialBatch, tickBatch];
    const output = batches.flatMap((batch) => batch.output);
    const draws = batches.flatMap((batch) => batch.draws);
    const vm = runAssembly(assembled, { renderTicks: 3 });
    expect(output).toEqual(vm.output);
    expect(draws).toEqual(vm.draws);
    expect(initial.status).toBe('ok');
    expect(ticks.at(-1)?.frame).toBe(3);
    expect(ticks.at(-1)?.time).toBe(0.05);
    expect(trace.events.length).toBeGreaterThan(0);
    expect(trace.events[0]).toMatchObject({ functionName: '__init', pc: 0 });
  });

  it('stops on budget, host fault and uncaught user throw', () => {
    const loop = compile('while(true) { }').js;
    const stuck = createApi(loop);
    const stuckState = stuck.init();
    expect((stuckState.error as { code: string }).code).toBe('RUN002');
    expect(stuckState.status).toBe('error');

    const thrown = compile('throw "boom";').js;
    const thrownState = createApi(thrown).init();
    expect((thrownState.error as { code: string }).code).toBe('RUN001');
    expect((thrownState.error as { value: string }).value).toBe('boom');

    const host = createDeterministicHost();
    const api = createApi(compile('print(1);').js, host);
    api.init();
    expect(host.drain().output).toEqual(['1']);
  });

  it('preserves -0 in console output', () => {
    const { js } = compile('let x:float = -0.0; print(x);');
    const host = createDeterministicHost();
    const api = createApi(js, host);
    api.init();
    expect(host.drain().output).toEqual(['-0']);
  });

  it('builds a worker from generated JS with a fixed host and no eval', () => {
    const { js } = compile('print(2+3);');
    const source = buildExecutionWorkerSource(js);
    expect(source).toContain("case '0:0':");
    expect(source).toContain("self.onmessage = function");
    expect(source).toContain('PixelCraftCreateProgram');
    expect(source).toContain('Draw command limit');
    expect(source).not.toContain('eval(');
    expect(source).not.toContain('importScripts');
    expect(source).toContain(js.metadata.sourceHash);
  });

  it('exports one self-contained offline HTML with escaped title and no remote assets', () => {
    const { js } = compile('print(2+3);');
    const html = buildStandaloneHtml(js, { title: '</script><img src=x>', fileName: 'demo.pxl' });
    expect(html).toContain('<canvas id="surface"');
    expect(html).toContain('PixelCraft standalone');
    expect(html).toContain('&lt;/script&gt;');
    expect(html).not.toContain('<img src=x>');
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).toContain('WORKER_SOURCE');
    expect(html.indexOf('</script>')).toBe(html.lastIndexOf('</script>'));
  });
});

describe('caught user exceptions', () => {
  it('records a caught throw as an event and keeps running', () => {
    const source = 'try { throw "boom"; } catch (err) { print(err); } print("after");';
    const { js } = compile(source);
    const host = createDeterministicHost();
    const api = createApi(js, host);
    const state = api.init();
    const batch = host.drain();
    expect(state.status).toBe('ok');
    expect(batch.output).toEqual(['boom', 'after']);
    expect(batch.events).toHaveLength(1);
    expect(batch.events[0]).toMatchObject({ type: 'throw', value: 'boom', caught: true });
  });
});
