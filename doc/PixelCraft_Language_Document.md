# **PixelCraft** 

A Domain-Specific Language for 2D Graphics and Animation Compiler Construction – Programming-Based Learning (PBL) Project 

## **1. Language Introduction** 

PixelCraft is a small, statically typed, imperative programming language designed for drawing 2D graphics and creating simple animations. It has a C-like syntax: programs are made of variable declarations, functions, statements and an optional animation block. A PixelCraft compiler translates each program into JavaScript that draws on an HTML5 Canvas and saves the result as one self-contained HTML file that opens in any browser. 

**Compiler pipeline:** Source code → Lexer → Recursive Descent Parser → AST → Semantic Analysis (symbol table, type checking) → Constant Folding → JavaScript Generator → HTML5 Canvas. 

**Example program** (a blue square moving across the canvas): 

<mark>canvas(800, 600); let x : int = 50; let speed : int = 3; on_render { clear(); draw_rect(x, 100, 50, 50, "#3b82f6"); x += speed; if (x > 700) { x = 0; } }</mark> 

## **2. Objective and Motivation** 

### **Objectives** 

- Create a new programming language with its own reserved words, operators and syntax. 

- Support the basic features of a language: arithmetic, selection structures (if, else if/else, switch), loops, functions and error handling. 

- Build a complete compiler: lexical analysis, parsing, symbol table, type checking, optimization and code generation. 

- Generate working JavaScript and run it on an HTML5 Canvas to show a visible result. 

### **Motivation** 

A compiler for a general language such as C produces output that is hard to demonstrate. A graphics language makes every compiler stage visible: a correct program draws a shape or an animation, and an incorrect program produces a clear error with a line number. Keeping the language small lets the project focus on the core ideas of compiler construction instead of on large language features. 

## **3. Reserved Words (37)** 

Reserved words cannot be used as variable or function names. PixelCraft is case-sensitive. 

|**Category**|**Reserved words**|**Purpose**|
|---|---|---|
|Declarations (4)|let  const  fn  return|Declare variables, constants and|



PixelCraft – Page 1 

|**Category**|**Reserved words**|**Purpose**|
|---|---|---|
|||functions; return a value|
|Data types (6)|int  float  string  bool  color  void|Type names (void is for functions that<br>return nothing)|
|Selection (5)|if  else  switch  case  default|Choose between alternatives|
|Loops and jumps (4)|while  for  break  continue|Repeat code; leave or skip a loop<br>iteration|
|Error handling (3)|try  catch  throw|Raise and handle errors while the<br>program runs|
|Boolean values (2)|true  false|Boolean literals|
|Graphics (6)|draw_rect  draw_circle  draw_line<br>draw_pixel  draw_text  clear|Draw shapes and text; clear the<br>canvas|
|Colors (2)|rgb  rgba|Build a color from numbers|
|Program and utility<br>(3)|canvas  on_render  print|Set canvas size; animation block; print<br>output|
|Built-in variables (2)|frame  time|Tick counter and elapsed seconds<br>(read-only)|



**Total: 4 + 6 + 5 + 4 + 3 + 2 + 6 + 2 + 3 + 2 = 37 reserved words.** 

## **4. Delimiters and Operators** 

### **Delimiters** 

|**Symbol**|**Name**|**Use**|
|---|---|---|
|( )|Parentheses|Conditions, parameters, arguments, grouping expressions|
|{ }|Braces|Blocks of statements|
|,|Comma|Separates parameters and arguments|
|;|Semicolon|Ends a statement|
|:|Colon|Type annotation (x : int) and case labels|
|" "|Double quotes|String and color literals|
|//|Line comment|Text ignored until the end of the line|



### **Operators** 

|**Category**|**Operators**|**Notes**|
|---|---|---|
|Arithmetic|+   -   *   /   %|/ always gives a float; % works on int only; + also<br>joins strings|
|Relational|==   !=   <   <=   >   >=|Result is bool|
|Logical|&&   ||   !|Operands must be bool; && and || stop early<br>(short-circuit)|
|Assignment|=   +=   -=|Statements, not expressions|
|Unary|-   !|Negation and logical not|



PixelCraft – Page 2 

**Precedence** (highest to lowest): unary ( - ! ), then * / %, then + -, then < <= > >=, then == !=, then &&, then ||. All binary operators are left-associative, so 10 - 5 - 2 equals 3. 

## **5. Functionalities** 

### **5.1 Variables, constants and data types** 

Every variable has an explicit type and an initial value. A const cannot be changed after it is declared. A color is written as a hex string such as "#3b82f6", or built with rgb() and rgba(). An int can be used where a float is expected, but not the other way round. 

<mark>let x : int = 100; const width : int = 800; let speed : f</mark> l <mark>oat = 2.5; let name : string = "PixelCraft"; let active : bool = true; let bg : color = "#000000";</mark> 

### **5.2 Arithmetic operations** 

<mark>let a : int = 10 + 5 * 2;     // 20 (multiplication f</mark> i <mark>rst) let b : f</mark> l <mark>oat = 7 / 2;        // 3.5 let r : int = 17 % 5;         // 2 x += 5;                       // x = x + 5</mark> 

### **5.3 Selection structures** 

**if / else if / else** conditions must be of type bool, and braces are always required. 

<mark>if (x > 100 && y < 200) { print("inside"); } else if (x == 0) { print("origin"); } else { print("outside"); }</mark> 

**switch** compares an int or string value with constant case values. Each case ends automatically (no fallthrough); default runs when no case matches. 

<mark>switch (level) { case 1: { draw_circle(100, 100, 20, "#ef4444"); } case 2: { draw_circle(100, 100, 40, "#22c55e"); } default: { draw_circle(100, 100, 60, "#3b82f6"); } }</mark> 

### **5.4 Loops** 

while repeats while a condition is true. for has an initializer, a condition and an update. break leaves the loop and continue skips to the next iteration. 

<mark>while (i < 5) { i += 1; } for (let k : int = 0; k < 10; k += 1) { draw_rect(k * 60, 100, 50, 50, "#3b82f6"); }</mark> 

PixelCraft – Page 3 

### **5.5 Functions** 

Functions have typed parameters and an optional return type; without one, the function returns nothing (void). Functions are declared at the top level, before they are used, and may call themselves (recursion). 

<mark>fn add(a : int, b : int) : int { return a + b; } fn draw_box(x : int, y : int, size : int, c : color) { draw_rect(x, y, size, size, c); } draw_box(10, 20, 50, "#3b82f6"); print(add(2, 3));</mark> 

### **5.6 Graphics and animation** 

Drawing commands: draw_rect(x, y, w, h, color), draw_circle(x, y, r, color), draw_line(x1, y1, x2, y2, color), draw_pixel(x, y, color), draw_text(text, x, y, color) and clear(). The on_render block runs 60 times per second, which creates animation; variables declared outside it keep their values between frames. 

<mark>canvas(800, 600); let x : int = 0; on_render { clear(); draw_circle(x, 300, 20, rgb(255, 120, 0)); x += 3; }</mark> 

### **5.7 Error handling** 

**Compile-time errors.** The compiler reports every error with its line and column, grouped by stage: lexical (for example an unexpected character or an unterminated string), syntax (for example a missing ")" or ";"), and semantic or type errors (for example an undeclared variable, a duplicate declaration, or assigning a string to an int). 

<mark>Type Error at line 5, col 20: Cannot assign string to int let x : int = "hello"; ^</mark> 

**Run-time errors.** throw raises an error with a string message. try runs a block, and catch receives the message in a string variable. An error thrown inside a function travels back to the caller’s catch. An error that is never caught stops the program and the message is shown on the page. 

<mark>try { if (x > 700) { throw "x is out of range"; } } catch (err) { print(err); }</mark> 

### **5.8 Inline usage** 

Blocks, calls and expressions can be written on a single line, and comments can follow code on the same line. Braces are still required for blocks. 

<mark>if (x > 700) { x = 0; }                      // one-line block</mark> 

PixelCraft – Page 4 

<mark>draw_rect(x + 10, 100, 50, 50, "#3b82f6");   // expression inside an argument print(add(2, 3));                            // call nested inside a call</mark> 

PixelCraft – Page 5 

