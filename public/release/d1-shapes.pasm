.pcasm 1
.canvas 800 600
.globals 0
.entry __init
.render none
.const c0 int 100
.const c1 int 50
.const c2 string "#3b82f6"
.const c3 int 300
.const c4 int 150
.const c5 string "#ef4444"
.const c6 int 400
.const c7 int 350
.const c8 string "#22c55e"
.const c9 int 10
.const c10 string "#ffffff"
.const c11 string "PixelCraft"
.const c12 int 180

.func __init params=0 slots=2 ret=void
  .slot 0 string
  .slot 1 string
  LDI R0, c0 ; tac:1 L2:11
  LDI R1, c0 ; tac:2 L2:16
  LDI R2, c0 ; tac:3 L2:21
  LDI R3, c1 ; tac:4 L2:26
  LDI R6, c2 ; tac:5 L2:30
  STS S1, R6
  HOSTV draw_rect, [R0,R1,R2,R3,S1] ; tac:6 L2:1
  LDI R0, c3 ; tac:7 L3:13
  LDI R1, c4 ; tac:8 L3:18
  LDI R2, c1 ; tac:9 L3:23
  LDI R3, c5 ; tac:10 L3:27
  HOSTV draw_circle, [R0,R1,R2,R3] ; tac:11 L3:1
  LDI R0, c1 ; tac:12 L4:11
  LDI R1, c3 ; tac:13 L4:15
  LDI R2, c6 ; tac:14 L4:20
  LDI R3, c7 ; tac:15 L4:25
  LDI R6, c8 ; tac:16 L4:30
  STS S0, R6
  HOSTV draw_line, [R0,R1,R2,R3,S0] ; tac:17 L4:1
  LDI R0, c9 ; tac:18 L5:12
  LDI R1, c9 ; tac:19 L5:16
  LDI R2, c10 ; tac:20 L5:20
  HOSTV draw_pixel, [R0,R1,R2] ; tac:21 L5:1
  LDI R0, c11 ; tac:22 L6:11
  LDI R1, c0 ; tac:23 L6:25
  LDI R2, c12 ; tac:24 L6:30
  LDI R3, c10 ; tac:25 L6:35
  HOSTV draw_text, [R0,R1,R2,R3] ; tac:26 L6:1
  RETV ; tac:27 L1:1
.end
