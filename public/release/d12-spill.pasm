.pcasm 1
.canvas 400 200
.globals 1
.global 0 int
.entry __init
.render none
.const c0 int 1
.const c1 int 2
.const c2 int 3
.const c3 int 4
.const c4 int 5

.func __init params=0 slots=10 ret=void
  .slot 0 int
  .slot 1 int
  .slot 2 int
  .slot 3 int
  .slot 4 int
  .slot 5 int
  .slot 6 int
  .slot 7 int
  .slot 8 int
  .slot 9 int
  LDI R1, c0 ; tac:1 L5:18
  STG G0, R1 ; tac:2 L5:1
  LDG R1, G0 ; tac:3 L6:12
  MOV R2, R1 ; tac:4 L6:18
  LDI R3, c0 ; tac:5 L6:25
  ADD.i R2, R2, R3 ; tac:6 L6:18
  MOV R3, R1 ; tac:7 L6:28
  LDI R6, c1 ; tac:8 L6:35
  STS S9, R6
  LDS R5, S9
  ADD.i R3, R3, R5 ; tac:9 L6:28
  MOV R6, R1 ; tac:10 L6:38
  STS S8, R6
  LDI R6, c2 ; tac:11 L6:45
  STS S7, R6
  LDS R4, S8
  LDS R5, S7
  ADD.i R6, R4, R5 ; tac:12 L6:38
  STS S0, R6
  MOV R6, R1 ; tac:13 L6:48
  STS S4, R6
  LDI R6, c3 ; tac:14 L6:55
  STS S5, R6
  LDS R4, S4
  LDS R5, S5
  ADD.i R6, R4, R5 ; tac:15 L6:48
  STS S1, R6
  MOV R6, R1 ; tac:16 L6:58
  STS S2, R6
  LDI R6, c4 ; tac:17 L6:65
  STS S3, R6
  LDS R4, S2
  LDS R5, S3
  ADD.i R6, R4, R5 ; tac:18 L6:58
  STS S6, R6
  CALL R1, sum6, [R1,R2,R3,S0,S1,S6] ; tac:19 L6:7
  HOSTV print, [R1] ; tac:20 L6:1
  RETV ; tac:21 L1:1
.end

.func sum6 params=6 slots=6 ret=int
  .param 0 int
  .param 1 int
  .param 2 int
  .param 3 int
  .param 4 int
  .param 5 int
  LDS R1, S0 ; tac:22 L3:10
  LDS R2, S1 ; tac:23 L3:14
  ADD.i R1, R1, R2 ; tac:24 L3:10
  LDS R2, S2 ; tac:25 L3:18
  ADD.i R1, R1, R2 ; tac:26 L3:10
  LDS R2, S3 ; tac:27 L3:22
  ADD.i R1, R1, R2 ; tac:28 L3:10
  LDS R2, S4 ; tac:29 L3:26
  ADD.i R1, R1, R2 ; tac:30 L3:10
  LDS R2, S5 ; tac:31 L3:30
  ADD.i R1, R1, R2 ; tac:32 L3:10
  MOV R0, R1 ; tac:33 L3:3
  RET R0 ; tac:33 L3:3
.end
