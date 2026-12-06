.pcasm 1
.canvas 800 600
.globals 0
.entry __init
.render none
.const c0 int 0
.const c1 int 10
.const c2 int 60
.const c3 int 100
.const c4 int 50
.const c5 string "#3b82f6"
.const c6 int 1

.func __init params=0 slots=3 ret=void
  .slot 0 int
  .slot 1 int
  .slot 2 int
  LDI R1, c0 ; tac:1 L2:20
  STS S0, R1 ; tac:2 L2:6
L1:
  LDS R1, S0 ; tac:4 L2:23
  LDI R2, c1 ; tac:5 L2:27
  LT.b R1, R1, R2 ; tac:6 L2:23
  JNZ R1, L2 ; tac:7 L2:23
  JZ R1, L4 ; tac:8 L2:23
L2:
  LDS R1, S0 ; tac:10 L3:13
  LDI R2, c2 ; tac:11 L3:17
  MUL.i R3, R1, R2 ; tac:12 L3:13
  LDI R6, c3 ; tac:13 L3:21
  STS S1, R6
  LDI R6, c4 ; tac:14 L3:26
  STS S2, R6
  LDI R1, c4 ; tac:15 L3:30
  LDI R2, c5 ; tac:16 L3:34
  HOSTV draw_rect, [R3,S1,S2,R1,R2] ; tac:17 L3:3
L3:
  LDS R1, S0 ; tac:20 L2:31
  LDI R2, c6 ; tac:21 L2:36
  ADD.i R1, R1, R2 ; tac:22 L2:31
  STS S0, R1 ; tac:23 L2:31
  JMP L1 ; tac:24 L2:1
L4:
  RETV ; tac:26 L1:1
.end
