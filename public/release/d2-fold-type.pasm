.pcasm 1
.canvas 400 200
.globals 3
.global 0 int
.global 1 float
.global 2 int
.entry __init
.render none
.const c0 int 20
.const c1 float 3.5
.const c2 int -1

.func __init params=0 slots=0 ret=void
  LDI R1, c0 ; tac:5 L2:15
  STG G0, R1 ; tac:6 L2:1
  LDI R1, c1 ; tac:9 L3:17
  STG G1, R1 ; tac:10 L3:1
  LDI R1, c2 ; tac:14 L4:15
  STG G2, R1 ; tac:15 L4:1
  LDG R1, G0 ; tac:16 L5:7
  HOSTV print, [R1] ; tac:17 L5:1
  LDG R1, G1 ; tac:18 L6:7
  HOSTV print, [R1] ; tac:19 L6:1
  LDG R1, G2 ; tac:20 L7:7
  HOSTV print, [R1] ; tac:21 L7:1
  RETV ; tac:22 L1:1
.end
