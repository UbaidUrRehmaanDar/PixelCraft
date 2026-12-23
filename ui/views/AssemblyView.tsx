import { useEffect, useState } from 'react';
import type {
  AsmEmitResult,
  AssembledProgram,
  AssemblerResult,
  AsmInstruction,
  VmRunResult,
} from '../../core/target/index.ts';
import { assemble, runAssembly } from '../../core/target/index.ts';

export type AssemblyMode = 'assembly' | 'assembler';

interface AssemblyViewProps {
  mode: AssemblyMode;
  emit: AsmEmitResult;
  assembled: AssemblerResult;
  vm: VmRunResult | null;
}

function instructionText(instruction: AsmInstruction): string {
  const operandText = (operand: AsmInstruction['operands'][number]): string => {
    if (operand.kind === 'register') return operand.register;
    if (operand.kind === 'global') return `G${operand.index}`;
    if (operand.kind === 'slot') return `S${operand.index}`;
    return operand.id;
  };
  if (instruction.opcode === 'CALL' || instruction.opcode === 'HOST') {
    return `${instruction.opcode} ${instruction.dest ? operandText(instruction.dest) : '?'}, ${instruction.name}, [${instruction.args.map(operandText).join(', ')}]`;
  }
  if (instruction.opcode === 'CALLV' || instruction.opcode === 'HOSTV') {
    return `${instruction.opcode} ${instruction.name}, [${instruction.args.map(operandText).join(', ')}]`;
  }
  if (instruction.target) {
    return `${instruction.opcode} ${instruction.operands.map(operandText).join(', ')}${instruction.operands.length > 0 ? ', ' : ''}${instruction.target}${instruction.targetPc !== null ? ` → ${instruction.targetPc}` : ''}`;
  }
  return `${instruction.opcode}${instruction.operands.length > 0 ? ` ${instruction.operands.map(operandText).join(', ')}` : ''}`;
}

function AssemblyLineText({ line }: { line: string }) {
  if (line.trim() === '') return <> </>;
  const semi = line.indexOf(';');
  const code = semi >= 0 ? line.slice(0, semi) : line;
  const comment = semi >= 0 ? line.slice(semi) : '';
  const labelMatch = /^(\s*)([A-Za-z_][\w.]*):/.exec(code);
  const rest = labelMatch ? code.slice(labelMatch[0].length) : code;
  const tokens = rest.split(/(\s+|,)/);
  let firstWord = true;
  return (
    <>
      {labelMatch ? (
        <>
          {labelMatch[1]}
          <span className="asm-label">{labelMatch[2]}:</span>
        </>
      ) : null}
      {tokens.map((token, index) => {
        if (token.trim() === '' || token === ',') return <span key={index}>{token}</span>;
        let cls = 'asm-token';
        if (/^(R[0-7]|G\d+|S\d+)$/.test(token)) cls = 'asm-register';
        else if (/^-?\d+$/.test(token)) cls = 'asm-number';
        else if (/^".*"$/.test(token)) cls = 'asm-string';
        else if (firstWord) {
          cls = 'asm-opcode';
          firstWord = false;
        }
        return (
          <span key={index} className={cls}>
            {token}
          </span>
        );
      })}
      {comment ? <span className="asm-comment">{comment}</span> : null}
    </>
  );
}

function AssemblyLines({ text }: { text: string }) {
  return (
    <div className="table-wrap">
      <table className="asm-lines">
        <tbody>
          {text.split(/\r\n|\r|\n/).map((line, index) => (
            <tr key={index}>
              <td className="asm-line-number">{index + 1}</td>
              <td><code><AssemblyLineText line={line} /></code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function VerifierChecks({ assembled }: { assembled: AssemblerResult }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th scope="col">Rule</th><th scope="col">Check</th><th scope="col">Status</th><th scope="col">Detail</th></tr></thead>
        <tbody>
          {assembled.verifier.checks.map((check) => (
            <tr key={check.rule}>
              <td>{check.rule}</td>
              <td>{check.title}</td>
              <td><span className={`status-pill ${check.status === 'pass' ? 'ok' : check.status === 'fail' ? 'error' : ''}`}>{check.status}</span></td>
              <td>{check.detail}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LabelTable({ program }: { program: AssembledProgram }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th scope="col">Function</th><th scope="col">Label</th><th scope="col">Resolved PC</th></tr></thead>
        <tbody>
          {program.functions.flatMap((fn) =>
            Object.entries(fn.labels).map(([label, pc]) => (
              <tr key={`${fn.name}:${label}`}><td>{fn.name}</td><td><code>{label}</code></td><td>{pc}</td></tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}

function DecodedTable({ program }: { program: AssembledProgram }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr><th scope="col">Function</th><th scope="col">PC</th><th scope="col">Decoded instruction</th><th scope="col">Assembly line</th><th scope="col">TAC origin</th></tr></thead>
        <tbody>
          {program.functions.flatMap((fn) =>
            fn.instructions.map((instruction) => (
              <tr key={`${fn.name}:${instruction.pc}`}>
                <td>{fn.name}</td>
                <td>{instruction.pc}</td>
                <td><code>{instructionText(instruction)}</code></td>
                <td>{instruction.line}</td>
                <td><code>{instruction.tacId ?? '—'}</code>{instruction.sourceLine ? ` @${instruction.sourceLine}:${instruction.sourceColumn}` : ''}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}

function VmPanel({ vm }: { vm: VmRunResult | null }) {
  if (!vm) return <p className="honest-note">The reference VM has not run.</p>;
  return (
    <>
      <div className="semantic-stat-grid">
        <div><span>Status</span><strong>{vm.status}</strong></div>
        <div><span>Instructions</span><strong>{vm.instructions}</strong></div>
        <div><span>Frames peak</span><strong>{vm.framesPeak}</strong></div>
        <div><span>Console lines</span><strong>{vm.output.length}</strong></div>
        <div><span>Draw commands</span><strong>{vm.draws.length}</strong></div>
        <div><span>Trace</span><strong>{vm.traceTruncated ? 'truncated' : vm.steps.length}</strong></div>
      </div>
      {vm.error ? <p className="error-text"><strong>{vm.error.code}</strong> {vm.error.message}</p> : null}
      <div className="two-col">
        <section className="panel">
          <h3>Console output</h3>
          <pre className="code-block" data-testid="vm-output"><code>{vm.output.length > 0 ? vm.output.join('\n') : '(no output)'}</code></pre>
        </section>
        <section className="panel">
          <h3>Globals</h3>
          <pre className="code-block"><code>{JSON.stringify(vm.globals, null, 2)}</code></pre>
        </section>
      </div>
      <div className="table-wrap">
        <table>
          <thead><tr><th scope="col">Seq</th><th scope="col">Function</th><th scope="col">PC</th><th scope="col">Opcode</th><th scope="col">R0–R3</th><th scope="col">Handler depth</th></tr></thead>
          <tbody>
            {vm.steps.slice(0, 30).map((step) => (
              <tr key={step.seq}>
                <td>{step.seq}</td>
                <td>{step.functionName}</td>
                <td>{step.pc}</td>
                <td><code>{step.opcode}</code></td>
                <td><code>{step.registers.slice(0, 4).map((value) => value === undefined ? '·' : String(value)).join(' | ')}</code></td>
                <td>{step.handlerDepth}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {vm.steps.length > 30 ? <p className="honest-note">Showing the first 30 trace rows.</p> : null}
      <p className="honest-note">
        This is the PCASM reference VM for verification and debugging. It is not the production Run path; the
        assembly-derived JS runtime is built in G10/G11.
      </p>
    </>
  );
}

export function AssemblyView({ mode, emit, assembled, vm }: AssemblyViewProps) {
  const [labText, setLabText] = useState(emit.text);
  const [labResult, setLabResult] = useState<AssemblerResult>(assembled);
  const [labVm, setLabVm] = useState<VmRunResult | null>(vm);

  useEffect(() => {
    setLabText(emit.text);
    setLabResult(assembled);
    setLabVm(vm);
  }, [emit.text, assembled, vm]);

  const reassemble = () => {
    const result = assemble(labText);
    setLabResult(result);
    setLabVm(result.program ? runAssembly(result.program, { renderTicks: 2, maxSteps: 20_000 }) : null);
  };

  const program = labResult.program;
  const title = mode === 'assembly' ? 'PCASM assembly' : 'Assembler & labels';
  return (
    <div className="view-stack">
      <header className="view-header">
        <div>
          <span className="eyebrow">Target · Phase 9</span>
          <h1>{title}</h1>
          <p>
            {mode === 'assembly'
              ? 'Typed three-address code lowered to versioned PCASM text. The assembler and verifier consume this text; no JavaScript is generated here.'
              : 'String-aware parsing, two-pass label resolution, decoded instructions and the mandatory verifier. Invalid text never produces a program or executes.'}
          </p>
        </div>
        <span className={`status-pill ${assembled.status === 'ok' ? 'ok' : 'error'}`}>{assembled.status.toUpperCase()}</span>
      </header>

      <section className="panel">
        <div className="semantic-stat-grid">
          <div><span>Emit</span><strong>{emit.status}</strong></div>
          <div><span>Assembly instructions</span><strong>{emit.instructions}</strong></div>
          <div><span>Constants</span><strong>{emit.constants}</strong></div>
          <div><span>Labels</span><strong>{emit.labels}</strong></div>
          <div><span>Decoded</span><strong>{assembled.stats.instructions}</strong></div>
          <div><span>Verifier</span><strong>{assembled.verifier.status}</strong></div>
        </div>
        {emit.diagnostics.length > 0 ? (
          <ul className="diagnostic-list">
            {emit.diagnostics.map((diagnostic) => <li key={diagnostic.id} className={diagnostic.severity}><strong>{diagnostic.code}</strong> {diagnostic.message}</li>)}
          </ul>
        ) : null}
        {assembled.diagnostics.length > 0 ? (
          <ul className="diagnostic-list">
            {assembled.diagnostics.map((diagnostic) => <li key={diagnostic.id} className={diagnostic.severity}><strong>{diagnostic.code}</strong> line {diagnostic.span?.line ?? '?'}: {diagnostic.message}</li>)}
          </ul>
        ) : null}
      </section>

      <section className="panel">
        <h2>Generated text</h2>
        <AssemblyLines text={emit.text} />
        <p className="honest-note">
          The listing is the actual emitter output. Comments carry TAC and source origins; they never affect execution.
          PCASM is a virtual register ISA, not native x86/MIPS/RISC-V/ARM/WAT.
        </p>
      </section>

      <section className="panel">
        <h2>Assembly Lab</h2>
        <label className="field">
          <span>Editable assembly</span>
          <textarea
            aria-label="Editable assembly"
            value={labText}
            onChange={(event) => setLabText(event.target.value)}
            spellCheck={false}
            rows={18}
          />
        </label>
        <div className="grammar-lab-actions">
          <button type="button" onClick={reassemble}>Reassemble lab text</button>
          <span className="panel-meta">Reassembly is the only path from this text to the reference VM.</span>
        </div>
        <div className="two-col">
          <section className="panel">
            <h3>Lab result</h3>
            <p className={labResult.status === 'ok' ? 'ok-text' : 'error-text'}>
              Assembler: {labResult.status}; verifier: {labResult.verifier.status}.
            </p>
            {labResult.diagnostics.map((diagnostic) => (
              <p className="error-text" key={diagnostic.id}><strong>{diagnostic.code}</strong> {diagnostic.message}</p>
            ))}
          </section>
          <section className="panel">
            <h3>Reference VM</h3>
            <VmPanel vm={labVm} />
          </section>
        </div>
      </section>

      {mode === 'assembler' ? (
        <>
          <section className="panel">
            <h2>Verifier results</h2>
            <VerifierChecks assembled={labResult} />
          </section>
          <section className="panel">
            <h2>Label resolution</h2>
            {program ? <LabelTable program={program} /> : <p className="honest-note">No program was produced, so labels are not resolved.</p>}
          </section>
          <section className="panel">
            <h2>Decoded instructions</h2>
            {program ? <DecodedTable program={program} /> : <p className="honest-note">No decoded program exists.</p>}
            {program ? <p className="honest-note">Text fingerprint: <code>{program.textHash}</code> (SHA-256).</p> : null}
          </section>
        </>
      ) : (
        <section className="panel">
          <h2>Reference VM result</h2>
          <VmPanel vm={labVm} />
        </section>
      )}
    </div>
  );
}
