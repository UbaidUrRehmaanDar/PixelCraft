.pcasm 1
.canvas 400 400
.globals 0
.entry __init
.render none
.const c0 int 0
.const c1 int 10
.const c2 int 2
.const c3 int 40
.const c4 string "#3b82f6"
.const c5 string "#0f172a"
.const c6 int 1

.func __init params=0 slots=6 ret=void
  .slot 0 int
  .slot 1 int
  .slot 2 int
  .slot 3 string
  .slot 4 int
  .slot 5 string
  LDI R1, c0 ; tac:1 L2:22
  STS S0, R1 ; tac:2 L2:6
L1:
  LDS R1, S0 ; tac:4 L2:25
  LDI R2, c1 ; tac:5 L2:31
  LT.b R1, R1, R2 ; tac:6 L2:25
  JNZ R1, L2 ; tac:7 L2:25
  JZ R1, L4 ; tac:8 L2:25
L2:
  LDI R1, c0 ; tac:10 L3:24
  STS S1, R1 ; tac:11 L3:8
L5:
  LDS R1, S1 ; tac:13 L3:27
  LDI R2, c1 ; tac:14 L3:33
  LT.b R1, R1, R2 ; tac:15 L3:27
  JNZ R1, L6 ; tac:16 L3:27
  JZ R1, L8 ; tac:17 L3:27
L6:
  LDS R2, S0 ; tac:19 L4:10
  LDS R1, S1 ; tac:20 L4:16
  ADD.i R1, R2, R1 ; tac:21 L4:10
  LDI R2, c2 ; tac:22 L4:23
  MOD.i R1, R1, R2 ; tac:23 L4:9
  LDI R2, c0 ; tac:24 L4:28
  EQ.b R1, R1, R2 ; tac:25 L4:9
  JNZ R1, L9 ; tac:26 L4:9
  JZ R1, L10 ; tac:27 L4:9
L9:
  LDS R1, S1 ; tac:29 L5:17
  LDI R2, c3 ; tac:30 L5:23
  MUL.i R1, R1, R2 ; tac:31 L5:17
  LDS R2, S0 ; tac:32 L5:27
  LDI R3, c3 ; tac:33 L5:33
  MUL.i R2, R2, R3 ; tac:34 L5:27
  LDI R3, c3 ; tac:35 L5:37
  LDI R6, c3 ; tac:36 L5:41
  STS S2, R6
  LDI R6, c4 ; tac:37 L5:45
  STS S3, R6
  HOSTV draw_rect, [R1,R2,R3,S2,S3] ; tac:38 L5:7
  JMP L11 ; tac:39 L4:5
L10:
  LDS R1, S1 ; tac:41 L7:17
  LDI R2, c3 ; tac:42 L7:23
  MUL.i R1, R1, R2 ; tac:43 L7:17
  LDS R2, S0 ; tac:44 L7:27
  LDI R3, c3 ; tac:45 L7:33
  MUL.i R2, R2, R3 ; tac:46 L7:27
  LDI R3, c3 ; tac:47 L7:37
  LDI R6, c3 ; tac:48 L7:41
  STS S4, R6
  LDI R6, c5 ; tac:49 L7:45
  STS S5, R6
  HOSTV draw_rect, [R1,R2,R3,S4,S5] ; tac:50 L7:7
L11:
L7:
  LDS R1, S1 ; tac:55 L3:37
  LDI R2, c6 ; tac:56 L3:44
  ADD.i R1, R1, R2 ; tac:57 L3:37
  STS S1, R1 ; tac:58 L3:37
  JMP L5 ; tac:59 L3:3
L8:
L3:
  LDS R1, S0 ; tac:63 L2:35
  LDI R2, c6 ; tac:64 L2:42
  ADD.i R1, R1, R2 ; tac:65 L2:35
  STS S0, R1 ; tac:66 L2:35
  JMP L1 ; tac:67 L2:1
L4:
  RETV ; tac:69 L1:1
.end
