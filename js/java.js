// Compiles and runs one Java file in the browser with CheerpJ.
// Needs the CheerpJ loader script on the page.
const Java = (() => {
  // Student loops call CourseGuard.tick() so a loop that never ends is stopped instead of freezing the tab.
  const LIMIT_MS = 5000;
  const GUARD = `public class CourseGuard {
  public static class TooLong extends Error {}
  private static long deadline;
  private static int count;
  public static void start(long ms) { deadline = System.currentTimeMillis() + ms; count = 0; }
  public static void tick() {
    if (++count % 100 == 0 && System.currentTimeMillis() > deadline) throw new TooLong();
  }
}`;

  // Adds the tick call to every loop body using Java's own parser. No new lines, so line numbers stay true.
  const LOOPS = `import com.sun.source.tree.*;
import com.sun.source.util.*;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import javax.tools.*;
public class CourseLoops {
  // Returns the path of the guarded copy, or null to compile the original.
  public static String guard(String path, String folder) {
    try {
      String source = new String(Files.readAllBytes(Paths.get(path)), "UTF-8");
      JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
      StandardJavaFileManager files = compiler.getStandardFileManager(null, null, null);
      JavacTask task = (JavacTask) compiler.getTask(new StringWriter(), files, d -> {}, null, null, files.getJavaFileObjects(path));
      SourcePositions positions = Trees.instance(task).getSourcePositions();
      List<int[]> edits = new ArrayList<>();
      for (CompilationUnitTree unit : task.parse()) {
        new TreeScanner<Void, Void>() {
          void body(StatementTree b) {
            int from = (int) positions.getStartPosition(unit, b), to = (int) positions.getEndPosition(unit, b);
            if (from >= 0 && to >= from) { edits.add(new int[]{ from, 0 }); edits.add(new int[]{ to, 1 }); }
          }
          public Void visitWhileLoop(WhileLoopTree t, Void v) { body(t.getStatement()); return super.visitWhileLoop(t, v); }
          public Void visitForLoop(ForLoopTree t, Void v) { body(t.getStatement()); return super.visitForLoop(t, v); }
          public Void visitEnhancedForLoop(EnhancedForLoopTree t, Void v) { body(t.getStatement()); return super.visitEnhancedForLoop(t, v); }
          public Void visitDoWhileLoop(DoWhileLoopTree t, Void v) { body(t.getStatement()); return super.visitDoWhileLoop(t, v); }
        }.scan(unit, null);
      }
      if (edits.isEmpty()) return null;
      // Insert from the end of the file backwards so earlier positions stay valid.
      edits.sort((x, y) -> y[0] - x[0]);
      StringBuilder text = new StringBuilder(source);
      for (int[] e : edits) text.insert(e[0], e[1] == 0 ? "{CourseGuard.tick();" : "}");
      File copy = new File(folder + "guarded", new File(path).getName());
      copy.getParentFile().mkdirs();
      Files.write(copy.toPath(), text.toString().getBytes("UTF-8"));
      return copy.getPath();
    } catch (Throwable e) {
      System.out.println("Loop guard skipped: " + e);
      return null;
    }
  }
}`;

  // One wrapper compiles and then runs the student's file, so compiler messages and output are both captured exactly.
  const WRAPPER = `import java.io.*;
import java.net.*;
public class CourseRunner {
  static int compile(String source, String folder, StringWriter messages) {
    return com.sun.tools.javac.Main.compile(new String[]{ "-classpath", "/files/", "-d", folder, source }, new PrintWriter(messages, true));
  }
  // args: source file, class folder, class name, output file, time limit in ms
  public static void main(String[] a) throws Exception {
    final FileOutputStream file = new FileOutputStream(a[3]);
    StringWriter messages = new StringWriter();
    String guarded = CourseLoops.guard(a[0], a[1]);
    boolean built = guarded != null && compile(guarded, a[1], new StringWriter()) == 0;
    // Compile errors are always reported against the student's own file.
    if (!built && compile(a[0], a[1], messages) != 0) {
      file.write(messages.toString().getBytes("UTF-8")); file.close();
      System.exit(1);
    }
    PrintStream out = new PrintStream(new OutputStream() {
      int n = 0;
      public void write(int b) throws IOException { if (n++ < 20000) file.write(b); }
    }, true);
    PrintStream oldOut = System.out, oldErr = System.err;
    System.setOut(out); System.setErr(out);
    System.setIn(new ByteArrayInputStream(new byte[0]));
    boolean tooLong = false;
    CourseGuard.start(Long.parseLong(a[4]));
    try {
      URLClassLoader loader = new URLClassLoader(new URL[]{ new File(a[1]).toURI().toURL() });
      loader.loadClass(a[2]).getMethod("main", String[].class).invoke(null, (Object) new String[0]);
    } catch (java.lang.reflect.InvocationTargetException e) {
      if (e.getCause() instanceof CourseGuard.TooLong) tooLong = true;
      else e.getCause().printStackTrace();
    } catch (NoSuchMethodException e) {
      System.out.println("Java could not find: public static void main(String[] args)");
    } finally { out.flush(); file.close(); System.setOut(oldOut); System.setErr(oldErr); }
    if (tooLong) System.exit(2);
  }
}`;
  let ready, run = 0;

  function start() {
    return ready ||= (async () => {
      if (typeof cheerpjInit !== 'function') throw new Error('offline');
      await cheerpjInit({ version: 17, status: 'none' });
      const helpers = { CourseGuard: GUARD, CourseLoops: LOOPS, CourseRunner: WRAPPER };
      for (const [name, code] of Object.entries(helpers)) cheerpOSAddStringFile(`/str/${name}.java`, code);
      const paths = Object.keys(helpers).map(name => `/str/${name}.java`);
      if (await cheerpjRunMain('com.sun.tools.javac.Main', '/files/', '-d', '/files/', ...paths) !== 0) throw new Error('setup');
    })().catch(e => { ready = null; throw e; });
  }

  async function execute(source) {
    await start();
    const name = source.match(/\bclass\s+([A-Za-z_]\w*)/)?.[1] || 'Main';
    const stamp = `${Date.now()}-${++run}`, dir = `/files/run-${stamp}/`, src = `/str/${name}.java`, outFile = `/files/out-${stamp}.txt`;
    cheerpOSAddStringFile(src, source);
    const code = await cheerpjRunMain('CourseRunner', '/files/', src, dir, name, outFile, String(LIMIT_MS));
    const blob = await cjFileBlob(outFile);
    // Drop the wrapper's own frames from stack traces.
    const text = (await blob.text()).replace(/^\tat (jdk\.internal\.reflect|java\.lang\.reflect|CourseRunner)\..*\n/gm, '');
    if (code === 2) return { ok: true, timedOut: true, seconds: LIMIT_MS / 1000, output: text };
    return code === 0 ? { ok: true, output: text } : { ok: false, output: text.replaceAll('/str/', '').trim() };
  }

  return { start, execute };
})();
