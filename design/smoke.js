// The smoke: clouds of noise that bend and rise slowly, drawn small and scaled up. To save the battery, it moves in fewer
// steps on a phone, and it stops while the video plays. It also stops with the button in the footer
// and for people who turned off animations.
(() => {
  const canvas = document.getElementById('smoke'), gl = canvas.getContext('webgl', { antialias: false });
  if (!gl) return;
  const shader = (type, text) => { const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s); return s; };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
    precision highp float;
    uniform float size, time, scroll;
    float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
    }
    float cloud(vec2 p) {
      float v = 0., a = .5;
      for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.; a *= .5; }
      return v;
    }
    void main() {
      vec2 p = gl_FragCoord.xy / size * 2.6 + vec2(20., 40. - scroll);
      float t = time * .03;
      vec2 bend = vec2(cloud(p + vec2(t, -t)), cloud(p + vec2(5.2 - t, 1.3 - t * 1.4)));
      float s = cloud(p + 2.4 * bend + vec2(t * .6, -t * 1.6));
      s = smoothstep(.38, .85, s) * (.35 + bend.x);
      s /= 1. + s; // never so bright that text on it is hard to read
      vec3 c = max(vec3(.27, .254, .246) * s + (hash(gl_FragCoord.xy) - .5) / 200., 0.);
      gl_FragColor = vec4(c, max(c.r, max(c.g, c.b))); // clear where there is no smoke: the artwork is behind it
    }`));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = name => gl.getUniformLocation(program, name), size = at('size'), time = at('time'), scroll = at('scroll');
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = document.getElementById('pause'), step = matchMedia('(pointer: coarse)').matches ? 64 : 32;
  let last = -99, clock = 40, paused = false;
  pause.hidden = still.matches;
  still.addEventListener('change', () => pause.hidden = still.matches);
  pause.addEventListener('click', () => { paused = !paused; pause.textContent = paused ? 'Start smoke' : 'Pause smoke'; });
  function draw(now) {
    requestAnimationFrame(draw);
    if (now - last < step) return;
    const w = Math.round(canvas.clientWidth / 3), h = Math.round(canvas.clientHeight / 3);
    const resized = canvas.width !== w || canvas.height !== h;
    const stopped = still.matches || paused || document.querySelector('.video iframe');
    if (!stopped) clock += Math.min(now - last, 100) / 1000;
    last = now;
    if (stopped && !resized) return;
    if (resized) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const unit = Math.max(w, h);
    gl.uniform1f(size, unit);
    gl.uniform1f(time, clock);
    gl.uniform1f(scroll, scrollY / 3 / unit * .8);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(draw);
})();
