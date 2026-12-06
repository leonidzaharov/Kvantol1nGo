import { fragmentShader, vertexShader } from "./glass-shaders";

export type GlassScene = {
  setHeadline: (lines: readonly string[], index: number) => void;
  setPaused: (paused: boolean) => void;
  dispose: () => void;
};

export function createGlassScene(
  canvas: HTMLCanvasElement,
  initialLines: readonly string[],
  onUnavailable: () => void,
): GlassScene {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "low-power" });
  if (!gl) throw new Error("WebGL2 unavailable");
  const shaders: WebGLShader[] = [];
  const program = gl.createProgram();
  const buffer = gl.createBuffer();
  const texture = gl.createTexture();
  const release = () => {
    shaders.forEach(shader => gl.deleteShader(shader));
    gl.deleteBuffer(buffer);
    gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };
  if (!program || !buffer || !texture) { release(); throw new Error("WebGL allocation failed"); }
  try {
    for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentShader]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error("Shader allocation failed");
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error("Shader compilation failed");
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error("Shader linking failed");
  } catch (error) {
    release();
    throw error;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, "aPosition");
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.uniform1i(gl.getUniformLocation(program, "uBackdrop"), 0);
  const rotationUniform = gl.getUniformLocation(program, "uRotation");
  const aspectUniform = gl.getUniformLocation(program, "uAspect");
  const backdrop = document.createElement("canvas");
  const context = backdrop.getContext("2d");
  if (!context) { release(); throw new Error("Canvas unavailable"); }
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let lines = initialLines;
  let rotationX = -0.42;
  let rotationY = 0.62;
  let targetY = rotationY;
  let paused = false;
  let visible = true;
  let disposed = false;
  let frame = 0;
  let lastTime = 0;
  let pointer: { id: number; x: number; y: number } | null = null;

  function draw() {
    if (disposed || gl!.isContextLost()) return;
    gl!.uniform2f(rotationUniform, rotationX, rotationY);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  function tick(time: number) {
    frame = 0;
    if (lastTime && time - lastTime < 1000 / 60) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
    lastTime = time;
    if (!pointer) {
      targetY += delta * 0.12;
      rotationY += (targetY - rotationY) * (1 - Math.exp(-delta * 9));
    }
    draw();
    if (!disposed && !paused && !motion.matches && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
    if (disposed || !visible || document.hidden) return;
    draw();
    if (!paused && !motion.matches) frame = requestAnimationFrame(tick);
  }
  function layout() {
    if (disposed) return;
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    // At most one million pixels. One RGBA texture, no offscreen render targets.
    const scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1_000_000 / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    backdrop.width = canvas.width;
    backdrop.height = canvas.height;
    context!.setTransform(scale, 0, 0, scale, 0, 0);
    context!.fillStyle = "#080808";
    context!.fillRect(0, 0, width, height);
    const style = getComputedStyle(canvas);
    const font = style.fontFamily;
    let size = Math.min(height * 0.20, width * 0.16, height * 0.78 / (lines.length * 1.12));
    context!.font = `${style.fontWeight} ${size}px ${font}`;
    const widest = Math.max(...lines.map(line => context!.measureText(line).width));
    size *= Math.min(1, width * 0.86 / widest);
    context!.font = `${style.fontWeight} ${size}px ${font}`;
    context!.fillStyle = "#eeeeee";
    context!.textAlign = "center";
    context!.textBaseline = "middle";
    const lineHeight = lines.length > 2 ? Math.max(size * 1.12, height * 0.22) : size * 1.12;
    lines.forEach((line, index) => context!.fillText(line, width * 0.50, height * 0.49 + (index - (lines.length - 1) / 2) * lineHeight));
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform1f(aspectUniform, width / height);
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, backdrop);
    sync();
  }
  function pointerDown(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  }
  function pointerMove(event: PointerEvent) {
    if (!pointer || pointer.id !== event.pointerId) return;
    rotationY += (event.clientX - pointer.x) * 0.008;
    rotationX += (event.clientY - pointer.y) * 0.008;
    targetY = rotationY;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    draw();
  }
  function pointerEnd(event: PointerEvent) {
    if (pointer?.id !== event.pointerId) return;
    pointer = null;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  }
  function contextLost(event: Event) {
    event.preventDefault();
    dispose();
    onUnavailable();
  }
  const resize = new ResizeObserver(layout);
  const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    intersection.disconnect();
    document.removeEventListener("visibilitychange", sync);
    document.fonts.removeEventListener("loadingdone", layout);
    motion.removeEventListener("change", sync);
    canvas.removeEventListener("pointerdown", pointerDown);
    canvas.removeEventListener("pointermove", pointerMove);
    canvas.removeEventListener("pointerup", pointerEnd);
    canvas.removeEventListener("pointercancel", pointerEnd);
    canvas.removeEventListener("lostpointercapture", pointerEnd);
    canvas.removeEventListener("webglcontextlost", contextLost);
    if (pointer && canvas.hasPointerCapture(pointer.id)) canvas.releasePointerCapture(pointer.id);
    pointer = null;
    release();
    gl!.getExtension("WEBGL_lose_context")?.loseContext();
  }
  canvas.addEventListener("pointerdown", pointerDown);
  canvas.addEventListener("pointermove", pointerMove);
  canvas.addEventListener("pointerup", pointerEnd);
  canvas.addEventListener("pointercancel", pointerEnd);
  canvas.addEventListener("lostpointercapture", pointerEnd);
  canvas.addEventListener("webglcontextlost", contextLost);
  document.addEventListener("visibilitychange", sync);
  document.fonts.addEventListener("loadingdone", layout);
  motion.addEventListener("change", sync);
  resize.observe(canvas);
  intersection.observe(canvas);
  try {
    layout();
  } catch (error) {
    dispose();
    throw error;
  }
  return {
    setHeadline(nextLines, index) {
      lines = nextLines;
      targetY = 0.62 + index * Math.PI / 2;
      if (paused || motion.matches) rotationY = targetY;
      layout();
    },
    setPaused(value) { paused = value; sync(); },
    dispose,
  };
}
