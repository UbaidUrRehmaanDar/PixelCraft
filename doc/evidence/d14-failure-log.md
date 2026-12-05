# D14 failure corpus — captured CLI output

Recorded 2026-12-05T15:44:05.415Z by `npm run release:failures` against the CLI in
this repository. Each block is real output; the failure cases are also asserted
by the automated suite (see the "failure" tests in `tests/unit`).

A malformed **grammar** is covered by the Grammar Lab diagnostics (`GRM001` with
a position) in `tests/unit/grammarLab.test.ts`; the CLI has no grammar subcommand,
so it is not repeated here.

### 01-bad-char.pxl

```text
$ npx tsx cli/main.ts public\release\failures\01-bad-char.pxl --run-ticks 1
LEX001 1:1 [lexical/error] Unexpected character "@"
lexical analysis failed: 1 diagnostic(s).
exit code: 1
```

### 02-bad-number.pxl

```text
$ npx tsx cli/main.ts public\release\failures\02-bad-number.pxl --run-ticks 1
LEX005 1:15 [lexical/error] Trailing decimal point: a float needs digits after "."
lexical analysis failed: 1 diagnostic(s).
exit code: 1
```

### 03-unterminated-string.pxl

```text
$ npx tsx cli/main.ts public\release\failures\03-unterminated-string.pxl --run-ticks 1
LEX002 1:7 [lexical/error] Unterminated string literal
  hint: Close the string with a double quote before the end of the line.
lexical analysis failed: 1 diagnostic(s).
exit code: 1
```

### 04-missing-semicolon.pxl

```text
$ npx tsx cli/main.ts public\release\failures\04-missing-semicolon.pxl --run-ticks 1
SYN001 2:1 [syntax/error] Expected ";" after Variable declaration
  hint: End the statement with a semicolon.
syntax analysis failed: 1 diagnostic(s).
exit code: 1
```

### 05-type-mismatch.pxl

```text
$ npx tsx cli/main.ts public\release\failures\05-type-mismatch.pxl --run-ticks 1
TYP001 1:13 [type/error] Cannot assign string to int
semantic analysis failed: 1 error(s), 0 warning(s).
exit code: 1
```

### 06-undeclared.pxl

```text
$ npx tsx cli/main.ts public\release\failures\06-undeclared.pxl --run-ticks 1
SEM001 1:1 [semantic/error] Undefined variable 'y'
  hint: Declare the variable before this assignment.
semantic analysis failed: 1 error(s), 0 warning(s).
exit code: 1
```

### 07-readonly-builtin.pxl

```text
$ npx tsx cli/main.ts public\release\failures\07-readonly-builtin.pxl --run-ticks 1
SEM009 1:1 [semantic/error] Assignment to read-only built-in 'frame'
  hint: frame and time are read-only tick values.
semantic analysis failed: 1 error(s), 0 warning(s).
exit code: 1
```

### 08-zero-divisor.pxl

```text
$ npx tsx cli/main.ts public\release\failures\08-zero-divisor.pxl --run-ticks 1
TYP010 1:20 [type/error] Statically known zero divisor for '/'
  hint: This check runs even with --no-opt and in unreachable code.
semantic analysis failed: 1 error(s), 0 warning(s).
exit code: 1
```

### 09-duplicate-case.pxl

```text
$ npx tsx cli/main.ts public\release\failures\09-duplicate-case.pxl --run-ticks 1
CTL011 4:3 [semantic/error] Duplicate switch case value 1
  hint: Case labels are decoded values; 0 and -0 are the same int label.
semantic analysis failed: 1 error(s), 0 warning(s).
exit code: 1
```

### 10-throw-non-string.pxl

```text
$ npx tsx cli/main.ts public\release\failures\10-throw-non-string.pxl --run-ticks 1
CTL013 1:7 [semantic/error] throw requires string, found int
  hint: User exceptions carry a string message.
semantic analysis failed: 1 error(s), 0 warning(s).
exit code: 1
```

### 11-missing-return.pxl

```text
$ npx tsx cli/main.ts public\release\failures\11-missing-return.pxl --run-ticks 1
CTL001 1:1 [semantic/error] Non-void function 'bad' has a path that falls through without return
  hint: Add a return on every normal path; an explicit throw is an allowed abrupt exit.
semantic analysis failed: 1 error(s), 0 warning(s).
exit code: 1
```

### 12-uncaught-throw.pxl

```text
$ npx tsx cli/main.ts public\release\failures\12-uncaught-throw.pxl --run-ticks 1
runtime status=error frame=0 time=0.000 instructions=2
runtime error RUN001: Uncaught user throw
OK: 10 tokens, 7 AST nodes, 0 symbols, 1 scopes, 0 frame(s), 3 TAC instruction(s), 2 block(s), 0 patch(es), optimization 3 -> 3 instruction(s), 0 change(s), equivalence=pass, target registers=1 spills=0 slots=0, assembly 2 instruction(s), verifier=ok, referenceVM=error, js=2 mapped case(s), jsHash=387737895e84…, runtime=error frame=0, output=0 line(s), draws=0
exit code: 0
```

### 13-infinite-loop.pxl

```text
$ npx tsx cli/main.ts public\release\failures\13-infinite-loop.pxl --run-ticks 1
runtime status=error frame=0 time=0.000 instructions=100000
runtime error RUN002: Instruction budget 100000 reached
OK: 13 tokens, 8 AST nodes, 0 symbols, 2 scopes, 0 frame(s), 8 TAC instruction(s), 4 block(s), 2 patch(es), optimization 8 -> 8 instruction(s), 0 change(s), equivalence=pass, target registers=1 spills=0 slots=0, assembly 5 instruction(s), verifier=ok, referenceVM=error, js=5 mapped case(s), jsHash=6393fafa1ef4…, runtime=error frame=0, output=0 line(s), draws=0
exit code: 0
```

### 14-bad-opcode.pasm

```text
$ npx tsx cli/main.ts translate public\release\failures\14-bad-opcode.pasm
ASM002 8:1 [assembly/error] Unknown opcode VADD.
assembly verification failed; no JavaScript was generated.
exit code: 1
```
