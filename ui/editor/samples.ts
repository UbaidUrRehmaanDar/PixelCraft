export const DEMO_SOURCE = `canvas(800, 600);
let x : int = 50;
let speed : int = 3;
on_render {
  clear();
  draw_rect(x, 100, 50, 50, "#3b82f6");
  x += speed;
  if (x > 700) { x = 0; }
}
`;

export const HELLO_SOURCE = `print(2 + 3);
`;

export const EXAMPLES: ReadonlyArray<{ id: string; label: string; source: string }> = [
  { id: 'animation', label: 'D5 — moving square', source: DEMO_SOURCE },
  { id: 'hello', label: 'Slice-1 — print(2 + 3)', source: HELLO_SOURCE },
  {
    id: 'shapes',
    label: 'D1 — static shapes',
    source: `canvas(800, 600);
draw_rect(100, 100, 100, 50, "#3b82f6");
draw_circle(300, 150, 50, "#ef4444");
draw_line(50, 300, 400, 350, "#22c55e");
draw_pixel(10, 10, "#ffffff");
draw_text("PixelCraft", 100, 180, "#ffffff");
`,
  },
  {
    id: 'switch',
    label: 'D7 — switch without fall-through',
    source: `let level : int = 2;
switch (level) {
  case 1: { print("one"); }
  case 2: { print("two"); draw_circle(100, 100, 40, "#22c55e"); }
  default: { print("other"); }
}
`,
  },
  {
    id: 'recursion',
    label: 'D8 — recursion and catch',
    source: `fn descend(n : int) : int {
  if (n == 0) { throw "bottom"; }
  return descend(n - 1);
}
try { print(descend(3)); } catch (err) { print(err); }
print("recovered");
`,
  },
];
