.pcasm 1
.canvas 800 600
.globals 2
.global 0 int
.global 1 int
.entry __init
.render __render
.const c0 int 50
.const c1 int 3
.const c2 int 100
.const c3 string "#3b82f6"
.const c4 int 700
.const c5 int 0

.func __init params=0 slots=0 ret=void
  LDI R1, c0 ; tac:1 L2:15
  STG G0, R1 ; tac:2 L2:1
  LDI R1, c1 ; tac:3 L3:19
  STG G1, R1 ; tac:4 L3:1
  RETV ; tac:5 L1:1
.end

.func __render params=0 slots=2 ret=void
  .slot 0 int
  .slot 1 string
  HOSTV clear, [] ; tac:6 L5:3
  LDG R1, G0 ; tac:7 L6:13
  LDI R2, c2 ; tac:8 L6:16
  LDI R3, c0 ; tac:9 L6:21
  LDI R6, c0 ; tac:10 L6:25
  STS S0, R6
  LDI R6, c3 ; tac:11 L6:29
  STS S1, R6
  HOSTV draw_rect, [R1,R2,R3,S0,S1] ; tac:12 L6:3
  MOV R1, R1 ; tac:13 L7:3
  LDG R2, G1 ; tac:14 L7:8
  ADD.i R1, R1, R2 ; tac:15 L7:3
  STG G0, R1 ; tac:16 L7:3
  LDG R1, G0 ; tac:17 L8:7
  LDI R2, c4 ; tac:18 L8:11
  GT.b R1, R1, R2 ; tac:19 L8:7
  JNZ R1, L1 ; tac:20 L8:7
  JZ R1, L2 ; tac:21 L8:7
L1:
  LDI R1, c5 ; tac:23 L8:22
  STG G0, R1 ; tac:24 L8:18
  JMP L3 ; tac:25 L8:3
L2:
L3:
  RETV ; tac:29 L1:1
.end
