# PCASM v1.0 — PixelCraft Virtual Assembly
### Text format, instruction semantics, ABI, assembler and verifier contract

**Status: FINAL for this project** — the `PROVISIONAL` label is removed.
The recorded instructor ruling (`doc/instructor-rulings.md`, **simulated** — not
the real lecturer) approved PCASM, and the implementation now matches the
approved convention: only `R1–R3` are allocated, `R0` carries returns, `R4–R6`
are scratch and `R7` is reserved, with the verifier rejecting misuse
(`tests/unit/abi.test.ts`). The real lecturer's written confirmation of the ISA
is still outstanding and is tracked in `doc/report.md` §12.

PCASM is a documented *virtual register machine* — a custom virtual educational
ISA. It is **not** x86, MIPS, RISC-V, ARM or WAT and must never be presented as
native machine assembly. If a real ISA is ever mandated, this file is replaced
behind the same `TargetBackend` interface; the front and middle end do not
change.

**Version string:** `.pcasm 1` — the assembler rejects any other version.
**Producer:** `core/target/asm.ts` from allocated TAC.
**Consumer:** `core/target/assembler.ts` (two passes) → `AssembledProgram` →
`core/target/jsgen.ts` and `core/target/vm.ts` (debug/reference only).

---

## 1. Machine model

| Item | Definition |
|---|---|
| Values | Typed, tagged: `int`, `float`, `string`, `bool`, `color`. `void` is never stored. |
| Numerics | IEEE-754 double, same rules as ADR-008 (`/`→float, `%` int, `-0` preserved). |
| Registers | `R0–R7`, one typed value each. **Approved convention:** `R0` carries return values (caller-clobbered); `R1–R3` are allocatable and callee-saved; `R4–R6` are scratch (caller-clobbered); `R7` is the reserved frame pointer. **Implemented:** only `R1–R3` are allocated; `RET` always names `R0` and a return value in `R1–R3` or a slot is moved there first. |
| Globals | `G0…G(n-1)`, typed, persist for the whole run. |
| Frame slots | `S0…S(n-1)`, typed, per activation. Indices `0..params-1` are parameters, then user locals, then spill slots. |
| Frames | One per call, held on an explicit frame stack (heap-allocated, no host recursion). |
| PC | Instruction index inside the current function, not a byte address. |
| Labels | Named targets resolved to instruction indices by the assembler. |
| Handlers | Explicit per-frame stack of `(frameId, catchPc)` records. |
| Ticks | Host-driven; `frame` int, `time = frame / 60` float, both read-only to programs. |

**Namespaces.** Functions, constants and labels are three separate namespaces;
duplicates inside one namespace are an `ASM004`. Registers, globals and slots
are three further typed spaces. IDs are ASCII: `[A-Za-z_][A-Za-z0-9_]*` for
functions/labels, `c[0-9]+` for constants, `G[0-9]+`, `S[0-9]+`, `R[0-7]`.

**No** includes, macros, foreign files, raw JS, self-modifying code, network,
filesystem or DOM access. `;` starts a comment **only outside** a quoted string
or JSON constant payload.

---

## 2. Concrete grammar (EBNF)

```ebnf
Program        = Header { Directive } { Function } EOF ;
Header         = ".pcasm" INT ;
Directive      = Canvas | Globals | Global | Entry | Render | Const ;
Canvas         = ".canvas" INT INT ;
Globals        = ".globals" INT ;                       (* count, may be 0 *)
Global         = ".global" INT Type ;                   (* index, mandatory per global *)
Entry          = ".entry" IDENT ;
Render         = ".render" ( IDENT | "none" ) ;
Const          = ".const" IDENT Type Literal ;

Function       = ".func" IDENT "params=" INT "slots=" INT "ret=" Type
                 { Param | Slot } { Instruction } ".end" ;
Param          = ".param" INT Type ;
Slot           = ".slot" INT Type ;
Type           = "int" | "float" | "string" | "bool" | "color" | "void" ;

Instruction    = Label | Op ;
Label          = IDENT ":" ;
Op             = SimpleOp | BinOp | UnOp | CmpOp | JumpOp | CondJumpOp
               | CallOp | CallVoidOp | ReturnOp | ReturnVoidOp
               | HostOp | HostVoidOp | FrameReadOp | HandlerOp | ThrowOp ;

SimpleOp       = "LDI" Reg "," ConstRef
               | "MOV" Reg "," Reg
               | "LDG" Reg "," GlobalRef | "STG" GlobalRef "," Reg
               | "LDS" Reg "," SlotRef   | "STS" SlotRef "," Reg
               | "WIDEN" Reg "," Reg ;
BinOp          = ("ADD" | "SUB" | "MUL") "." ("i" | "f") Reg "," Operand "," Operand
               | "DIV.f" Reg "," Operand "," Operand
               | "MOD.i" Reg "," Operand "," Operand
               | "CONCAT.s" Reg "," Operand "," Operand ;
UnOp           = ("NEG" "." ("i" | "f")) Reg "," Operand
               | "NOT.b" Reg "," Operand ;
CmpOp          = ("EQ" | "NE" | "LT" | "LE" | "GT" | "GE") ".b"
                 Reg "," Operand "," Operand ;
JumpOp         = "JMP" LabelRef ;
CondJumpOp     = ("JZ" | "JNZ") Reg "," LabelRef ;
CallOp         = "CALL" Reg "," IDENT "," "[" OperandList "]" ;
CallVoidOp     = "CALLV" IDENT "," "[" OperandList "]" ;
ReturnOp       = "RET" Operand ;
ReturnVoidOp   = "RETV" ;
HostOp         = "HOST" Reg "," IDENT "," "[" OperandList "]" ;
HostVoidOp     = "HOSTV" IDENT "," "[" OperandList "]" ;
FrameReadOp    = "READ_FRAME" Reg | "READ_TIME" Reg ;
HandlerOp      = "PUSH_H" LabelRef | "POP_H" ;
ThrowOp        = "THROW" Operand ;

Operand        = Reg | SlotRef | GlobalRef | ConstRef ;
OperandList    = [ Operand { "," Operand } ] ;
Literal        = INT | FLOAT | STRING | "true" | "false" | COLOR ;
```

`INT` may carry a leading `-` for immediates. `STRING` uses JSON escaping; the
assembler stores the decoded value and the exact source text for round-trip.
`COLOR` is written as a quoted JSON string whose decoded value matches
`^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$` and is normalized to
lowercase. `-0` is a distinct constant (see §6). `NaN`/`Infinity` are **not**
writable immediates; they arise at runtime.

**Directive order is fixed:** `.pcasm`, `.canvas`, `.globals`, all `.global`
rows in index order, `.entry`, `.render`, all `.const` rows, then functions.
Each directive appears exactly once except `.global` (exactly `.globals`
times) and `.const` (zero or more). Functions appear once each; `__init` and
`__render` are reserved and may not be user-declared.

**Mandatory metadata.** Every global declared in `.globals N` needs exactly one
`.global i type`. Every function needs `.func` with its signature, and exactly
one `.param i type` per parameter, plus exactly one `.slot i type` per
non-parameter slot. The assembler never infers a slot/global type from a store.

---

## 3. Instruction semantics

Notation: `Rd` destination register, `Ra/Rb` sources, all sources read
**before** the destination is written.

| Opcode | Semantics |
|---|---|
| `LDI Rd, cN` | `Rd = constants[N]` with its declared tag (including `-0`). |
| `MOV Rd, Rs` | copy value and tag. |
| `LDG Rd, Gx` / `STG Gx, Rs` | global load/store, tag-checked. |
| `LDS Rd, Sx` / `STS Sx, Rs` | frame slot load/store, tag-checked. |
| `WIDEN Rd, Rs` | int tag → float tag, numeric value unchanged. |
| `ADD.i/f`, `SUB.i/f`, `MUL.i/f` | typed arithmetic; `.i` requires int operands and yields int; `.f` accepts int/float (int widened implicitly) and yields float. |
| `DIV.f` | numeric operands, always yields float. |
| `MOD.i` | int × int → int; remainder sign follows dividend; `INT_MIN % -1` is 0. |
| `CONCAT.s` | string × string → string under the string-length cap. |
| `NEG.i/f`, `NOT.b` | unary; `.i` int, `.f` numeric→float, `.b` bool. |
| `EQ.b`/`NE.b` | strict same-tag equality; numeric int/float compare by value with `-0 == 0`; colors/strings compare by value. |
| `LT/LE/GT/GE.b` | numeric only; int/float allowed. |
| `JMP L` | `pc = L`. |
| `JZ Rb,L` / `JNZ Rb,L` | if `Rb` is `false`/`true` then jump, else `pc+1`. `Rb` must be bool. |
| `CALL Rd,f,[...]` | snapshot all operands left-to-right, push frame, bind params, `pc = f.entry`; on return store result in `Rd`. |
| `CALLV f,[...]` | same for a `void` function; no result. |
| `RET Rs` / `RETV` | pop frame (and its handlers), return value to caller or complete the host invocation. |
| `HOST Rd,b,[...]` / `HOSTV b,[...]` | whitelisted builtin with a typed, pre-evaluated argument vector; host errors are `RUN` diagnostics, never user throws. |
| `READ_FRAME Rd` / `READ_TIME Rd` | copy current `frame` (int) / `time` (float). |
| `PUSH_H L` / `POP_H` | push `(frameId,L)` / pop the top record; `POP_H` on an empty or foreign record is `ASM006`. |
| `GET_ERR Rd` | at catch entry, consume the pending exception string exactly once. |
| `THROW Rs` | raise a user string exception and unwind per §5. |

**Host whitelist.** `draw_rect(num,num,num,num,color)`, `draw_circle(num,num,num,color)`,
`draw_line(num,num,num,num,color)`, `draw_pixel(num,num,color)`,
`draw_text(string,num,num,color)`, `clear()`, `print(value≠void)`.
`canvas(w,h)` is metadata only and never appears as an instruction.
`rgb(int,int,int)` / `rgba(int,int,int,float)` are host calls returning `color`.
No other host name is legal (`ASM003`).

---

## 4. ABI and frame layout

```
frame = {
  functionId, callerFrameId, returnPc, resultSlot?, handlerDepth,
  slots: Value[nslots], regs: Value[8]   // fresh bank per frame
}
```

- `S0…S(params-1)` = parameters in declared order, bound by `CALL`.
- `S(params)…S(params+locals-1)` = user locals/constants in declaration order
  **by resolved SymbolId**, not by name.
- Remaining slots = spill slots created by the allocator.
- **Approved calling convention.** `R0` carries the return value and is
  caller-clobbered; `R1–R3` are allocatable and **callee-saved**, so a function
  must preserve them if it uses them; `R4–R6` are scratch and caller-clobbered;
  `R7` is the reserved frame pointer and may not be used as a data register.
  `CALL Rd` means "call, then copy the callee's `R0` into `Rd`"; values in `R0`
  and `R4–R6` must not be expected to survive a call.
- The register bank is per frame, which is what makes `R1–R3` callee-saved
  structurally: a callee has its own bank and cannot clobber the caller's.
  There are no parallel moves and no static link (functions are top-level only).
- **Activation record table in the UI shows slot indices**, optionally with an
  illustrative `slot × 8` byte offset only if a real byte layout is also
  implemented. Never call it native memory.
- Entry/render are invoked by the host in a fresh frame. `__init` and
  `__render` must be `params=0 ret=void`. `on_render` is lowered to
  `__render`; ticks call it with a fresh frame while globals persist.
- Direct recursion is allowed; the call-graph may be cyclic. No cross-function
  branches, no nested functions, no `return` in render.

---

## 5. Exceptions (explicit, not host exceptions)

- `PUSH_H` installs the handler for the **current frame**; the handler depth is
  tracked per CFG edge.
- `THROW` with a pending handler in the current or an enclosing frame:
  pop intervening frames (and their handlers and registers), keep the target
  frame, trim its handler stack to the matching record, set the pending
  exception string, jump to the catch entry. The catch block begins with
  `GET_ERR` into the catch binding's canonical slot.
- `THROW` with no handler: `RUN001`, original throw span + call stack, stop
  execution (including animation).
- Normal exit (`RET`/`RETV`), `break`, `continue` and `return` leaving a
  protected block emit the required `POP_H` instructions. A branch that merely
  leaves the `try` but stays in the same handler context keeps the handler.
- Resource limits, verifier faults and host faults are **not** catchable.

---

## 6. Numbers, constants and strings

- Constants are deduplicated by `(type, exact value)`; `-0` and `0` are
  distinct keys.
- `-0` must survive assembly → JS. The JS emitter writes it as `-0`, and
  comparisons of observable values use `Object.is` where the distinction
  matters.
- Integer literals are limited to `0…2147483647` at the lexer (`L01/LEX006`);
  arithmetic results are not clamped.
- Strings carry JSON-escaped text. The JS emitter additionally escapes `<`,
  U+2028 and U+2029 so exported HTML cannot be broken out of. The runtime
  prints strings as text (`textContent`), never as HTML.
- Constant folding never emits non-finite values as immediates; those arise at
  runtime.

---

## 7. Assembler (two real passes)

**Pass 1 — parse and collect.** String-aware tokenizer (quotes, escapes,
comments), parse the directives/function grammar, build the constant pool,
record `.func` signatures, parameter/slot metadata, labels with their
instruction indices, and every instruction with assembly line/column. Reject
malformed lines immediately.

**Pass 2 — resolve and verify.** Resolve every label to a local PC, every
`cN/Gx/Sx/f` to its declaration, check operand counts/kinds/ranges/tags, then
run the verifier below. Output:

```ts
interface AssembledProgram {
  version: 1; runId: string;
  canvas: { width: number; height: number };
  globals: { index: number; type: ValueType }[];
  constants: { id: string; type: ValueType; value: number | string | boolean }[];
  functions: {
    id: string; params: ValueType[]; slots: ValueType[]; ret: ValueType;
    entry: number;                              // always 0 after labels resolve
    instructions: DecodedInstruction[];         // resolved operands + PC
  }[];
  entry: string; render: string | null;
  debugMap: OriginEntry[];                      // see contracts.md
  text: string; textHash: string;              // sha-256 of canonical text
}
```

**Verifier rules (all mandatory).**
1. Exactly one valid header; version 1; fixed directive order; no duplicates.
2. `.canvas` ints in 1…4096; `.globals N` matches `.global` rows; each index
   once; types valid, never `void`.
3. Exactly one `.entry`; it names a declared `params=0 ret=void` function.
   `.render` is `none` or a declared `params=0 ret=void` function.
4. Every `.func` has `params/slots/ret`; `.param`/`.slot` cover exactly
   `0..n-1` once; no `void` params/slots/globals; a function's params are
   `S0…S(params-1)`.
5. Labels are unique per function and resolve to a real instruction index;
   branch targets are inside the same function; no branch to `.end`, no
   cross-function jumps; no normal jump into a catch entry.
6. Registers are `R0–R7`; globals/slots/constants are declared and in range;
   operand types are compatible with the opcode.
7. **Definite definition:** every register read on a reachable normal path is
   defined on all incoming paths (intersection at merges). Catch entries reset
   register validity; handlers must reload slots.
8. **Handler balance:** for every reachable normal path, the handler depth is
   consistent; `POP_H` matches the frame's record; no leaked handler; every
   `THROW` target is legal.
9. **Return correctness:** `RET` only with the declared `ret` tag; `RETV` only
   in `void`; no reachable fallthrough past the last instruction; implicit
   `RETV` only on normal `void` exit.
10. Calls: callee exists; argument count equals `params`; tags equal or
    explicitly widened; result used with the correct tag; `CALLV` only for
    `void`, `CALL` only for non-void.
11. Every reachable path ends in `RET/RETV/JMP/THROW` or a verified terminator;
    no instruction after an unconditional terminator is reachable.
12. Instructions/global/slot/constant counts and total source size stay under
    `docs/runtime-and-limits.md`.

Failure yields an `ASM***` diagnostic with assembly line/column and, via the
sidecar debug map, the originating source span. **Invalid assembly never
produces JS and never executes.**

---

## 8. Canonical example (valid, `.global` included)

Source: `canvas(800,600); let x:int=50; on_render { clear(); draw_rect(x,100,50,50,"#3b82f6"); x+=3; if(x>700){x=0;} }`

```asm
.pcasm 1
.canvas 800 600
.globals 1
.global 0 int
.entry __init
.render __render
.const c0 int 50
.const c1 int 0
.const c2 int 3
.const c3 int 100
.const c4 int 700
.const c5 color "#3b82f6"

.func __init params=0 slots=0 ret=void
  LDI R0, c0
  STG G0, R0
  RETV
.end

.func __render params=0 slots=0 ret=void
  HOSTV clear, []
  LDG R0, G0
  LDI R1, c3
  LDI R2, c0
  MOV R3, R2
  LDI R4, c5
  HOSTV draw_rect, [R0,R1,R2,R3,R4]
  LDG R0, G0
  LDI R1, c2
  ADD.i R0, R0, R1
  STG G0, R0
  LDG R0, G0
  LDI R1, c4
  GT.b R2, R0, R1
  JZ R2, L_done
  LDI R0, c1
  STG G0, R0
L_done:
  RETV
.end
```

The allocator may emit different but semantically equivalent registers; the
golden test compares decoded semantics and observable host logs, not text.

**Spill proof.** With more than four simultaneously live temps, the listing
contains real `STS`/`LDS` pairs and `.slot` rows for the spill slots.

---

## 9. Evidence the teacher will see

1. Text listing (`program.pasm`) with line numbers, labels, registers, comment
   legend, and source↔TAC↔assembly highlighting.
2. Label-resolution table (label → PC), decoded instruction table, and the
   verifier's pass/fail with each rule checked.
3. Mutation proof: editing a legal constant in the assembly Lab and
   reassembling changes the Canvas/console result; an invalid opcode or label
   blocks execution.
4. Reference VM trace: PC, opcode, register bank, slots, globals, frames,
   handler stack, pending exception, source origin.
5. Generated JS: one `switch (pc)` case per assembled instruction, with a
   debug range back to the assembly line.

---

## 10. Teacher acceptance checklist (fill in when answered)

- [x] PCASM approved as the target ISA, conditional on the real five-stage pipeline (simulated ruling)
- [ ] Text syntax accepted as shown — or corrections: ______
- [x] Register convention: `R0` return/caller-clobbered, `R1–R3` allocatable
      and callee-saved, `R4–R6` scratch caller-clobbered, `R7` reserved frame
      pointer — **approved** (simulated ruling; implementation alignment: `RC-1`)
- [ ] Frame/slot model (slot indices, no byte addresses) accepted — or: ______
- [ ] Sample lecture tables received and compared: ______
- [ ] Terminology: is "LLR" intended to mean LALR(1)? ______ ← ADR-005 / Q2
