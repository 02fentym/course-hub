// Compiles and runs one Java file in the browser with CheerpJ.
// Needs the CheerpJ loader script on the page.
const Java = (() => {
  // One wrapper compiles and then runs the student's file, so compiler messages and output are both captured exactly.
  const WRAPPER = `import java.io.*;
import java.net.*;
public class CourseRunner {
  // args: source file, class folder, class name, output file
  public static void main(String[] a) throws Exception {
    final FileOutputStream file = new FileOutputStream(a[3]);
    StringWriter messages = new StringWriter();
    if (com.sun.tools.javac.Main.compile(new String[]{ "-d", a[1], a[0] }, new PrintWriter(messages, true)) != 0) {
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
    try {
      URLClassLoader loader = new URLClassLoader(new URL[]{ new File(a[1]).toURI().toURL() });
      loader.loadClass(a[2]).getMethod("main", String[].class).invoke(null, (Object) new String[0]);
    } catch (java.lang.reflect.InvocationTargetException e) {
      e.getCause().printStackTrace();
    } catch (NoSuchMethodException e) {
      System.out.println("Java could not find: public static void main(String[] args)");
    } finally { out.flush(); file.close(); System.setOut(oldOut); System.setErr(oldErr); }
  }
}`;
  let ready, run = 0;

  function start() {
    return ready ||= (async () => {
      if (typeof cheerpjInit !== 'function') throw new Error('offline');
      await cheerpjInit({ version: 17, status: 'none' });
      cheerpOSAddStringFile('/str/CourseRunner.java', WRAPPER);
      if (await cheerpjRunMain('com.sun.tools.javac.Main', '/files/', '-d', '/files/', '/str/CourseRunner.java') !== 0) throw new Error('setup');
    })().catch(e => { ready = null; throw e; });
  }

  async function execute(source) {
    await start();
    const name = source.match(/\bclass\s+([A-Za-z_]\w*)/)?.[1] || 'Main';
    const stamp = `${Date.now()}-${++run}`, dir = `/files/run-${stamp}/`, src = `/str/${name}.java`, outFile = `/files/out-${stamp}.txt`;
    cheerpOSAddStringFile(src, source);
    const code = await cheerpjRunMain('CourseRunner', '/files/', src, dir, name, outFile);
    const blob = await cjFileBlob(outFile);
    // Drop the wrapper's own frames from stack traces.
    const text = (await blob.text()).replace(/^\tat (jdk\.internal\.reflect|java\.lang\.reflect|CourseRunner)\..*\n/gm, '');
    return code === 0 ? { ok: true, output: text } : { ok: false, output: text.replaceAll('/str/', '').trim() };
  }

  return { start, execute };
})();
