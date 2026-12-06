.pcasm 1
.canvas 400 120
.globals 0
.entry __init
.render none
.const c0 string "</script><script>bad</script>"
.const c1 string "quoted \"text\" stays text"
.const c2 string "</script>"
.const c3 int 10
.const c4 string "#ffffff"

.func __init params=0 slots=1 ret=void
  .slot 0 string
  LDI R1, c0 ; tac:1 L2:7
  HOSTV print, [R1] ; tac:2 L2:1
  LDI R1, c1 ; tac:3 L3:7
  HOSTV print, [R1] ; tac:4 L3:1
  LDI R1, c2 ; tac:5 L4:11
  LDI R2, c3 ; tac:6 L4:24
  LDI R3, c3 ; tac:7 L4:28
  LDI R6, c4 ; tac:8 L4:32
  STS S0, R6
  HOSTV draw_text, [R1,R2,R3,S0] ; tac:9 L4:1
  RETV ; tac:10 L1:1
.end
