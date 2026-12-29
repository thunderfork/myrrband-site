// The painting hand in the artwork behind the page: a slow stroke with the brush, down and up. The artwork is in 2 layers: the
// canvas without the hand, which stays in place, and the hand with the brush, which moves over it. When this cannot run, the
// photo stays. It rests together with the smoke (home.js)
(() => {
  const photo = art.firstElementChild, canvas = document.createElement('canvas'), gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return;
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'));
  // Places are in pixels of the artwork, 2800 x 1528. The brush moves along the edge of the canvas; the end of the arm stays
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform sampler2D back, hand; uniform vec2 size; uniform float move;
    const vec2 full = vec2(2800., 1528.);
    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size * full, from = p;
      for (int i = 0; i < 4; i++) from = p - move * (1. - smoothstep(1250., 2770., from.x)) * vec2(.34, 1.);
      vec4 top = texture2D(hand, from / full);
      gl_FragColor = vec4(texture2D(back, p / full).rgb * (1. - top.a) + top.rgb, 1.);
    }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = name => gl.getUniformLocation(program, name), size = at('size'), move = at('move');

  // 1 stroke is 16 seconds: 8.8 down, a rest, 5.6 up, a rest. 0 is the place of the hand in the photo
  const ease = t => t * t * (3 - 2 * t);
  const place = t => -140 + 216 * (t < 8.8 ? ease(t / 8.8) : t < 9.6 ? 1 : t < 15.2 ? 1 - ease((t - 9.6) / 5.6) : 0);
  let clock = 5.27, last = 0, lost = false; // it starts where the photo is, so that nothing jumps
  function draw(now) {
    if (lost) return;
    requestAnimationFrame(draw);
    if (now - last < 30) return;
    const w = Math.min(2000, Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2))), resized = canvas.width !== w;
    const stopped = resting() || wall.style.opacity === '0';
    if (!stopped) clock = (clock + Math.min(now - last, 100) / 1000) % 16;
    last = now;
    if (stopped && !resized) return;
    if (resized) { canvas.width = w; canvas.height = Math.round(w * 1528 / 2800); gl.viewport(0, 0, w, canvas.height); }
    gl.uniform2f(size, w, canvas.height);
    gl.uniform1f(move, place(clock));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  canvas.addEventListener('webglcontextlost', () => { lost = true; canvas.remove(); photo.style.visibility = ''; });

  const load = file => new Promise((done, fail) => { const i = new Image(); i.onload = () => done(i); i.onerror = fail; i.src = file; });
  async function start() {
    const layers = await Promise.all([load(wall.dataset.back), load(wall.dataset.hand)]);
    if (lost) return; // the photo stays
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    layers.forEach((layer, n) => {
      gl.activeTexture(gl.TEXTURE0 + n);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer);
      gl.uniform1i(at(n ? 'hand' : 'back'), n);
    });
    art.append(canvas);
    photo.style.visibility = 'hidden';
    pause.hidden = calm.matches;
    requestAnimationFrame(draw);
  }
  // After the rest of the page; a layer that does not arrive is asked for again, with a growing pause
  const attempt = wait => start().catch(() => setTimeout(attempt, wait, Math.min(wait * 2, 60000)));
  if (document.readyState === 'complete') attempt(2000); else addEventListener('load', () => attempt(2000));
})();
