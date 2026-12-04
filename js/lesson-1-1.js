// Lesson 1.1, adapted from the notebook "01 - Output".
const program = (body, name = 'Main') => `public class ${name}
{
    public static void main(String[] args)
    {
${body.split('\n').map(l => '        ' + l).join('\n')}
    }
}
`;

const LESSON = [
  {
    short: 'First program', title: 'Your first program',
    teach: `<p>A <b>program</b> is a list of instructions for the computer. Here is a complete Java program. It prints a greeting on the screen.</p>
<p>Most of it is the same in every program you will write at first:</p>
<ul><li><code>public class Main</code> gives your program a name.</li>
<li><code>main</code> is where the program starts running.</li>
<li><code>{</code> and <code>}</code> are braces. They mark where a block of code begins and ends.</li></ul>
<p>You do not need to understand every word yet. The line that does the work is the one starting with <code>System.out.println</code>.</p>`,
    task: '<p>Press <b>Run</b> to see what the program prints. Then press <b>Check</b>.</p>',
    starter: program('System.out.println("Hello, world!");'),
    expect: 'Hello, world!',
    hint: '<p>The code is already complete. If you changed it, press <b>Reset code</b>.</p>',
  },
  {
    short: 'println', title: 'Printing lines',
    teach: `<p><code>System.out.println(...)</code> prints what is inside the parentheses, then moves to a new line.</p>
<p>Text between double quotes is called a <b>string</b>. Every instruction ends with a semicolon <code>;</code>.</p>
<pre>System.out.println("Good morning!");
System.out.println("Welcome to Java.");</pre>
<p>Java is <b>case-sensitive</b>: <code>System</code> needs a capital S.</p>`,
    task: '<p>Add a second line of code so the program prints exactly this:</p>',
    starter: program('System.out.println("Hello, world!");\n'),
    expect: 'Hello, world!\nI am learning Java.',
    hint: '<p>Copy the whole <code>println</code> line, paste it underneath, and change the text between the quotes.</p>',
  },
  {
    short: 'print', title: 'Staying on the same line',
    teach: `<p><code>print</code> is like <code>println</code>, but it does <b>not</b> move to a new line afterwards.</p>
<pre>System.out.print("Hello ");
System.out.print("world!");</pre>
<p>This prints <code>Hello world!</code> on one line. The space inside the quotes is printed too.</p>`,
    task: '<p>Use <code>print</code> twice and <code>println</code> once so the three pieces end up on one line:</p>',
    starter: program('System.out.println("Ready, ");\nSystem.out.println("set, ");\nSystem.out.println("go!");'),
    expect: 'Ready, set, go!',
    needs: [[/\.print\s*\([\s\S]*\.print\s*\(/, 'Use System.out.print for the first two pieces.']],
    hint: '<p>Change the first two <code>println</code> to <code>print</code>.</p>',
  },
  {
    short: 'Escapes', title: 'Quotes and other special characters',
    teach: `<p>A double quote ends a string. To print a double quote, put a backslash in front of it: <code>\\"</code>. This is called <b>escaping</b>.</p>
<pre>System.out.println("The word is \\"Java\\".");</pre>
<p>Other useful escapes:</p>
<ul><li><code>\\\\</code> prints one backslash</li><li><code>\\n</code> starts a new line</li><li><code>\\t</code> adds a tab space</li></ul>`,
    task: '<p>Make the program print this, including the quotes:</p>',
    starter: program('System.out.println("");'),
    expect: 'She said, "Hello!"',
    hint: '<p>Inside the outer quotes, write <code>She said, \\"Hello!\\"</code></p>',
  },
  {
    short: 'Numbers', title: 'Numbers and calculations',
    teach: `<p>Numbers do not need quotes. Java can calculate before it prints: <code>+</code> adds, <code>-</code> subtracts, <code>*</code> multiplies and <code>/</code> divides.</p>
<pre>System.out.println(1 + 2);     // 3
System.out.println("1 + 2");   // 1 + 2</pre>
<p>When you divide two whole numbers, Java throws away the part after the decimal point. <code>9 / 2</code> gives <code>4</code>.</p>
<p>Text after <code>//</code> is a <b>comment</b>. Java ignores it.</p>`,
    task: '<p>Let Java do the math: print 7 times 3, then 7 divided by 3. Your output should be:</p>',
    starter: program('// print 7 times 3\n\n// print 7 divided by 3\n'),
    expect: '21\n2',
    needs: [[/\b7\s*\*\s*3\b/, 'Let Java calculate 7 * 3 instead of typing the answer.'], [/\b7\s*\/\s*3\b/, 'Let Java calculate 7 / 3 instead of typing the answer.']],
    hint: '<p>Write <code>System.out.println(7 * 3);</code> and then do the same for division.</p>',
  },
  {
    short: 'Joining', title: 'Joining text and numbers',
    teach: `<p>Between strings, <code>+</code> joins them together. This is called <b>concatenation</b>.</p>
<pre>System.out.println("Hello" + " " + "world");  // Hello world
System.out.println("Total: " + 2 + 3);        // Total: 23</pre>
<p>Java works from left to right, so <code>"Total: " + 2</code> happens first and the result is text. Parentheses make Java do the addition first.</p>`,
    task: '<p>Fix the program so it adds the numbers before joining them:</p>',
    starter: program('System.out.println("Total: " + 2 + 3);'),
    expect: 'Total: 5',
    needs: [[/\(\s*2\s*\+\s*3\s*\)/, 'Keep 2 + 3 in the code and add parentheses around it.']],
    hint: '<p>Put parentheses around <code>2 + 3</code>.</p>',
  },
  {
    short: 'DMOJ', title: 'Your first judge problem',
    teach: `<p><b>DMOJ</b> is a website that runs your program and checks its output. It is very strict: every capital letter, space and punctuation mark must match.</p>
<ol><li>Solve the problem here and press <b>Check</b>.</li>
<li>Open <a href="https://dmoj.ca/problem/helloworld" target="_blank" rel="noopener">Hello, World! on DMOJ</a> and sign in.</li>
<li>Choose <b>Submit solution</b>, paste your code, pick Java and submit.</li>
<li>A green <b>AC</b> means accepted.</li></ol>`,
    task: '<p>Write the one line that prints this. Notice the capital W.</p>',
    starter: program('\n'),
    expect: 'Hello, World!',
    hint: '<p>You wrote almost this line in step 1. Compare the capital letters.</p>',
    judge: true,
  },
];
