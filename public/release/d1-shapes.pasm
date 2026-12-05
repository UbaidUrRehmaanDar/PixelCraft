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

.func __init params=0 slots=6 ret=void
  .slot 0 int
  .slot 1 string
  .slot 2 int
  .slot 3 string
  .slot 4 string
  .slot 5 string
  LDI R1, c0 ; tac:1 L2:11
  LDI R2, c0 ; tac:2 L2:16
  LDI R3, c0 ; tac:3 L2:21
  LDI R6, c1 ; tac:4 L2:26
  STS S2, R6
  LDI R6, c2 ; tac:5 L2:30
  STS S3, R6
  HOSTV draw_rect, [R1,R2,R3,S2,S3] ; tac:6 L2:1
  LDI R1, c3 ; tac:7 L3:13
  LDI R2, c4 ; tac:8 L3:18
  LDI R3, c1 ; tac:9 L3:23
  LDI R6, c5 ; tac:10 L3:27
  STS S5, R6
  HOSTV draw_circle, [R1,R2,R3,S5] ; tac:11 L3:1
  LDI R1, c1 ; tac:12 L4:11
  LDI R2, c3 ; tac:13 L4:15
  LDI R3, c6 ; tac:14 L4:20
  LDI R6, c7 ; tac:15 L4:25
  STS S0, R6
  LDI R6, c8 ; tac:16 L4:30
  STS S1, R6
  HOSTV draw_line, [R1,R2,R3,S0,S1] ; tac:17 L4:1
  LDI R1, c9 ; tac:18 L5:12
  LDI R2, c9 ; tac:19 L5:16
  LDI R3, c10 ; tac:20 L5:20
  HOSTV draw_pixel, [R1,R2,R3] ; tac:21 L5:1
  LDI R1, c11 ; tac:22 L6:11
  LDI R2, c0 ; tac:23 L6:25
  LDI R3, c12 ; tac:24 L6:30
  LDI R6, c10 ; tac:25 L6:35
  STS S4, R6
  HOSTV draw_text, [R1,R2,R3,S4] ; tac:26 L6:1
  RETV ; tac:27 L1:1
.end
