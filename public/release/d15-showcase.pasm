.pcasm 1
.canvas 640 480
.globals 4
.global 0 int
.global 1 int
.global 2 int
.global 3 int
.entry __init
.render __render
.const c0 int 3
.const c1 int 20
.const c2 int 240
.const c3 int 1
.const c4 int 30
.const c5 string "#ef4444"
.const c6 int 0
.const c7 int 5
.const c8 int 60
.const c9 int 100
.const c10 int 40
.const c11 string "#3b82f6"
.const c12 int 2
.const c13 string "level one"
.const c14 string "#22c55e"
.const c15 string "level two"
.const c16 string "#eab308"
.const c17 string "level other"
.const c18 string "#ffffff"
.const c19 int 10
.const c20 int 640
.const c21 string "divide by zero"

.func __init params=0 slots=0 ret=void
  LDI R1, c0 ; tac:1 L2:19
  STG G0, R1 ; tac:2 L2:1
  LDI R1, c1 ; tac:3 L3:15
  STG G1, R1 ; tac:4 L3:1
  LDI R1, c2 ; tac:5 L4:15
  STG G2, R1 ; tac:6 L4:1
  LDI R1, c3 ; tac:7 L5:19
  STG G3, R1 ; tac:8 L5:1
  RETV ; tac:9 L1:1
.end

.func __render params=0 slots=7 ret=void
  .slot 0 int
  .slot 1 int
  .slot 2 string
  .slot 3 string
  .slot 4 string
  .slot 5 string
  .slot 6 string
  HOSTV clear, [] ; tac:10 L33:3
  LDG R1, G1 ; tac:11 L34:15
  LDG R2, G2 ; tac:12 L34:18
  LDI R3, c4 ; tac:13 L34:21
  LDI R6, c5 ; tac:14 L34:25
  STS S6, R6
  HOSTV draw_circle, [R1,R2,R3,S6] ; tac:15 L34:3
  LDI R1, c6 ; tac:16 L35:22
  STS S0, R1 ; tac:17 L35:8
L1:
  LDS R1, S0 ; tac:19 L35:25
  LDI R2, c7 ; tac:20 L35:29
  LT.b R1, R1, R2 ; tac:21 L35:25
  JNZ R1, L2 ; tac:22 L35:25
  JZ R1, L4 ; tac:23 L35:25
L2:
  LDI R1, c8 ; tac:25 L36:15
  LDS R2, S0 ; tac:26 L36:20
  LDI R3, c9 ; tac:27 L36:24
  MUL.i R2, R2, R3 ; tac:28 L36:20
  ADD.i R1, R1, R2 ; tac:29 L36:15
  LDI R2, c8 ; tac:30 L36:29
  LDI R3, c10 ; tac:31 L36:33
  LDI R6, c10 ; tac:32 L36:37
  STS S1, R6
  LDI R6, c11 ; tac:33 L36:41
  STS S2, R6
  HOSTV draw_rect, [R1,R2,R3,S1,S2] ; tac:34 L36:5
L3:
  LDS R1, S0 ; tac:37 L35:32
  LDI R2, c3 ; tac:38 L35:37
  ADD.i R1, R1, R2 ; tac:39 L35:32
  STS S0, R1 ; tac:40 L35:32
  JMP L1 ; tac:41 L35:3
L4:
  LDG R1, G3 ; tac:43 L38:11
  EQ.b R2, R1, c3 ; tac:44 L39:5
  JNZ R2, L7 ; tac:45 L39:5
  EQ.b R1, R1, c12 ; tac:46 L40:5
  JNZ R1, L8 ; tac:47 L40:5
  JMP L6 ; tac:48 L38:3
L7:
  LDI R1, c13 ; tac:50 L39:25
  LDI R2, c1 ; tac:51 L39:38
  LDI R3, c4 ; tac:52 L39:42
  LDI R6, c14 ; tac:53 L39:46
  STS S3, R6
  HOSTV draw_text, [R1,R2,R3,S3] ; tac:54 L39:15
  JMP L5 ; tac:55 L39:5
L8:
  LDI R1, c15 ; tac:57 L40:25
  LDI R2, c1 ; tac:58 L40:38
  LDI R3, c4 ; tac:59 L40:42
  LDI R6, c16 ; tac:60 L40:46
  STS S4, R6
  HOSTV draw_text, [R1,R2,R3,S4] ; tac:61 L40:15
  JMP L5 ; tac:62 L40:5
L6:
  LDI R1, c17 ; tac:64 L41:26
  LDI R2, c1 ; tac:65 L41:41
  LDI R3, c4 ; tac:66 L41:45
  LDI R6, c18 ; tac:67 L41:49
  STS S5, R6
  HOSTV draw_text, [R1,R2,R3,S5] ; tac:68 L41:16
L5:
  LDI R1, c19 ; tac:71 L43:20
  LDI R2, c6 ; tac:72 L43:24
  CALL R1, safe_ratio, [R1,R2] ; tac:73 L43:9
  HOSTV print, [R1] ; tac:74 L43:3
  LDG R1, G1 ; tac:75 L44:12
  LDG R2, G0 ; tac:76 L44:16
  ADD.i R1, R1, R2 ; tac:77 L44:12
  LDI R2, c20 ; tac:78 L44:23
  CALL R1, wrap, [R1,R2] ; tac:79 L44:7
  STG G1, R1 ; tac:80 L44:3
  READ_FRAME R1 ; tac:81 L45:7
  LDI R2, c1 ; tac:82 L45:16
  GE.b R1, R1, R2 ; tac:83 L45:7
  JNZ R1, L9 ; tac:84 L45:7
  JZ R1, L10 ; tac:85 L45:7
L9:
  LDI R1, c12 ; tac:87 L45:30
  STG G3, R1 ; tac:88 L45:22
  LDI R1, c12 ; tac:89 L45:51
  CALL R1, speed_for, [R1] ; tac:90 L45:41
  STG G0, R1 ; tac:91 L45:33
  JMP L11 ; tac:92 L45:3
L10:
L11:
  RETV ; tac:96 L1:1
.end

.func speed_for params=1 slots=1 ret=int
  .param 0 int
  LDS R1, S0 ; tac:97 L8:11
  EQ.b R2, R1, c3 ; tac:98 L9:5
  JNZ R2, L14 ; tac:99 L9:5
  EQ.b R1, R1, c12 ; tac:100 L10:5
  JNZ R1, L15 ; tac:101 L10:5
  JMP L13 ; tac:102 L8:3
L14:
  LDI R1, c0 ; tac:104 L9:22
  MOV R0, R1 ; tac:105 L9:15
  RET R0 ; tac:105 L9:15
L15:
  LDI R1, c7 ; tac:108 L10:22
  MOV R0, R1 ; tac:109 L10:15
  RET R0 ; tac:109 L10:15
L13:
  LDI R1, c12 ; tac:112 L11:23
  MOV R0, R1 ; tac:113 L11:16
  RET R0 ; tac:113 L11:16
.end

.func wrap params=2 slots=2 ret=int
  .param 0 int
  .param 1 int
  LDS R1, S0 ; tac:116 L16:7
  LDS R2, S1 ; tac:117 L16:16
  GE.b R1, R1, R2 ; tac:118 L16:7
  JNZ R1, L16 ; tac:119 L16:7
  JZ R1, L17 ; tac:120 L16:7
L16:
  LDS R1, S0 ; tac:122 L17:12
  LDS R2, S1 ; tac:123 L17:20
  SUB.i R1, R1, R2 ; tac:124 L17:12
  MOV R0, R1 ; tac:125 L17:5
  RET R0 ; tac:125 L17:5
L17:
L18:
  LDS R1, S0 ; tac:130 L19:10
  MOV R0, R1 ; tac:131 L19:3
  RET R0 ; tac:131 L19:3
.end

.func safe_ratio params=2 slots=3 ret=int
  .param 0 int
  .param 1 int
  .slot 2 string
  PUSH_H C19 ; tac:132 L23:3
  LDS R1, S1 ; tac:133 L24:9
  LDI R2, c6 ; tac:134 L24:14
  EQ.b R1, R1, R2 ; tac:135 L24:9
  JNZ R1, L21 ; tac:136 L24:9
  JZ R1, L22 ; tac:137 L24:9
L21:
  LDI R1, c21 ; tac:139 L24:25
  THROW R1 ; tac:140 L24:19
L22:
L23:
  LDS R1, S0 ; tac:145 L25:12
  LDS R2, S1 ; tac:146 L25:16
  MOD.i R1, R1, R2 ; tac:147 L25:12
  POP_H ; tac:148 L1:1
  MOV R0, R1 ; tac:149 L25:5
  RET R0 ; tac:149 L25:5
C19:
  GET_ERR R1 ; tac:153 L23:3
  STS S2, R1 ; tac:154 L26:17
  LDS R1, S2 ; tac:155 L27:11
  HOSTV print, [R1] ; tac:156 L27:5
  LDI R1, c6 ; tac:157 L28:12
  MOV R0, R1 ; tac:158 L28:5
  RET R0 ; tac:158 L28:5
.end
