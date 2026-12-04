PIXELCRAFT LANGUAGE AND COMPILER SPECIFICATION
==============================================

Version 1.0 (LOCKED for implementation)
Date: 2026-10-05
Project type: Compiler Construction / Programming-Based Learning (PBL)

Status rule: this document is the single source of truth. Do not change the
language while coding. If a change is truly needed, record it in Section 28
(Change Log) first, then update the relevant section.


TABLE OF CONTENTS
-----------------

     1. Project Identity
     2. Goals, Scope and Non-Goals
     3. Locked Decisions Summary
     4. University Requirements Traceability
     5. Lexical Specification (tokens, keywords, regex, DFA, lexical errors)
     6. Types and Type Rules
     7. Operators, Precedence and Operator Typing
     8. Program Structure and Execution Model
     9. Declarations and Statements (semantics)
    10. Built-in Commands, Functions and Variables
    11. Formal Grammar (EBNF, LL(1) BNF, FIRST, FOLLOW, parse tree)
    12. Abstract Syntax Tree
    13. Parser Design and Error Recovery
    14. Symbol Table and Scopes
    15. Semantic Analysis and Error Catalog
    16. Optimization: Constant Folding
    17. Code Generation (PixelCraft -> JavaScript)
    18. Runtime (HTML5 Canvas)
    19. Compiler Driver (CLI)
    20. Error Reporting Format
    21. Project Structure
    22. Testing Plan and Test Catalogue
    23. Demonstration Programs
    24. Final Presentation Walkthrough
    25. Report / Documentation Outline
    26. Development Plan and Definition of Done
    27. Known Limitations and Future Work
    28. Change Log and Decision Rationale
    29. Answers to the Finalization Checklist (items 31-76)


======================================================================
1. PROJECT IDENTITY
======================================================================

    Name                      PixelCraft
    Type                      Small domain-specific language (DSL) + compiler
    Domain                    2D graphics and simple animation
    Source language           PixelCraft (files use the extension .pxl)
    Target language           JavaScript
    Runtime                   HTML5 Canvas in a web browser
    Compiler type             Source-to-source compiler (transpiler)
    Implementation language   Python 3.10+ (standard library only)
    Lexer                     Hand-written, character by character
    Parser                    Hand-written Recursive Descent (LL(1))
    Intermediate representation  Abstract Syntax Tree (AST)
    Semantic model            Static typing + scoped symbol tables
    Optimization              Constant folding (only)
    Output                    One self-contained .html file

One-sentence description:

    PixelCraft is a small custom programming language for creating 2D
    graphics and animations, with a compiler that translates PixelCraft
    programs into executable JavaScript Canvas code.

Short university description:

    PixelCraft is a domain-specific programming language designed for
    simple 2D graphics and animation. The project demonstrates the complete
    compiler construction pipeline: lexical analysis with DFA-based token
    recognition, syntax analysis using a hand-written Recursive Descent
    Parser, AST construction, semantic analysis, symbol-table management,
    static type checking, constant-folding optimization, and JavaScript code
    generation. PixelCraft programs are translated into executable
    JavaScript that uses the HTML5 Canvas API to render graphics and
    animations.

Pipeline:

    PixelCraft source (.pxl)
            |
            v
         Lexer  ------------------> tokens
            |
            v
    Recursive Descent Parser  ----> AST
            |
            v
    Semantic Analyzer
        |-- Symbol Table (scope stack of dictionaries)
        '-- Type Checker
            |
            v
    Constant Folder  -------------> optimized AST
            |
            v
    JavaScript Code Generator ----> JavaScript
            |
            v
    HTML5 Canvas (self-contained .html file)


======================================================================
2. GOALS, SCOPE AND NON-GOALS
======================================================================

2.1 Goals

    1. Design a small, coherent custom programming language.
    2. Define its lexical structure (tokens, regular expressions, DFAs).
    3. Define its formal grammar (CFG / EBNF), LL(1)-friendly.
    4. Implement a hand-written lexer.
    5. Implement a hand-written Recursive Descent Parser.
    6. Build an AST.
    7. Implement a symbol table with scope resolution.
    8. Implement static type checking and semantic error detection.
    9. Implement one optimization: constant folding.
    10. Generate JavaScript from the AST.
    11. Execute the generated JavaScript using HTML5 Canvas.
    12. Demonstrate the complete pipeline with an animation.
    13. Produce compiler-theory artifacts: DFA, CFG, FIRST/FOLLOW, parse
        tree, AST.
    14. Produce documentation explaining the full architecture.

Priority order: correctness, clarity, educational value, demonstrability.
Not: advanced features.

2.2 In scope (the whole language)

    Variables, constants, types, expressions, if/else, while, for,
    functions, graphics commands, animation (on_render), print.

2.3 Non-goals (do NOT build)

    Classes, objects, inheritance, generics, pointers, closures, arrays,
    imports/modules, type inference, user-defined types, nested functions,
    mutual recursion, forward references, garbage collection, machine code,
    LLVM, 3D graphics, complex optimizations, dead-code elimination,
    constant propagation, JSON output, in-browser playground (optional
    later, only after everything in Section 26 is done).


======================================================================
3. LOCKED DECISIONS SUMMARY
======================================================================

    Decision                  Locked value
    ------------------------  ------------------------------------------
    Implementation language   Python 3.10+, standard library only
    Lexer                     Hand-written
    Parser                    Hand-written Recursive Descent, LL(1)
    Grammar                   CFG + EBNF (plus BNF form for FIRST/FOLLOW)
    IR                        AST
    Symbol table              Dictionary per scope + scope stack
    Typing                    Static, explicit annotations, no inference
    Types                     int, float, string, bool, color, void
    Keywords                  31 reserved keywords
    Color representation      Hex string literal accepted as color, plus
                              rgb() and rgba()
    Division                  "/" always returns float; "%" is int only
    Functions                 Top-level only, declare before use,
                              direct recursion allowed
    Optimization              Constant folding only
    Target                    JavaScript
    Runtime                   HTML5 Canvas
    Animation                 on_render block, fixed 60 ticks per second,
                              driven by requestAnimationFrame
    Built-in variables        frame (int), time (float, seconds)
    Output                    One self-contained .html file
    Error handling            Collect errors per phase; panic-mode recovery
                              in the parser
    CLI flags                 --tokens, --ast, --symbols, --no-opt, -o
    Testing                   Unit tests per phase + end-to-end tests
    Playground / JSON viewer  NOT in the initial build


======================================================================
4. UNIVERSITY REQUIREMENTS TRACEABILITY
======================================================================

    #   Requirement                                   Where satisfied
    --  --------------------------------------------  ------------------
     1  At least 30 reserved keywords                 5.2 (31 keywords)
     2  Arithmetic operators + - * / %                5.5, 7
     3  Relational operators == != < <= > >=          5.5, 7
     4  Logical operators && || !                     5.5, 7
     5  Assignment operators = += -=                  5.5, 9.2
     6  if and else                                   9.5, 11
     7  while and for                                 9.6, 9.7, 11
     8  Lexer scans characters and emits tokens       5, 13 (Lexer)
     9  Lexer skips whitespace, tracks line numbers   5.1, 5.9
    10  Hand-written Recursive Descent Parser         11, 13
    11  Syntax defined formally with CFG/EBNF         11
    12  Parser builds an AST                          12
    13  Symbol table using maps/dictionaries          14
    14  Scope resolution                              14
    15  Static type checking                          6, 7, 15
    16  Semantic error detection                      15.4
    17  At least one optimization                     16
    18  Constant folding                              16
    19  Code generation for a target language         17
    20  Generated code actually executes              18, 19
    21  Working Lexer                                 26 (Phase 2)
    22  Working Parser                                26 (Phase 3)
    23  Working Symbol Table                          26 (Phase 4)
    24  Working Type Checker                          26 (Phase 4)
    25  Working Transpiler / Code Generator           26 (Phase 6)
    26  Working Canvas execution                      26 (Phase 7)
    27  Documentation: objectives and motivation      25 (Chapter 1)
    28  Documentation: complete EBNF                  11, 25
    29  Documentation: keywords/operators table       5.2, 5.5, 7
    30  Documentation: architecture/pipeline diagram  1, 25


======================================================================
5. LEXICAL SPECIFICATION
======================================================================

5.1 Source text and whitespace

    - Source files are UTF-8 text. Only ASCII is meaningful outside string
      literals and comments.
    - Whitespace characters: space, tab (\t), carriage return (\r),
      newline (\n). They separate tokens and are otherwise skipped.
    - Lines are numbered from 1. Columns are numbered from 1.
      Newline increments the line and resets the column.
    - Comments: "//" starts a comment that runs to the end of the line.
      There are no block comments.
    - The language is case-sensitive: "Let" is an identifier, "let" is a
      keyword.

5.2 Reserved keywords (31)

    Keywords can never be used as identifiers.

    Declarations (4)
        let  const  fn  return

    Types (6)
        int  float  string  bool  color  void

    Control flow (6)
        if  else  while  for  break  continue

    Boolean literals (2)
        true  false

    Graphics commands (6)
        draw_rect  draw_circle  draw_line  draw_pixel  draw_text  clear

    Color constructors (2)
        rgb  rgba

    Program / animation / utility (3)
        canvas  on_render  print

    Built-in variables (2)
        frame  time

    Total: 4 + 6 + 6 + 2 + 6 + 2 + 3 + 2 = 31

    Stretch goal only (not part of the locked language): mouse_x, mouse_y.

5.3 Identifiers

    LETTER     = [A-Za-z_]
    DIGIT      = [0-9]
    IDENTIFIER = LETTER ( LETTER | DIGIT )*

    The lexer reads the longest identifier-shaped lexeme, then looks it up
    in the keyword table. If found, the token is the keyword token,
    otherwise IDENT. So "letx" is IDENT and "let" is KW_LET.

5.4 Literals

    Integer literal    INT_LIT    = DIGIT+
                       Value must be <= 2147483647, otherwise a lexical
                       error ("Integer literal too large").
    Float literal      FLOAT_LIT  = DIGIT+ "." DIGIT+
                       No leading dot, no trailing dot, no exponent.
    String literal     STRING_LIT = '"' ( any char except '"', '\', newline
                                          | escape )* '"'
                       escape     = '\n' | '\t' | '\"' | '\\'
                       Strings cannot span lines.
    Boolean literals   the keywords true and false.

    There are no negative literals. "-5" is unary minus applied to 5.

    Color literals: there is no separate color token. A color is written as
    a STRING_LIT containing a hex color (see Section 6.3).

5.5 Operators and punctuation

    Arithmetic     +  -  *  /  %
    Relational     ==  !=  <  <=  >  >=
    Logical        &&  ||  !
    Assignment     =  +=  -=
    Unary minus    -   (same character as binary minus; the parser decides)
    Punctuation    (  )  {  }  ,  ;  :

    The lexer always takes the longest match: "==" before "=", "<=" before
    "<", "+=" before "+", and so on. A single "&" or "|" is a lexical error.

5.6 Token types

    Keyword tokens are named KW_ + uppercase keyword:
        KW_LET KW_CONST KW_FN KW_RETURN
        KW_INT KW_FLOAT KW_STRING KW_BOOL KW_COLOR KW_VOID
        KW_IF KW_ELSE KW_WHILE KW_FOR KW_BREAK KW_CONTINUE
        KW_TRUE KW_FALSE
        KW_DRAW_RECT KW_DRAW_CIRCLE KW_DRAW_LINE KW_DRAW_PIXEL
        KW_DRAW_TEXT KW_CLEAR
        KW_RGB KW_RGBA
        KW_CANVAS KW_ON_RENDER KW_PRINT
        KW_FRAME KW_TIME

    Other tokens:
        IDENT  INT_LIT  FLOAT_LIT  STRING_LIT
        PLUS MINUS STAR SLASH PERCENT
        EQ (==)  NEQ (!=)  LT  LE  GT  GE
        AND (&&)  OR (||)  NOT (!)
        ASSIGN (=)  PLUS_ASSIGN (+=)  MINUS_ASSIGN (-=)
        LPAREN RPAREN LBRACE RBRACE COMMA SEMI COLON
        EOF

    Each token stores: type, lexeme (source text), value (parsed number or
    decoded string, else None), line, column.

    Example: "let x : int = 10;" becomes

        KW_LET  IDENT("x")  COLON  KW_INT  ASSIGN  INT_LIT(10)  SEMI  EOF

5.7 Regular expressions (documentation form)

    WHITESPACE   = [ \t\r\n]+
    COMMENT      = "//" [^\n]*
    IDENTIFIER   = [A-Za-z_][A-Za-z0-9_]*
    INT_LIT      = [0-9]+
    FLOAT_LIT    = [0-9]+ "." [0-9]+
    STRING_LIT   = "\"" ( [^"\\\n] | \\[nt"\\] )* "\""
    OPERATORS    = "==" | "!=" | "<=" | ">=" | "&&" | "||" | "+=" | "-="
                 | "+" | "-" | "*" | "/" | "%" | "<" | ">" | "!" | "="
    PUNCTUATION  = "(" | ")" | "{" | "}" | "," | ";" | ":"

5.8 DFAs (for the report; implement the lexer to follow these)

    (a) Identifier / keyword

        Start --[letter or _]--> ID (accepting)
        ID    --[letter, digit or _]--> ID
        ID    --[anything else]--> stop; accept token; check keyword table

    (b) Integer and float

        States: S (start), INT (accepting), DOT (non-accepting),
                FLOAT (accepting), ERR

        S     --digit-->  INT
        INT   --digit-->  INT
        INT   --'.'--->   DOT
        DOT   --digit-->  FLOAT
        DOT   --other-->  ERR  ("Digit expected after '.'")
        FLOAT --digit-->  FLOAT
        INT/FLOAT --letter or '_'--> ERR ("Invalid number")
        INT/FLOAT --other--> stop; accept token

    (c) String literal

        S   --'"'-->            IN
        IN  --normal char-->    IN
        IN  --'\'-->            ESC
        ESC --n, t, '"', '\'--> IN
        ESC --other-->          ERR ("Invalid escape sequence")
        IN  --'"'-->            DONE (accepting)
        IN  --newline or EOF--> ERR ("Unterminated string literal")

    (d) Operators with one or two characters

        Start --'='--> EQ1 (accepting "=")  --'='--> accept "=="
        Start --'!'--> NT1 (accepting "!")  --'='--> accept "!="
        Start --'<'--> LT1 (accepting "<")  --'='--> accept "<="
        Start --'>'--> GT1 (accepting ">")  --'='--> accept ">="
        Start --'+'--> PL1 (accepting "+")  --'='--> accept "+="
        Start --'-'--> MI1 (accepting "-")  --'='--> accept "-="
        Start --'&'--> AM1 (NOT accepting)  --'&'--> accept "&&"
                                            --other--> ERR
        Start --'|'--> PI1 (NOT accepting)  --'|'--> accept "||"
                                            --other--> ERR
        Start --'/'--> SL1 (accepting "/")  --'/'--> COMMENT (skip to EOL)
        Single-character tokens: * % ( ) { } , ; :

5.9 Lexical errors

    Format: Lexical Error at line L, col C: message

    Detected:
        - Unexpected character 'X'
        - Unterminated string literal
        - Invalid escape sequence '\X'
        - Single '&' (did you mean '&&'?)
        - Single '|' (did you mean '||'?)
        - Digit expected after '.'
        - Invalid number (digit sequence followed by letter)
        - Integer literal too large

    The lexer does not stop at the first error. It records the error,
    skips the offending character(s), and continues, so all lexical errors
    are reported. If there is at least one lexical error, the compiler stops
    after lexing.


======================================================================
6. TYPES AND TYPE RULES
======================================================================

6.1 The six types

    int      whole numbers
    float    decimal numbers
    string   text
    bool     true / false
    color    a color value
    void     "no value" - allowed ONLY as a function return type

    Variables and parameters can have type int, float, string, bool or
    color (never void).

6.2 Typing rules

    - Every variable and parameter has an explicit type annotation.
      There is no type inference.
    - Every variable must have an initializer.
    - int widens to float implicitly (int can be used where float is
      expected). float never converts to int. There is no cast.
    - Conditions of if, while and for must have type bool. There is no
      truthiness: "if (1)" is a type error.
    - There are no other implicit conversions.
    - string + string is concatenation.
    - Colors support no operators (no ==, no +, nothing).

    assignable(target, source) is true when:
        target == source, or
        target == float and source == int, or
        target == color and source is a string LITERAL that is a valid
        hex color (see 6.3).

    assignable() is used for: initializers, assignments, call arguments
    and return values.

6.3 Colors

    A color value can be created in two ways:

    (a) From a hex string literal. A STRING_LIT in a place that expects a
        color is accepted if and only if it matches:

            "#" followed by exactly 3, 6 or 8 hex digits (0-9, a-f, A-F)

        i.e. #rgb, #rrggbb or #rrggbbaa. Examples: "#f00", "#3b82f6",
        "#00000080".

        This is a compile-time check on the literal. The type checker
        rewrites the literal node to type color and normalizes it to
        lowercase 6 or 8 digits ("#F00" becomes "#ff0000").

        A string VARIABLE can never be used as a color, even if it holds
        a hex text. Only literals are converted.

        An invalid color literal in a color position is an error:
            Type Error at line 3: Invalid color literal "red"
            (expected #rgb, #rrggbb or #rrggbbaa)

    (b) From rgb(r, g, b) and rgba(r, g, b, a). See Section 10.

    A color cannot be converted to string, but it can be passed to print.

6.4 Arithmetic result types

    See the operator typing table in Section 7.3. Key points:

        int + int      -> int
        int * float    -> float
        int / int      -> float      (division ALWAYS gives float)
        int % int      -> int        (% is defined for int only)

    Consequence: "let x : int = 7 / 2;" is a type error (float assigned
    to int). Write "let x : float = 7 / 2;" and the value is 3.5.

6.5 Numeric representation (important for folding and codegen)

    PixelCraft int and float both compile to JavaScript numbers (IEEE-754
    doubles). int overflow is not emulated. The compiler guarantees that
    constant-folded results equal what the generated JavaScript would
    compute (see Section 16).


======================================================================
7. OPERATORS, PRECEDENCE AND OPERATOR TYPING
======================================================================

7.1 Precedence and associativity (lowest to highest)

    Level  Operators            Associativity   Grammar rule
    -----  -------------------  --------------  ---------------
      1    ||                   left            LogicalOr
      2    &&                   left            LogicalAnd
      3    == !=                left            Equality
      4    < <= > >=            left            Relational
      5    + -                  left            Additive
      6    * / %                left            Multiplicative
      7    ! - (unary)          right (prefix)  Unary
      8    calls, literals, ()  -               Primary

    Assignment (= += -=) is a STATEMENT, not an expression. "x = y = 3;"
    is a syntax error.

    Left associativity example: 10 - 5 - 2 parses as (10 - 5) - 2 = 3.
    This comes from using repetition { } in the grammar rules and building
    the tree in a loop (not by right recursion).

7.2 Short-circuit

    && and || evaluate left to right and short-circuit (same as JavaScript).

7.3 Operator typing table

    Operator   Operand types                              Result
    ---------  -----------------------------------------  ---------------
    +          int, int                                   int
               int/float mix or float, float              float
               string, string                             string
    -  *       int, int                                   int
               int/float mix or float, float              float
    /          any numeric, any numeric                   float (always)
    %          int, int                                   int
    < <= > >=  numeric, numeric                           bool
    == !=      numeric, numeric                           bool
               string, string                             bool
               bool, bool                                 bool
    && ||      bool, bool                                 bool
    unary -    int                                        int
               float                                      float
    !          bool                                       bool

    "numeric" means int or float. Any other combination is:
        Type Error at line L: Operator 'op' cannot be applied to T1 and T2

7.4 Compound assignment typing

    x += e   is checked as   x = x + e
    x -= e   is checked as   x = x - e

    So: int += int ok; float += int ok; int += float error; string += string
    ok; string -= anything error; bool += anything error.


======================================================================
8. PROGRAM STRUCTURE AND EXECUTION MODEL
======================================================================

8.1 A program is a sequence of items

    An item is a function declaration, an on_render block, or a statement.
    Statements are allowed at the top level (so a program can be just
    "draw_rect(...);").

8.2 Execution order

    1. The canvas is created (size from canvas(w, h), default 800 x 600).
    2. Top-level statements (variable declarations, calls, loops, ...) run
       ONCE, in source order.
    3. If an on_render block exists, it then runs repeatedly: exactly 60
       times per second of wall-clock time (fixed time step, Section 18).
    4. If there is no on_render block, the program ends after step 2; the
       canvas keeps what was drawn.

    Nothing clears the canvas automatically. Call clear() at the start of
    on_render if you want a fresh frame.

8.3 Declaration order

    - Everything must be declared before it is used (variables, constants,
      functions). There are no forward references.
    - A function may call itself (direct recursion) because its name is
      declared before its body is analyzed.
    - Mutual recursion is not supported.
    - A function body can use global variables and constants declared
      textually above the function.
    - on_render can use anything declared above it.

8.4 Restrictions

    - Functions can only be declared at the top level (not inside blocks
      or other functions).
    - At most one on_render block, only at the top level.
    - canvas(...) at most once, only at the top level.
    - "return" only inside functions. "break" and "continue" only inside
      loops. "return" inside on_render is an error.


======================================================================
9. DECLARATIONS AND STATEMENTS (SEMANTICS)
======================================================================

9.1 Variables and constants

    let x : int = 100;
    const width : int = 800;
    let speed : float = 2.5;
    let name : string = "PixelCraft";
    let active : bool = true;
    let background : color = "#000000";

    - const cannot be assigned after declaration:
        Semantic Error at line L: Cannot assign to constant 'width'
    - Redeclaring a name in the same scope is an error. Shadowing a name
      from an enclosing scope in an inner scope is allowed.

9.2 Assignment

    x = 200;
    x += 5;
    x -= 2;

    The target must be a declared, non-constant variable or parameter
    (not a function, not frame/time).

9.3 Function calls as statements

    draw_box(10, 20, 50, color_value);

    A user function that returns a value may be called as a statement; the
    result is discarded. A void call cannot be used inside an expression.

9.4 Blocks

    { statements }   creates a new scope.

9.5 if / else

    if (cond) { ... }
    if (cond) { ... } else { ... }
    if (cond) { ... } else if (cond2) { ... } else { ... }

    Braces are mandatory (no dangling-else problem). cond must be bool.

9.6 while

    while (cond) { ... }

9.7 for

    for (init; cond; update) { ... }

    - init is either "let i : int = 0" or an assignment such as "i = 0".
    - cond is a bool expression.
    - update is an assignment such as "i += 1".
    - The for statement has its own scope containing the init variable.
      The body block is a nested scope inside it.
    - All three parts are required.

9.8 Functions

    fn square(size : int) {
        draw_rect(100, 100, size, size, "#3b82f6");
    }

    fn add(a : int, b : int) : int {
        return a + b;
    }

    - Return type is optional; no return type means void.
    - Parameters have explicit types (never void).
    - A non-void function must return a value on every path (checked with
      a simple rule, Section 15.3). A void function may use "return;" only.
    - Parameter names must be unique.
    - A function body's outermost block shares its scope with the
      parameters (declaring a local with a parameter's name at the top
      level of the body is a duplicate declaration).

9.9 break / continue / return

    break;       leaves the innermost loop
    continue;    jumps to the next iteration of the innermost loop
    return e;    returns from the function (return; for void)

9.10 on_render

    on_render { ... }

    A block that runs once per tick after the top-level code has finished.
    It is a block scope. Variables declared inside it are recreated on each
    tick; use global variables to keep state between ticks.

9.11 print

    print(expr);

    Prints int, float, string, bool or color. Takes exactly one argument.
    Output goes to the browser console and to an on-page console panel.


======================================================================
10. BUILT-IN COMMANDS, FUNCTIONS AND VARIABLES
======================================================================

"num" below means int or float.

10.1 Built-in signature table

    Name          Parameters                              Returns  Notes
    ------------  --------------------------------------  -------  -----------------
    canvas        (int width, int height)                 void     top-level only,
                                                                   at most once,
                                                                   args must be int
                                                                   literals 1..4096
    draw_rect     (num x, num y, num w, num h, color c)   void     filled rectangle
    draw_circle   (num x, num y, num r, color c)          void     filled circle
    draw_line     (num x1, num y1, num x2, num y2,        void     2 px wide line
                   color c)
    draw_pixel    (num x, num y, color c)                 void     1 x 1 pixel
    draw_text     (string s, num x, num y, color c)       void     16px monospace,
                                                                   top-left anchor
    clear         ()                                      void     clears the canvas
    rgb           (int r, int g, int b)                   color    0..255 each
    rgba          (int r, int g, int b, float a)          color    a in 0.0..1.0
                                                                   (int widens)
    print         (value)                                 void     int, float, string,
                                                                   bool or color

    Argument checking uses assignable(), so a hex string literal is valid
    where a color is expected, and an int is valid where a num/float is
    expected.

    If rgb/rgba arguments are literals, they are range-checked at compile
    time:
        Semantic Error at line L: rgb component 300 out of range (0-255)
    Non-literal arguments are clamped at run time by the runtime library.

10.2 Built-in variables (read-only)

    frame   int     number of on_render ticks completed so far
                    (0 during the first tick; 0 in top-level code)
    time    float   frame / 60.0, in seconds (0.0 in top-level code)

    Assigning to them is an error:
        Semantic Error at line L: Cannot assign to built-in 'frame'

    These are deterministic because on_render runs at a fixed 60 ticks per
    second.

10.3 Keywords are not redefinable

    Because all built-in names are reserved keywords, a program can never
    declare a variable or function named draw_rect, clear, frame, etc.
    (Syntax Error: expected identifier).


======================================================================
11. FORMAL GRAMMAR
======================================================================

11.1 EBNF

    Notation: "text" = terminal keyword/symbol, UPPERCASE = token class,
    { x } = zero or more, [ x ] = optional, ( a | b ) = choice.

    Program        = { Item } EOF ;

    Item           = FunctionDecl
                   | RenderBlock
                   | Statement ;

    FunctionDecl   = "fn" IDENT "(" [ ParamList ] ")" [ ":" ReturnType ] Block ;
    ParamList      = Param { "," Param } ;
    Param          = IDENT ":" ValueType ;
    ReturnType     = "void" | ValueType ;
    ValueType      = "int" | "float" | "string" | "bool" | "color" ;

    RenderBlock    = "on_render" Block ;

    Block          = "{" { Statement } "}" ;

    Statement      = VarDecl
                   | IdentStmt
                   | BuiltinStmt
                   | IfStmt
                   | WhileStmt
                   | ForStmt
                   | ReturnStmt
                   | BreakStmt
                   | ContinueStmt
                   | Block ;

    VarDecl        = ( "let" | "const" ) IDENT ":" ValueType "=" Expression ";" ;

    IdentStmt      = IDENT ( AssignOp Expression
                           | "(" [ ArgList ] ")" ) ";" ;

    BuiltinStmt    = BuiltinProc "(" [ ArgList ] ")" ";" ;
    BuiltinProc    = "canvas" | "draw_rect" | "draw_circle" | "draw_line"
                   | "draw_pixel" | "draw_text" | "clear" | "print" ;

    IfStmt         = "if" "(" Expression ")" Block
                     [ "else" ( IfStmt | Block ) ] ;

    WhileStmt      = "while" "(" Expression ")" Block ;

    ForStmt        = "for" "(" ForInit ";" Expression ";" ForUpdate ")" Block ;
    ForInit        = "let" IDENT ":" ValueType "=" Expression
                   | IDENT AssignOp Expression ;
    ForUpdate      = IDENT AssignOp Expression ;

    ReturnStmt     = "return" [ Expression ] ";" ;
    BreakStmt      = "break" ";" ;
    ContinueStmt   = "continue" ";" ;

    AssignOp       = "=" | "+=" | "-=" ;
    ArgList        = Expression { "," Expression } ;

    Expression     = LogicalOr ;
    LogicalOr      = LogicalAnd { "||" LogicalAnd } ;
    LogicalAnd     = Equality   { "&&" Equality } ;
    Equality       = Relational { ( "==" | "!=" ) Relational } ;
    Relational     = Additive   { ( "<" | "<=" | ">" | ">=" ) Additive } ;
    Additive       = Multiplicative { ( "+" | "-" ) Multiplicative } ;
    Multiplicative = Unary { ( "*" | "/" | "%" ) Unary } ;
    Unary          = ( "!" | "-" ) Unary
                   | Primary ;
    Primary        = INT_LIT | FLOAT_LIT | STRING_LIT
                   | "true" | "false"
                   | "frame" | "time"
                   | IDENT [ "(" [ ArgList ] ")" ]
                   | ColorFn
                   | "(" Expression ")" ;
    ColorFn        = ( "rgb" | "rgba" ) "(" [ ArgList ] ")" ;

    Notes:
    - IdentStmt is the LEFT-FACTORED rule for statements that start with an
      identifier: after IDENT, the next token ("=", "+=", "-=" versus "(")
      decides between assignment and call. This removes the FIRST/FIRST
      conflict between Assignment and FunctionCall.
    - The for-header parts (ForInit, ForUpdate) have no trailing ";".
    - "else if" is supported through ElseBody = IfStmt | Block.
    - Semantic rules (arity, types, top-level-only, at most one) are not in
      the grammar; they are checked in semantic analysis.
    - "fn" inside a block is not in the grammar. The parser reports:
        Syntax Error at line L: Functions can only be declared at the top
        level

11.2 BNF form (no EBNF repetition, used to compute FIRST/FOLLOW)

    Every { } and [ ] is replaced by helper nonterminals. e = epsilon
    (empty). "Expr" = Expression. $ = EOF.

     1  Program     -> ItemList EOF
     2  ItemList    -> Item ItemList | e
     3  Item        -> FunctionDecl | RenderBlock | Statement
     4  FunctionDecl-> fn IDENT ( ParamsOpt ) RetOpt Block
     5  ParamsOpt   -> ParamList | e
     6  ParamList   -> Param ParamTail
     7  ParamTail   -> , Param ParamTail | e
     8  Param       -> IDENT : ValueType
     9  RetOpt      -> : ReturnType | e
    10  ReturnType  -> void | ValueType
    11  ValueType   -> int | float | string | bool | color
    12  RenderBlock -> on_render Block
    13  Block       -> { StmtList }
    14  StmtList    -> Statement StmtList | e
    15  Statement   -> VarDecl | IdentStmt | BuiltinStmt | IfStmt | WhileStmt
                     | ForStmt | ReturnStmt | BreakStmt | ContinueStmt | Block
    16  VarDecl     -> VarKw IDENT : ValueType = Expr ;
    17  VarKw       -> let | const
    18  IdentStmt   -> IDENT IdentRest ;
    19  IdentRest   -> AssignOp Expr | ( ArgsOpt )
    20  BuiltinStmt -> BuiltinProc ( ArgsOpt ) ;
    21  BuiltinProc -> canvas | draw_rect | draw_circle | draw_line
                     | draw_pixel | draw_text | clear | print
    22  IfStmt      -> if ( Expr ) Block ElsePart
    23  ElsePart    -> else ElseBody | e
    24  ElseBody    -> IfStmt | Block
    25  WhileStmt   -> while ( Expr ) Block
    26  ForStmt     -> for ( ForInit ; Expr ; ForUpdate ) Block
    27  ForInit     -> let IDENT : ValueType = Expr | IDENT AssignOp Expr
    28  ForUpdate   -> IDENT AssignOp Expr
    29  ReturnStmt  -> return RetVal ;
    30  RetVal      -> Expr | e
    31  BreakStmt   -> break ;
    32  ContinueStmt-> continue ;
    33  AssignOp    -> = | += | -=
    34  ArgsOpt     -> ArgList | e
    35  ArgList     -> Expr ArgTail
    36  ArgTail     -> , Expr ArgTail | e
    37  Expr        -> LogOr
    38  LogOr       -> LogAnd LogOr'
    39  LogOr'      -> || LogAnd LogOr' | e
    40  LogAnd      -> Eq LogAnd'
    41  LogAnd'     -> && Eq LogAnd' | e
    42  Eq          -> Rel Eq'
    43  Eq'         -> EqOp Rel Eq' | e
    44  EqOp        -> == | !=
    45  Rel         -> Add Rel'
    46  Rel'        -> RelOp Add Rel' | e
    47  RelOp       -> < | <= | > | >=
    48  Add         -> Mul Add'
    49  Add'        -> AddOp Mul Add' | e
    50  AddOp       -> + | -
    51  Mul         -> Unary Mul'
    52  Mul'        -> MulOp Unary Mul' | e
    53  MulOp       -> * | / | %
    54  Unary       -> ! Unary | - Unary | Primary
    55  Primary     -> INT_LIT | FLOAT_LIT | STRING_LIT | true | false
                     | frame | time | IDENT CallOpt | ColorFn | ( Expr )
    56  CallOpt     -> ( ArgsOpt ) | e
    57  ColorFn     -> ColorKw ( ArgsOpt )
    58  ColorKw     -> rgb | rgba

11.3 FIRST sets

    Let EXPR_FIRST = { !, -, INT_LIT, FLOAT_LIT, STRING_LIT, true, false,
                       frame, time, IDENT, rgb, rgba, ( }

    Let STMT_FIRST = { let, const, IDENT, canvas, draw_rect, draw_circle,
                       draw_line, draw_pixel, draw_text, clear, print,
                       if, while, for, return, break, continue, { }

    FIRST(Program)       = STMT_FIRST U { fn, on_render, $ }
    FIRST(ItemList)      = STMT_FIRST U { fn, on_render, e }
    FIRST(Item)          = STMT_FIRST U { fn, on_render }
    FIRST(FunctionDecl)  = { fn }
    FIRST(RenderBlock)   = { on_render }
    FIRST(ParamsOpt)     = { IDENT, e }
    FIRST(ParamList)     = { IDENT }
    FIRST(ParamTail)     = { ",", e }
    FIRST(Param)         = { IDENT }
    FIRST(RetOpt)        = { ":", e }
    FIRST(ReturnType)    = { void, int, float, string, bool, color }
    FIRST(ValueType)     = { int, float, string, bool, color }
    FIRST(Block)         = { { }
    FIRST(StmtList)      = STMT_FIRST U { e }
    FIRST(Statement)     = STMT_FIRST
    FIRST(VarDecl)       = { let, const }
    FIRST(VarKw)         = { let, const }
    FIRST(IdentStmt)     = { IDENT }
    FIRST(IdentRest)     = { =, +=, -=, ( }
    FIRST(BuiltinStmt)   = { canvas, draw_rect, draw_circle, draw_line,
                             draw_pixel, draw_text, clear, print }
    FIRST(BuiltinProc)   = same as FIRST(BuiltinStmt)
    FIRST(IfStmt)        = { if }
    FIRST(ElsePart)      = { else, e }
    FIRST(ElseBody)      = { if, { }
    FIRST(WhileStmt)     = { while }
    FIRST(ForStmt)       = { for }
    FIRST(ForInit)       = { let, IDENT }
    FIRST(ForUpdate)     = { IDENT }
    FIRST(ReturnStmt)    = { return }
    FIRST(RetVal)        = EXPR_FIRST U { e }
    FIRST(BreakStmt)     = { break }
    FIRST(ContinueStmt)  = { continue }
    FIRST(AssignOp)      = { =, +=, -= }
    FIRST(ArgsOpt)       = EXPR_FIRST U { e }
    FIRST(ArgList)       = EXPR_FIRST
    FIRST(ArgTail)       = { ",", e }
    FIRST(Expr) = FIRST(LogOr) = FIRST(LogAnd) = FIRST(Eq) = FIRST(Rel)
                = FIRST(Add) = FIRST(Mul) = FIRST(Unary) = EXPR_FIRST
    FIRST(LogOr')        = { ||, e }
    FIRST(LogAnd')       = { &&, e }
    FIRST(Eq')           = { ==, !=, e }
    FIRST(EqOp)          = { ==, != }
    FIRST(Rel')          = { <, <=, >, >=, e }
    FIRST(RelOp)         = { <, <=, >, >= }
    FIRST(Add')          = { +, -, e }
    FIRST(AddOp)         = { +, - }
    FIRST(Mul')          = { *, /, %, e }
    FIRST(MulOp)         = { *, /, % }
    FIRST(Primary)       = { INT_LIT, FLOAT_LIT, STRING_LIT, true, false,
                             frame, time, IDENT, rgb, rgba, ( }
    FIRST(CallOpt)       = { (, e }
    FIRST(ColorFn)       = { rgb, rgba }
    FIRST(ColorKw)       = { rgb, rgba }

11.4 FOLLOW sets

    Let OPS_AFTER = { *, /, %, +, -, <, <=, >, >=, ==, !=, &&, ||, ;, ), "," }
    (every token that can legally follow a complete Unary/Primary)

    FOLLOW(Program)      = { $ }
    FOLLOW(ItemList)     = { $ }
    FOLLOW(Item)         = STMT_FIRST U { fn, on_render, $ }
    FOLLOW(FunctionDecl) = FOLLOW(Item)
    FOLLOW(RenderBlock)  = FOLLOW(Item)
    FOLLOW(ParamsOpt)    = { ) }
    FOLLOW(ParamList)    = { ) }
    FOLLOW(ParamTail)    = { ) }
    FOLLOW(Param)        = { ",", ) }
    FOLLOW(RetOpt)       = { { }
    FOLLOW(ReturnType)   = { { }
    FOLLOW(ValueType)    = { ",", ), =, { }
    FOLLOW(Block)        = STMT_FIRST U { }, fn, on_render, $, else }
    FOLLOW(StmtList)     = { } }
    FOLLOW(Statement)    = STMT_FIRST U { }, fn, on_render, $ }
    FOLLOW(VarDecl)      = FOLLOW(Statement)
    FOLLOW(VarKw)        = { IDENT }
    FOLLOW(IdentStmt)    = FOLLOW(Statement)
    FOLLOW(IdentRest)    = { ; }
    FOLLOW(BuiltinStmt)  = FOLLOW(Statement)
    FOLLOW(BuiltinProc)  = { ( }
    FOLLOW(IfStmt)       = FOLLOW(Statement)
    FOLLOW(ElsePart)     = FOLLOW(Statement)
    FOLLOW(ElseBody)     = FOLLOW(Statement)
    FOLLOW(WhileStmt)    = FOLLOW(Statement)
    FOLLOW(ForStmt)      = FOLLOW(Statement)
    FOLLOW(ForInit)      = { ; }
    FOLLOW(ForUpdate)    = { ) }
    FOLLOW(ReturnStmt)   = FOLLOW(Statement)
    FOLLOW(RetVal)       = { ; }
    FOLLOW(BreakStmt)    = FOLLOW(Statement)
    FOLLOW(ContinueStmt) = FOLLOW(Statement)
    FOLLOW(AssignOp)     = EXPR_FIRST
    FOLLOW(ArgsOpt)      = { ) }
    FOLLOW(ArgList)      = { ) }
    FOLLOW(ArgTail)      = { ) }
    FOLLOW(Expr)         = { ;, ), "," }
    FOLLOW(LogOr)        = { ;, ), "," }
    FOLLOW(LogOr')       = { ;, ), "," }
    FOLLOW(LogAnd)       = { ||, ;, ), "," }
    FOLLOW(LogAnd')      = { ||, ;, ), "," }
    FOLLOW(Eq)           = { &&, ||, ;, ), "," }
    FOLLOW(Eq')          = { &&, ||, ;, ), "," }
    FOLLOW(EqOp)         = EXPR_FIRST
    FOLLOW(Rel)          = { ==, !=, &&, ||, ;, ), "," }
    FOLLOW(Rel')         = { ==, !=, &&, ||, ;, ), "," }
    FOLLOW(RelOp)        = EXPR_FIRST
    FOLLOW(Add)          = { <, <=, >, >=, ==, !=, &&, ||, ;, ), "," }
    FOLLOW(Add')         = { <, <=, >, >=, ==, !=, &&, ||, ;, ), "," }
    FOLLOW(AddOp)        = EXPR_FIRST
    FOLLOW(Mul)          = { +, -, <, <=, >, >=, ==, !=, &&, ||, ;, ), "," }
    FOLLOW(Mul')         = { +, -, <, <=, >, >=, ==, !=, &&, ||, ;, ), "," }
    FOLLOW(MulOp)        = EXPR_FIRST
    FOLLOW(Unary)        = OPS_AFTER
    FOLLOW(Primary)      = OPS_AFTER
    FOLLOW(CallOpt)      = OPS_AFTER
    FOLLOW(ColorFn)      = OPS_AFTER
    FOLLOW(ColorKw)      = { ( }

    IMPLEMENTATION TASK: write a ~30-line script (tools/first_follow.py)
    that reads rules 1-58 and computes FIRST/FOLLOW with the standard
    fixed-point algorithm. Compare its output with the sets above and put
    the script output in the report. If they differ, the script wins and
    this section must be corrected (record it in Section 28).

11.5 LL(1) verification

    A grammar is LL(1) if, for every nonterminal with several alternatives,
    the FIRST sets of the alternatives are disjoint, and for every
    nullable alternative, FIRST of the other alternatives is disjoint from
    FOLLOW of the nonterminal.

    Checked nullable nonterminals (FIRST of non-empty alternative vs FOLLOW):

        ItemList   FIRST(Item)           vs { $ }                   ok
        ParamsOpt  { IDENT }             vs { ) }                   ok
        ParamTail  { "," }               vs { ) }                   ok
        RetOpt     { ":" }               vs { { }                   ok
        StmtList   STMT_FIRST            vs { } }                   ok
        ElsePart   { else }              vs FOLLOW(Statement)       ok
                   (else is not in FOLLOW(Statement), so there is no
                    dangling-else conflict; also braces are mandatory)
        RetVal     EXPR_FIRST            vs { ; }                   ok
        ArgsOpt    EXPR_FIRST            vs { ) }                   ok
        ArgTail    { "," }               vs { ) }                   ok
        LogOr'     { || }                vs { ;, ), "," }           ok
        LogAnd'    { && }                vs { ||, ;, ), "," }       ok
        Eq'        { ==, != }            vs { &&, ||, ;, ), "," }   ok
        Rel'       { <, <=, >, >= }      vs { ==, !=, &&, ... }     ok
        Add'       { +, - }              vs { <, <=, ... }          ok
        Mul'       { *, /, % }           vs { +, -, <, ... }        ok
        CallOpt    { ( }                 vs OPS_AFTER (no "(")      ok

    Checked multi-alternative nonterminals (FIRST disjoint):

        Item       { fn } | { on_render } | STMT_FIRST              ok
        Statement  all ten alternatives start with different tokens ok
        IdentRest  { =, +=, -= } | { ( }                            ok
        ForInit    { let } | { IDENT }                              ok
        ElseBody   { if } | { { }                                   ok
        Unary      { !, - } | FIRST(Primary)                        ok
        Primary    literals | IDENT | rgb/rgba | (                  ok

    Conclusion: the grammar is LL(1); the parser needs exactly one token of
    lookahead everywhere.

11.6 Parse tree example

    Source: x = 10 + 5 * 2;

    Statement
    '-- IdentStmt
        |-- IDENT (x)
        |-- AssignOp
        |   '-- =
        |-- Expression
        |   '-- LogicalOr
        |       '-- LogicalAnd
        |           '-- Equality
        |               '-- Relational
        |                   '-- Additive
        |                       |-- Multiplicative
        |                       |   '-- Unary
        |                       |       '-- Primary
        |                       |           '-- INT_LIT (10)
        |                       |-- +
        |                       '-- Multiplicative
        |                           |-- Unary
        |                           |   '-- Primary
        |                           |       '-- INT_LIT (5)
        |                           |-- *
        |                           '-- Unary
        |                               '-- Primary
        |                                   '-- INT_LIT (2)
        '-- ;

    Multiplication ends up deeper in the tree than addition, so it binds
    tighter. (For the report you may collapse the single-child chains.)


======================================================================
12. ABSTRACT SYNTAX TREE
======================================================================

12.1 Design

    - Implemented as Python dataclasses in ast_nodes.py (not "ast.py", to
      avoid clashing with the standard library module).
    - Every node has: line, col.
    - Every expression node also has a "type" field, None after parsing,
      filled in by the semantic analyzer.
    - Parentheses are dropped (structure of the tree encodes grouping).
    - Traversal uses the visitor pattern (one visitor each for the
      analyzer, the folder, the code generator, and the AST printer).

12.2 Node list

    Program(items)
    FunctionDecl(name, params, return_type, body)
    Param(name, type_name)
    RenderBlock(body)
    Block(statements)

    VarDecl(is_const, name, declared_type, init)
    Assign(target, op, value)              op in "=", "+=", "-="
    ExprStmt(call)                         a call used as a statement
    If(condition, then_block, else_branch) else_branch: None | If | Block
    While(condition, body)
    For(init, condition, update, body)     init: VarDecl-like or Assign
    Return(value)                          value may be None
    Break()
    Continue()

    Binary(op, left, right)
    Unary(op, operand)                     op in "-", "!"
    Literal(value, lit_type)               lit_type: int/float/string/bool/color
    Identifier(name)
    BuiltinVar(name)                       frame or time
    Call(name, args, is_builtin)           user calls and ALL built-ins,
                                           including draw_* and rgb/rgba

    There are no separate DrawRect/DrawCircle/... nodes: built-ins are
    Call nodes with is_builtin = True, checked against the table in 10.1.

12.3 Example

    Source: x = 10 + 5 * 2;

    Assign (op "=")
    |-- target: x
    '-- value:
        Binary (+)
        |-- Literal 10 : int
        '-- Binary (*)
            |-- Literal 5 : int
            '-- Literal 2 : int

    After constant folding:

    Assign (op "=")
    |-- target: x
    '-- value: Literal 20 : int

12.4 AST printer format (--ast)

    Indented tree as above, one node per line, with the type shown for
    expressions once the semantic analyzer has run.


======================================================================
13. PARSER DESIGN AND ERROR RECOVERY
======================================================================

13.1 Structure

    One parse method per grammar rule:

        parse_program, parse_item, parse_function, parse_param_list,
        parse_render_block, parse_block, parse_statement, parse_var_decl,
        parse_ident_statement, parse_builtin_statement, parse_if,
        parse_while, parse_for, parse_return, parse_break, parse_continue,
        parse_expression, parse_logical_or, parse_logical_and,
        parse_equality, parse_relational, parse_additive,
        parse_multiplicative, parse_unary, parse_primary, parse_args

    Helpers: peek(), advance(), check(type), match(*types), expect(type,
    message).

    Binary levels use a loop:

        def parse_additive(self):
            left = self.parse_multiplicative()
            while self.match(PLUS, MINUS):
                op = self.previous
                right = self.parse_multiplicative()
                left = Binary(op, left, right)
            return left

    This produces left-associative trees.

    parse_ident_statement: consume IDENT; if the next token is an
    assignment operator, parse an assignment; if it is "(", parse a call
    statement; otherwise report "Expected '=', '+=', '-=' or '(' after
    identifier".

    parse_statement on "fn": report "Functions can only be declared at the
    top level" and recover.

13.2 Syntax errors (messages)

    Format: Syntax Error at line L, col C: message

    - Expected ')' after condition (found X)
    - Expected ')' after expression
    - Expected ')' after arguments
    - Expected '(' after 'if' / 'while' / 'for'
    - Expected '{' before block
    - Expected '}' to close block
    - Expected ';' after statement / declaration / return value
    - Expected identifier (found keyword 'draw_rect')
    - Expected ':' and a type after variable name
    - Expected type name (found X)
    - Expected '=' after type in declaration
    - Expected expression (found X)
    - Expected '=', '+=', '-=' or '(' after identifier
    - Expected ';' in for header
    - Functions can only be declared at the top level
    - Unexpected token X at top level

13.3 Panic-mode recovery

    When a rule raises a ParseError:

        1. record the error;
        2. synchronize(): discard tokens until
             - the previous token was ';', or
             - the current token is one of: let, const, fn, if, while, for,
               return, break, continue, on_render, a built-in procedure
               keyword, '}', or EOF;
           always consume at least one token if the error token has not
           moved, to avoid infinite loops;
        3. continue parsing the next statement/item.

    Maximum 20 errors reported. After parsing, if any syntax error was
    recorded, the compiler stops (no semantic analysis).


======================================================================
14. SYMBOL TABLE AND SCOPES
======================================================================

14.1 Scopes

    Global scope      top-level declarations (variables, constants,
                      functions)
    Function scope    parameters + the function body's outermost block
    Block scope       every { } block (if/else/while bodies, on_render, bare
                      blocks)
    For scope         holds the for-init variable; body block is nested in it

    Lookup walks from the current scope outward to the global scope. A name
    declared in an inner scope disappears when the scope closes.

14.2 Symbol entry

    Field          Meaning
    -------------  ----------------------------------------------------
    name           identifier text
    kind           variable | constant | parameter | function
    type           int/float/string/bool/color (variables), or the
                   function's return type
    scope_level    0 = global, 1 = function, 2.. = nested blocks
    decl_line      line of declaration
    param_types    list of parameter types (functions only)
    return_type    return type (functions only; same as type)

    Built-ins are not in the symbol table; they are keywords with a fixed
    signature table.

14.3 Operations

    class Scope:
        symbols: dict[str, Symbol]
        parent:  Scope | None
        level:   int

    declare(sym)       error if the name already exists in THIS scope
    lookup(name)       search this scope, then parents; None if not found
    lookup_local(name) this scope only

    Implementation: a stack (list) of Scope objects, push on entering a
    scope, pop on leaving.

14.4 Scope history (for --symbols)

    Because scopes are popped, the analyzer saves each closed scope into a
    history list (with a label such as "global", "fn draw_grid", "block @
    line 12"). --symbols prints that history:

        Scope: global (level 0)
        Name        Kind       Type    Line
        ----------  ---------  ------  ----
        box_size    variable   int     1
        draw_grid   function   void    3

        Scope: fn draw_grid (level 1)
        Name        Kind       Type    Line
        ----------  ---------  ------  ----
        rows        parameter  int     3
        cols        parameter  int     3


======================================================================
15. SEMANTIC ANALYSIS AND ERROR CATALOG
======================================================================

15.1 Procedure

    A single pass over the AST in source order (declare-before-use):

        - Program: push global scope; visit items in order.
        - FunctionDecl: check the name is not already declared; declare the
          function in the current scope BEFORE visiting the body (allows
          recursion); push function scope; declare parameters; visit body
          statements in the same scope; check "all paths return" for
          non-void functions; pop scope.
        - Block: push scope, visit, pop scope.
        - VarDecl: type-check the initializer FIRST (so "let x : int = x;"
          cannot see the new x), then declare.
        - Expressions: compute and store .type on every expression node.
        - Track context flags: inside_function (with its return type),
          loop_depth, inside_render.

    The analyzer collects all errors (up to 20). When an expression has an
    error, its type becomes the internal type "error", which suppresses
    follow-up errors involving it.

15.2 Hex color literal conversion

    When assignable(color, string-literal) is evaluated, the literal is
    validated against the regular expression
        ^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$
    and, if valid, the Literal node is rewritten to lit_type color with the
    normalized value.

15.3 "All paths return" rule (simple)

    returns(stmt) is true when:
        - stmt is a Return, or
        - stmt is a Block whose LAST statement satisfies returns(), or
        - stmt is an If with an else branch where BOTH the then-block and the
          else-branch satisfy returns().
    While and For never count. A non-void function body must satisfy
    returns(); otherwise: "Missing return in function 'f'".

15.4 Error catalog (messages)

    Format: Semantic Error at line L, col C: message
    (type-related errors use the prefix "Type Error")

    Names and scope
      S01  Undefined variable 'x'
      S02  Undefined function 'f'
      S03  Variable 'x' already declared in this scope (first declared at
           line N)
      S04  Function 'f' already declared (first declared at line N)
      S05  Duplicate parameter 'p' in function 'f'
      S06  'x' is not a function
      S07  'f' is a function and cannot be used as a value
      S08  Cannot assign to constant 'x'
      S09  Cannot assign to built-in 'frame' (or 'time')
      S10  Cannot assign to function 'f'

    Types
      T01  Type Error: Cannot assign T1 to T2 (initializer / assignment)
      T02  Type Error: Operator 'op' cannot be applied to T1 and T2
      T03  Type Error: Operator '-' cannot be applied to T / Operator '!'
           cannot be applied to T
      T04  Type Error: Condition must be bool, found T
      T05  Type Error: Invalid color literal "xyz" (expected #rgb,
           #rrggbb or #rrggbbaa)
      T06  Type Error: Expected T1 but found T2 (argument / return value)
      T07  Type Error: Cannot use void value in an expression
      T08  Type Error: print cannot print void
      T09  Type Error: Cannot assign float to int (division result needs a
           float variable) -- special wording of T01 when the source is the
           result of "/"

    Calls
      C01  Function 'f' expects N argument(s) but got M
      C02  Argument K of 'f' expects T but found U
      C03  canvas() arguments must be integer literals between 1 and 4096
      C04  rgb component V out of range (0-255)
      C05  rgba alpha V out of range (0.0-1.0)

    Control flow and structure
      F01  Missing return in function 'f'
      F02  'return' outside function
      F03  'return' not allowed inside on_render
      F04  Function 'f' must return a value of type T
      F05  Function 'f' is void and cannot return a value
      F06  'break' outside loop
      F07  'continue' outside loop
      F08  Only one on_render block is allowed
      F09  canvas() may appear only once and only at the top level
      F10  Division by zero (a literal zero divisor for / or %)

    Lexical-level semantic limits
      L01  Integer literal too large (reported by the lexer)

15.5 Phase stopping rule

    The compiler runs phases in order and stops after the first phase that
    produced errors, printing every error from that phase:

        lexing errors -> stop
        syntax errors -> stop
        semantic/type errors -> stop (no optimization, no code generation)


======================================================================
16. OPTIMIZATION: CONSTANT FOLDING
======================================================================

16.1 When it runs

    After successful semantic analysis (types are known). It is the ONLY
    optimization. It can be disabled with --no-opt.

16.2 What it does

    Bottom-up (post-order) traversal. After folding the children of a node,
    if the node is:

        Binary with both operands Literal         -> replace with a Literal
        Unary  with a Literal operand             -> replace with a Literal

    The new Literal keeps the .type of the node it replaces and the line and
    column of the original. The pass applies in every expression position:
    initializers, assignment values, call arguments, conditions, return
    values, for-header parts.

16.3 Folding semantics (MUST match generated JavaScript)

    int op int  (+ - *)   exact integer result
    any float involved    convert int operands with float(); IEEE double
                          arithmetic (Python float == JS number)
    a / b                 float(a) / float(b)           (always float)
    a % b  (ints)         JavaScript remainder: sign follows the DIVIDEND
                          compute r = abs(a) % abs(b); if a < 0 then r = -r
                          (do NOT use Python's % directly)
    unary -               negate; keeps int / float
    !                     logical not on bool
    < <= > >= == !=       compare numerically (int vs float allowed), or
                          compare strings / bools for == and !=
    && ||                 only when BOTH operands are literals
    string + string       concatenation

    Do NOT fold (leave the expression as it is) when:
        - an operand is not a Literal (identifiers, const variables, calls,
          rgb/rgba, frame, time are all non-literal),
        - a float result is infinity or NaN,
        - an int result has absolute value > 2^53 - 1 (so that the folded
          value equals what JavaScript doubles would produce),
        - the operation is / or % with a divisor that folded to zero: this is
          a compile-time error instead
              Semantic Error at line L: Division by zero
          (The semantic analyzer reports a literal zero divisor; the folder
          reports a divisor that only becomes zero after folding, e.g.
          x / (5 - 5).)

    There is no constant propagation: "const k : int = 5; let y : int =
    k * 2;" is NOT folded.

16.4 Examples

    Before:    let x : int = 10 + 5 * 2;
    After:     let x : int = 20;

    Before:    draw_rect(10 + 20, 50 * 2, 100, 100, "#ff0000");
    After:     draw_rect(30, 100, 100, 100, "#ff0000");

    Before:    let h : float = 7 / 2;
    After:     let h : float = 3.5;

    Before:    let r : int = -7 % 3;
    After:     let r : int = -1;

    Before:    print("Pixel" + "Craft");
    After:     print("PixelCraft");

    Not folded: x + (2 * 3)   becomes   x + 6   (only the constant subtree
                folds)

    Before/after AST for 10 + 5 * 2:

        Binary(+)                          Literal 20
        |-- Literal 10          ==>
        '-- Binary(*)
            |-- Literal 5
            '-- Literal 2

16.5 Equivalence test

    For every example program, the generated program with --no-opt and
    without it must produce an identical log of Canvas calls (see Section
    22.3). This proves folding preserved behavior.


======================================================================
17. CODE GENERATION (PIXELCRAFT -> JAVASCRIPT)
======================================================================

17.1 Approach

    A visitor walks the (optimized) AST and appends JavaScript text.
    Indentation: 2 spaces. The generator emits runtime helper calls
    (names starting with "__") defined in the runtime prelude (Section 18).

17.2 Name mangling

    Every user identifier (variables, constants, parameters, functions) is
    emitted with the prefix "pc_":   x -> pc_x,   draw_grid -> pc_draw_grid.

    Reason: user names can never collide with JavaScript reserved words
    (class, new, function, var, ...) or with runtime names (ctx, __run,
    ...).

17.3 Mapping table

    PixelCraft                          JavaScript
    ----------------------------------  ------------------------------------
    let x : int = e;                    let pc_x = <e>;
    const x : int = e;                  const pc_x = <e>;
    x = e;  x += e;  x -= e;            pc_x = <e>;  pc_x += <e>;  ...
    if (c) { } else if (d) { } else { } if (<c>) { } else if (<d>) { }
                                        else { }
    while (c) { }                       while (<c>) { }
    for (let i : int = 0; c; i += 1) {} for (let pc_i = 0; <c>; pc_i += 1) {}
    for (i = 0; c; i += 1) { }          for (pc_i = 0; <c>; pc_i += 1) { }
    fn f(a : int, b : int) : int { }    function pc_f(pc_a, pc_b) { }
    return e;  return;                  return <e>;  return;
    break;  continue;                   break;  continue;
    f(a, b);                            pc_f(<a>, <b>);
    { ... } (bare block)                { ... }
    on_render { ... }                   function __render() { ... }
                                        followed at the end by
                                        __run(__render);
    (no on_render)                      __run(null);

    Expressions
    a + b  a - b  a * b                 (a + b)  (a - b)  (a * b)
    a / b                               (a / b)        (always float math)
    a % b                               (a % b)
    a < b  <=  >  >=                    (a < b) ...
    a == b                              (a === b)
    a != b                              (a !== b)
    a && b  a || b                      (a && b)  (a || b)
    -a   !a                             (-a)  (!a)
    f(args) (user)                      pc_f(args)
    x                                   pc_x
    frame / time                        __frame / __time
    int literal                         decimal digits
    float literal                       Python repr(value)
    string literal                      json.dumps(value) (safe escapes)
    true / false                        true / false
    color literal                       "#rrggbb" or "#rrggbbaa" (lowercase,
                                        normalized)
    rgb(r, g, b)                        __rgb(r, g, b)
    rgba(r, g, b, a)                    __rgba(r, g, b, a)

    Every binary/unary expression is emitted with explicit parentheses, so
    no precedence logic is needed in the generator. The outermost
    parentheses of a whole expression are omitted (e.g. "if (pc_x > 700)").

    Built-in commands
    draw_rect(x, y, w, h, c);           __draw_rect(x, y, w, h, c);
    draw_circle(x, y, r, c);            __draw_circle(x, y, r, c);
    draw_line(x1, y1, x2, y2, c);       __draw_line(x1, y1, x2, y2, c);
    draw_pixel(x, y, c);                __draw_pixel(x, y, c);
    draw_text(s, x, y, c);              __draw_text(s, x, y, c);
    clear();                            __clear();
    print(e);                           __print(<e>);
    canvas(w, h);                       (no JS statement; w and h become the
                                        width/height attributes of the
                                        <canvas> element)

    What the helpers do on the Canvas (defined once in the runtime):

        draw_rect    ctx.fillStyle = c; ctx.fillRect(x, y, w, h);
        draw_circle  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
                     ctx.fillStyle = c; ctx.fill();
        draw_pixel   ctx.fillStyle = c; ctx.fillRect(x, y, 1, 1);

17.4 Output file layout

    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><title>PixelCraft - NAME</title>
      (minimal CSS: dark background, centered canvas, console panel style)
    </head>
    <body>
      <canvas id="pixelcraft-canvas" width="W" height="H"></canvas>
      <pre id="pixelcraft-console"></pre>
      <script>
      // ===== PixelCraft runtime =====
      ... contents of runtime.js ...
      // ===== Generated program =====
      ... generated JavaScript ...
      </script>
    </body>
    </html>

    Default canvas size is 800 x 600 when canvas(...) is absent.

17.5 Full example

    PixelCraft:

        canvas(800, 600);
        let x : int = 50;
        let speed : int = 3;

        on_render {
            clear();
            draw_rect(x, 100, 50, 50, "#3b82f6");
            x += speed;
            if (x > 700) {
                x = 0;
            }
        }

    Generated JavaScript (program part):

        let pc_x = 50;
        let pc_speed = 3;
        function __render() {
          __clear();
          __draw_rect(pc_x, 100, 50, 50, "#3b82f6");
          pc_x += pc_speed;
          if (pc_x > 700) {
            pc_x = 0;
          }
        }
        __run(__render);


======================================================================
18. RUNTIME (HTML5 CANVAS)
======================================================================

18.1 Reference runtime (runtime.js, copied into every output file)

    const __canvas = document.getElementById("pixelcraft-canvas");
    const __ctx = __canvas.getContext("2d");
    const __out = document.getElementById("pixelcraft-console");
    let __frame = 0;
    let __time = 0;

    function __clamp(v, lo, hi) {
      return Math.max(lo, Math.min(hi, v));
    }

    function __clear() {
      __ctx.clearRect(0, 0, __canvas.width, __canvas.height);
    }

    function __draw_rect(x, y, w, h, c) {
      __ctx.fillStyle = c;
      __ctx.fillRect(x, y, w, h);
    }

    function __draw_circle(x, y, r, c) {
      __ctx.beginPath();
      __ctx.arc(x, y, r, 0, Math.PI * 2);
      __ctx.fillStyle = c;
      __ctx.fill();
    }

    function __draw_line(x1, y1, x2, y2, c) {
      __ctx.beginPath();
      __ctx.moveTo(x1, y1);
      __ctx.lineTo(x2, y2);
      __ctx.strokeStyle = c;
      __ctx.lineWidth = 2;
      __ctx.stroke();
    }

    function __draw_pixel(x, y, c) {
      __ctx.fillStyle = c;
      __ctx.fillRect(x, y, 1, 1);
    }

    function __draw_text(s, x, y, c) {
      __ctx.fillStyle = c;
      __ctx.font = "16px monospace";
      __ctx.textBaseline = "top";
      __ctx.fillText(s, x, y);
    }

    function __rgb(r, g, b) {
      return "rgb(" + __clamp(Math.round(r), 0, 255) + "," +
                      __clamp(Math.round(g), 0, 255) + "," +
                      __clamp(Math.round(b), 0, 255) + ")";
    }

    function __rgba(r, g, b, a) {
      return "rgba(" + __clamp(Math.round(r), 0, 255) + "," +
                       __clamp(Math.round(g), 0, 255) + "," +
                       __clamp(Math.round(b), 0, 255) + "," +
                       __clamp(a, 0, 1) + ")";
    }

    function __print(v) {
      console.log(v);
      __out.textContent += String(v) + "\n";
      const lines = __out.textContent.split("\n");
      if (lines.length > 200) {
        __out.textContent = lines.slice(-200).join("\n");
      }
    }

    function __fatal(e) {
      console.error(e);
      __out.textContent += "Runtime error: " + e + "\n";
    }

    window.addEventListener("error", function (ev) { __fatal(ev.message); });

    function __run(render) {
      if (render === null) { return; }
      const STEP = 1000 / 60;          // 60 ticks per second
      const MAX_CATCHUP = 5;           // avoid a spiral after a hidden tab
      let last = performance.now();
      let acc = 0;
      function loop(now) {
        acc += now - last;
        last = now;
        let n = 0;
        try {
          while (acc >= STEP && n < MAX_CATCHUP) {
            render();
            __frame += 1;
            __time = __frame / 60;
            acc -= STEP;
            n += 1;
          }
        } catch (e) {
          __fatal(e);
          return;                      // stop the loop on a runtime error
        }
        if (n === MAX_CATCHUP) { acc = 0; }
        requestAnimationFrame(loop);
      }
      requestAnimationFrame(loop);
    }

18.2 Timing rules

    - on_render is a fixed time step of 1/60 second, independent of the
      monitor refresh rate. requestAnimationFrame only drives the loop.
    - Speeds in programs are therefore "units per tick" (3 means 180 pixels
      per second).
    - A runtime error stops the animation and is shown in the console panel.

18.3 Runtime error behavior

    Division by zero at run time (non-constant divisor) yields Infinity or
    NaN as in JavaScript. This is documented as unchecked behavior (Section
    27).


======================================================================
19. COMPILER DRIVER (CLI)
======================================================================

19.1 Usage

    python main.py <source.pxl> [-o <output.html>] [--tokens] [--ast]
                   [--symbols] [--no-opt]

    Default output file: output/<source-basename>.html (the output
    directory is created if needed).

    Flags
        --tokens    print the token list after lexing
        --ast       print the AST after parsing and semantic analysis, and
                    again after folding (labelled "AST (before folding)"
                    and "AST (after folding)")
        --symbols   print the scope history (Section 14.4)
        --no-opt    skip constant folding
        -o FILE     output path

    Not part of the initial build: --json, --emit-js, a viewer, a
    playground.

19.2 Output on success

    $ python main.py examples/animation.pxl
    Lexing successful.
    Parsing successful.
    Semantic analysis successful.
    Optimization successful.
    Code generation successful.

    Generated:
    output/animation.html

    (With --no-opt the line becomes "Optimization skipped.")

19.3 Exit codes

    0   success
    1   compile errors (printed to stderr)
    2   usage error (missing file, unreadable file)


======================================================================
20. ERROR REPORTING FORMAT
======================================================================

    Every error has: phase, message, line, column.

    Printed form:

        Lexical Error at line 4, col 9: Unexpected character '@'
            let x = @10;
                    ^

        Syntax Error at line 7, col 14: Expected ')' after condition
            if (x > 10 {
                       ^

        Semantic Error at line 3, col 5: Variable 'speed' is not declared
            speed = 3;
            ^

        Type Error at line 5, col 20: Cannot assign string to int
            let x : int = "hello";
                          ^

    - The source line is shown with a caret under the error column.
    - Errors are sorted by line within a phase.
    - Maximum 20 errors per phase; then "... more errors not shown".
    - A summary line at the end: "Compilation failed with N error(s)."


======================================================================
21. PROJECT STRUCTURE
======================================================================

    PixelCraft/
    |-- main.py                    CLI driver
    |-- pixelcraft/                compiler package
    |   |-- __init__.py
    |   |-- errors.py              CompileError, error collector, formatter
    |   |-- tokens.py              TokenType enum, Token, KEYWORDS table
    |   |-- lexer.py               hand-written lexer
    |   |-- ast_nodes.py           AST dataclasses + AST printer
    |   |-- parser.py              recursive descent parser
    |   |-- pxtypes.py             type names, assignable(), operator typing
    |   |-- symbols.py             Symbol, Scope, scope stack, history
    |   |-- builtins_table.py      built-in signature table (Section 10.1)
    |   |-- analyzer.py            semantic analyzer + type checker
    |   |-- folder.py              constant folding pass
    |   |-- codegen.py             JavaScript generator + HTML wrapper
    |   '-- runtime.js             runtime prelude (Section 18)
    |-- tools/
    |   '-- first_follow.py        FIRST/FOLLOW calculator
    |-- examples/
    |   |-- hello.pxl              (Demo 1: basic shapes)
    |   |-- variables.pxl          (Demo 2)
    |   |-- loops.pxl              (Demo 3)
    |   |-- checkerboard.pxl       (Demo 4)
    |   |-- animation.pxl          (Demo 5)
    |   '-- errors/                one small invalid program per error type
    |-- tests/
    |   |-- test_lexer.py
    |   |-- test_parser.py
    |   |-- test_semantic.py
    |   |-- test_folder.py
    |   |-- test_codegen.py
    |   |-- test_end_to_end.py
    |   '-- fake_canvas.js         Node script with a recording fake canvas
    |-- docs/                      report, diagrams, screenshots
    |-- output/                    generated HTML (git-ignored)
    '-- README.md

    Naming note: the files ast_nodes.py, pxtypes.py and builtins_table.py
    deliberately avoid names that clash with Python's standard library
    (ast, types, builtins). Use absolute imports inside the package.

    Requirements: Python 3.10+, standard library only. Tests use unittest
    (or pytest if installed). Node.js is optional (used only by the
    end-to-end tests; skip those tests if Node is missing).


======================================================================
22. TESTING PLAN AND TEST CATALOGUE
======================================================================

22.1 Strategy

    Test each phase independently, then end to end. Valid programs live in
    tests/valid/*.pxl, invalid programs in tests/invalid/*.pxl with a first
    line comment "// expect: <error text substring>".

22.2 Test catalogue

    LEXER
      L1   "let x : int = 10;" -> KW_LET IDENT COLON KW_INT ASSIGN INT_LIT
           SEMI EOF
      L2   "x >= 5 && y != 3" -> IDENT GE INT_LIT AND IDENT NEQ INT_LIT
      L3   "let x = @10;" -> Lexical Error: Unexpected character '@'
      L4   "\"abc" -> Unterminated string literal
      L5   "a & b" -> single '&' error
      L6   "3." -> Digit expected after '.'
      L7   "// comment" lines are skipped; line numbers still correct on the
           following lines
      L8   "\"a\\qb\"" -> Invalid escape sequence
      L9   "letx" is IDENT, "let" is KW_LET
      L10  "x+=1" -> IDENT PLUS_ASSIGN INT_LIT
      L11  "12abc" -> Invalid number
      L12  "99999999999" -> Integer literal too large
      L13  multiple errors in one file are all reported

    PARSER
      P1   if / else if / else parses
      P2   "if (x > 10 {" -> Expected ')' after condition
      P3   missing ';' after statement
      P4   AST of "10 - 5 - 2" is ((10 - 5) - 2)
      P5   AST of "1 + 2 * 3" has * under +
      P6   for header with let-init and "i += 1" update
      P7   "fn" inside a block -> Functions can only be declared at the top
           level
      P8   function with return type and parameters
      P9   two separate syntax errors are both reported (recovery works)
      P10  "x = ;" -> Expected expression
      P11  "x = y = 3;" -> syntax error (assignment is not an expression)
      P12  top-level statements and on_render parse in one program
      P13  "draw_rect(...)" as a statement and "rgb(1,2,3)" in an expression

    SEMANTIC
      S1   "y = 10;" undeclared -> Undefined variable 'y'
      S2   "let x:int=1; let x:int=2;" -> already declared
      S3   "let x : int = \"hello\";" -> Cannot assign string to int
      S4   "5 + \"hello\"" -> operator '+' cannot be applied to int and
           string
      S5   assigning to const
      S6   variable used outside its block -> Undefined variable
      S7   wrong argument count
      S8   wrong argument type
      S9   missing return
      S10  break outside loop
      S11  "let c : color = \"red\";" -> Invalid color literal
      S12  "let x : int = 7 / 2;" -> Cannot assign float to int
      S13  "if (1) { }" -> Condition must be bool
      S14  "let c : color = \"#3b82f6\";" is valid
      S15  string variable used as color -> error
      S16  shadowing in an inner block is valid
      S17  "5 / 0" -> Division by zero
      S18  void call used as a value -> error
      S19  "return" inside on_render -> error
      S20  two on_render blocks -> error
      S21  "frame = 3;" -> Cannot assign to built-in 'frame'
      S22  recursion (function calls itself) is valid
      S23  int widening: "let f : float = 3;" valid; "let i : int = 3.0;"
           invalid

    FOLDER
      F1   10 + 5 * 2 -> Literal 20
      F2   7 / 2 -> Literal 3.5 (float)
      F3   -7 % 3 -> Literal -1
      F4   "a" + "b" -> "ab"
      F5   x + (2 * 3) -> x + 6
      F6   !true -> false
      F7   (1 < 2) && (3 > 4) -> false
      F8   9007199254740991 + 1 -> NOT folded
      F9   draw_rect(10 + 20, 50 * 2, 100, 100, "#ff0000") -> args 30, 100
      F10  x / (5 - 5) -> Division by zero error
      F11  const k = 5; k * 2 -> NOT folded (no propagation)

    CODEGEN
      G1   draw_rect call contains "__draw_rect("
      G2   user variable "x" appears as "pc_x"; a user variable named "ctx"
           or "class" cannot break the output
      G3   "==" becomes "==="
      G4   else-if chain generates "else if"
      G5   for loop generates a JavaScript for with let
      G6   string with quote and newline escapes is valid JavaScript
      G7   program with on_render ends with "__run(__render);"
      G8   program without on_render ends with "__run(null);"
      G9   canvas(400, 300) sets width="400" height="300"
      G10  color literal "#F00" is emitted as "#ff0000"

    END TO END (Node + fake canvas)
      E1   animation.pxl: run 3 ticks; the recorded draw_rect x values are
           50, 53, 56
      E2   checkerboard.pxl: one tick produces exactly 100 draw_rect calls
           with alternating colors
      E3   loops.pxl: 10 rectangles with x = 0, 60, 120, ...
      E4   for every example: Canvas-call log with folding == log with
           --no-opt
      E5   syntax of each generated JavaScript file is valid (node --check)

22.3 End-to-end harness

    tests/fake_canvas.js defines a fake document/canvas whose context
    records every method call and property set into an array. The test
    loads the generated JavaScript, runs N ticks of the render function,
    and returns the log. Python compares the log with the expected values.

22.4 Definition of passing

    All tests above pass, and the five demonstration programs run in a
    real browser and look correct.


======================================================================
23. DEMONSTRATION PROGRAMS
======================================================================

23.1 Demo 1 - basic shapes (hello.pxl)

    canvas(800, 600);
    draw_rect(100, 100, 100, 50, "#3b82f6");
    draw_circle(300, 150, 50, "#ef4444");
    draw_line(50, 300, 400, 350, "#22c55e");
    draw_pixel(10, 10, "#ffffff");

23.2 Demo 2 - variables (variables.pxl)

    let x : int = 100;
    let size : int = 50;
    const label : string = "PixelCraft";
    let accent : color = "#3b82f6";

    draw_rect(x, 100, size, size, accent);
    draw_text(label, x, 170, "#ffffff");
    print(x + size);

23.3 Demo 3 - loop (loops.pxl)

    for (let i : int = 0; i < 10; i += 1) {
        draw_rect(i * 60, 100, 50, 50, "#3b82f6");
    }

23.4 Demo 4 - checkerboard (checkerboard.pxl)

    let box_size : int = 40;

    fn draw_grid(rows : int, cols : int) {
        for (let r : int = 0; r < rows; r += 1) {
            for (let c : int = 0; c < cols; c += 1) {
                if ((r + c) % 2 == 0) {
                    draw_rect(c * box_size, r * box_size,
                              box_size, box_size, "#3b82f6");
                } else {
                    draw_rect(c * box_size, r * box_size,
                              box_size, box_size, "#0f172a");
                }
            }
        }
    }

    on_render {
        clear();
        draw_grid(10, 10);
    }

23.5 Demo 5 - animation (animation.pxl) - the main demonstration

    canvas(800, 600);

    let x : int = 50;
    let speed : int = 3;

    on_render {
        clear();
        draw_rect(x, 100, 50, 50, "#3b82f6");
        x += speed;
        if (x > 700) {
            x = 0;
        }
    }

23.6 Demo 6 (bonus) - using frame, time, rgb

    let y : float = 300.0;

    on_render {
        clear();
        draw_circle(100 + frame % 600, y, 20, rgb(255, 120, 0));
        draw_text("t = " + "running", 10, 10, "#ffffff");
        print(time);
    }

    (Note: this bonus program must be checked against the final typing rules
    before use. In particular, "frame % 600" is int, so "100 + frame % 600"
    is int and valid as a num argument; print(time) prints a float.)

23.7 Intentionally invalid programs (examples/errors/)

    lex_bad_char.pxl       let x : int = @10;
    lex_open_string.pxl    let s : string = "abc;
    syn_missing_paren.pxl  if (x > 10 { x += 1; }
    syn_missing_semi.pxl   let x : int = 5
    sem_undeclared.pxl     y = 10;
    sem_duplicate.pxl      let x : int = 1; let x : int = 2;
    type_mismatch.pxl      let x : int = "hello";
    type_operator.pxl      let y : int = 5 + "hello";
    type_division.pxl      let x : int = 7 / 2;
    type_color.pxl         let c : color = "red";
    sem_const.pxl          const w : int = 800; w = 5;
    sem_scope.pxl          if (true) { let y : int = 20; } y = 1;
    sem_return.pxl         fn f(a : int) : int { if (a > 0) { return 1; } }


======================================================================
24. FINAL PRESENTATION WALKTHROUGH
======================================================================

    Use animation.pxl and show, in order:

    Step 1  Source: show the PixelCraft program.
    Step 2  Lexer: run with --tokens; explain keywords, identifiers,
            literals, operators; show a DFA diagram.
    Step 3  Grammar and parser: show the EBNF and the parse tree for one
            statement; explain recursive descent (one function per rule).
    Step 4  AST: run with --ast; point out precedence in the tree.
    Step 5  Symbol table: run with --symbols; show x : int, speed : int and
            the block scope of on_render.
    Step 6  Semantic analysis: show a failing program from examples/errors/
            with its type error and line number.
    Step 7  Optimization: show a program with "10 + 5 * 2"; compare --ast
            before and after folding.
    Step 8  Code generation: show the generated JavaScript next to the
            source.
    Step 9  Execution: open output/animation.html and show the moving
            square.


======================================================================
25. REPORT / DOCUMENTATION OUTLINE
======================================================================

    Chapter 1   Introduction: background, compiler construction, problem
                statement, motivation, objectives, scope.
    Chapter 2   Language design: overview, keywords table (5.2), operators
                table (7), types (6), statements (9), graphics API (10),
                example programs (23).
    Chapter 3   Lexical analysis: tokens (5.6), regular expressions (5.7),
                DFA diagrams (5.8), lexer implementation, lexical errors.
    Chapter 4   Syntax analysis: CFG/EBNF (11.1), BNF (11.2), FIRST/FOLLOW
                (11.3, 11.4, tool output), LL(1) check (11.5), recursive
                descent parser (13), parse tree (11.6), AST (12).
    Chapter 5   Semantic analysis: symbol table (14), scopes, type system
                (6, 7), type checking, error catalog (15.4).
    Chapter 6   Optimization: constant folding (16), before/after AST,
                equivalence test.
    Chapter 7   Code generation: AST traversal, mapping table (17.3),
                runtime (18), example generated code (17.5).
    Chapter 8   Testing: test catalogue (22).
    Chapter 9   Results: demo programs, generated output, screenshots,
                basic observations.
    Chapter 10  Conclusion: achievements, limitations (27), future work.

    Diagrams to prepare: pipeline diagram (Section 1), DFA for identifiers,
    numbers, strings and operators (5.8), parse tree (11.6), AST before and
    after folding (12.3, 16.4), scope tree (14), code generation mapping.


======================================================================
26. DEVELOPMENT PLAN AND DEFINITION OF DONE
======================================================================

    Phase 1  Specification
             DONE when this document is accepted. Do not start coding
             before then.

    Phase 2  Lexer
             tokens.py, lexer.py, errors.py, test_lexer.py, --tokens.
             DONE when all L-tests pass.

    Phase 3  Parser and AST
             ast_nodes.py, parser.py, AST printer, test_parser.py, --ast,
             tools/first_follow.py.
             DONE when all P-tests pass and FIRST/FOLLOW output matches
             Section 11.

    Phase 4  Semantic analysis
             pxtypes.py, symbols.py, builtins_table.py, analyzer.py,
             test_semantic.py, --symbols.
             DONE when all S-tests pass.

    Phase 5  Constant folding
             folder.py, test_folder.py, --no-opt.
             DONE when all F-tests pass.

    Phase 6  Code generation
             codegen.py, test_codegen.py.
             DONE when all G-tests pass.

    Phase 7  Runtime and output
             runtime.js, HTML wrapper, main.py complete CLI.
             DONE when the five demos run correctly in a browser.

    Phase 8  End-to-end testing
             fake_canvas.js, test_end_to_end.py.
             DONE when E1-E5 pass.

    Phase 9  Documentation and presentation
             Report chapters, diagrams, screenshots, demo rehearsal.

    Phase 10 (optional, only if everything above is complete)
             JSON output, AST/token/symbol viewer, browser playground,
             draw_text extras, mouse_x / mouse_y.

    Minimum viable compiler checklist:

        [ ] 31 keywords           [ ] required operators
        [ ] int float string bool color void
        [ ] variables / const     [ ] assignment and compound assignment
        [ ] arithmetic / relational / logical operators
        [ ] if / else / else if   [ ] while   [ ] for
        [ ] functions and calls   [ ] blocks and scopes
        [ ] symbol table          [ ] static type checking
        [ ] semantic errors       [ ] constant folding
        [ ] AST                   [ ] recursive descent parser
        [ ] hand-written lexer    [ ] JavaScript code generation
        [ ] HTML5 Canvas execution [ ] error reporting with line numbers


======================================================================
27. KNOWN LIMITATIONS AND FUTURE WORK
======================================================================

    Limitations (accepted):
    - int is a JavaScript number; there is no overflow emulation, and values
      above 2^53 lose precision.
    - Run-time division/modulo by a non-constant zero is unchecked (gives
      Infinity or NaN).
    - No mutual recursion or forward references.
    - No arrays, no user-defined types, no imports.
    - Colors support no operators and cannot be compared.
    - Animation speed is per tick (60 ticks per second), not per second.
    - Only line comments.
    - Only one canvas and one on_render block per program.

    Possible future work:
    - Constant propagation and dead-branch elimination.
    - Hoisted function declarations (mutual recursion).
    - Explicit casts (int(x), float(x)).
    - Arrays and a few array built-ins.
    - mouse_x / mouse_y and keyboard input.
    - JSON dumps of tokens/AST/symbols and a viewer.
    - Browser playground (consider a TypeScript port so the compiler runs
      entirely in the browser).
    - Source maps from generated JavaScript back to PixelCraft lines.


======================================================================
28. CHANGE LOG AND DECISION RATIONALE
======================================================================

28.1 Changes made to the original draft specification

    1. Built-ins are single reserved keywords (draw_rect, draw_circle, ...)
       instead of separate "draw", "rect", "circle" keywords, because the
       examples use draw_rect(...) as one name.
    2. Removed null, move, rotate, scale, wait, pixel, fill, stroke:
       nothing implemented them. Added draw_text, rgb, rgba, frame, time as
       cheap, fully implemented keywords, giving 31 total.
    3. Program rule now allows top-level statements (Demo 1 draws at the
       top level).
    4. IdentStmt left-factors assignment and call to keep the grammar LL(1)
       and the FIRST sets disjoint.
    5. for-header init/update use semicolon-free assignment forms.
    6. else-if added (ElseBody = IfStmt | Block).
    7. Division rule: "/" always returns float, "%" is int only. This keeps
       the type rules simple and makes folding match JavaScript exactly.
    8. Color rule: hex string literals are accepted as color in color
       positions only; colors support no operators.
    9. Declare-before-use for everything; functions top-level only; direct
       recursion only (no hoisting, which also avoids JavaScript
       temporal-dead-zone problems).
    10. Fixed 60 ticks-per-second animation so programs behave identically
        on every monitor and frame/time are deterministic.
    11. User identifiers are prefixed with "pc_" in generated JavaScript.
    12. Python stdlib-clashing module names avoided (ast_nodes, pxtypes,
        builtins_table).

28.2 Things deliberately NOT adopted (kept the project beginner-manageable)

    - Dead-branch elimination and constant propagation (constant folding
      alone satisfies the optimization requirement).
    - Emulating C-style integer semantics (replaced by the simple "/ is
      always float" rule).
    - JSON output, --emit-js, token/AST viewer, browser playground
      (polish, after the core compiler works).
    - Rich color system (named colors, color arithmetic).

28.3 Change log (append here; do not edit history)

    2026-10-05   v1.0   Initial locked version.

    (Format for later entries: date, version, section changed, what
    changed, why.)


======================================================================
29. ANSWERS TO THE FINALIZATION CHECKLIST (ITEMS 31-76)
======================================================================

    31  Purpose: 2D graphics + simple animation.
    32  Keywords: the 31 in Section 5.2.
    33  Types: int, float, string, bool, color, void (Section 6).
    34  Graphics commands: draw_rect, draw_circle, draw_line, draw_pixel,
        draw_text, clear (plus canvas, rgb, rgba).
    35  Functions: yes (Section 9.8).
    36  Global and local variables: yes.
    37  Nested blocks/scopes: yes (Section 14).
    38  break, continue, return: yes.
    39  Colors: hex string literals in color positions, plus rgb/rgba
        (Section 6.3).
    40  Animation: on_render at a fixed 60 ticks/second via
        requestAnimationFrame (Sections 8.2, 18).
    41  Variable declaration: let x : int = 10; (Section 9.1, 11).
    42  Assignment: x = 20;  x += 5;  x -= 2;
    43  if/else syntax: Section 9.5, 11.
    44  while syntax: Section 9.6, 11.
    45  for syntax: Section 9.7, 11.
    46  Function syntax: Section 9.8, 11.
    47  Graphics-command syntax: Section 10, 11 (BuiltinStmt).
    48  Final CFG/EBNF: Section 11.
    49  Operator precedence: Section 7.1.
    50  FIRST/FOLLOW: Sections 11.3 and 11.4 (verify with the tool).
    51  Implementation language: Python 3.10+.
    52  Lexer hand-written: yes.
    53  Parser hand-written recursive descent: yes.
    54  AST nodes: Section 12.2.
    55  Symbol-table entry fields: Section 14.2.
    56  Scopes: global, function, block, for (Section 14.1).
    57  Type-checking rules: Sections 6, 7, 15.
    58  Lexical errors: Section 5.9.
    59  Syntax errors: Section 13.2.
    60  Semantic/type errors: Section 15.4.
    61  Optimization: constant folding (Section 16).
    62  Intermediate representation: AST.
    63  Target language: JavaScript.
    64  Graphics command translation: Section 17.3.
    65  Execution: HTML5 Canvas in a browser.
    66  Compiler command: python main.py example.pxl
    67  Output file: output/example.html
    68  Main demo program: animation.pxl (Section 23.5).
    69  Demonstration type: animation (plus static and loop demos).
    70  Lexical analysis report content: tokens + regex + DFA (Chapter 3).
    71  Syntax analysis report content: CFG + EBNF + FIRST/FOLLOW + parse
        tree + AST (Chapter 4).
    72  Semantic analysis report content: symbol table + scope + type
        checking (Chapter 5).
    73  Optimization report content: constant folding before/after
        (Chapter 6).
    74  Code generation report content: PixelCraft -> JavaScript -> Canvas
        (Chapter 7).
    75  Test cases: Section 22.2.
    76  Screenshots/results: output of the five demos, token/AST/symbol
        dumps, one error example per phase (Chapter 9).

END OF SPECIFICATION
