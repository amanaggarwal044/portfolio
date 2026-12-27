// A 3D object drawn with WebGL. It is always moving, and can morph between shapes.
export const SHAPES = { blobs: 0, window: 1, container: 2, chain: 3 };

const vertex = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

const fragment = `
precision highp float;
uniform vec2 size, mouse, centre;
uniform float time, blend, zoom, spin;
uniform int from, to;
uniform vec3 colorA, colorB;

float smin(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.) / k;
  return min(a, b) - h * h * k * .25;
}
float box(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b + r;
  return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r;
}
float torus(vec3 p, vec2 t) { return length(vec2(length(p.xy) - t.x, p.z)) - t.y; }

float blobs(vec3 p) {
  float d = length(p - vec3(mouse * vec2(1.5, .9), .3)) - .42;
  for (int i = 0; i < 5; i++) {
    float f = float(i);
    vec3 c = vec3(sin(time * .5 + f * 2.1) * 1.55, cos(time * .43 + f * 1.7) * .85, sin(time * .37 + f) * .5);
    d = smin(d, length(p - c) - (.38 + .09 * mod(f * 2., 3.)), .55);
  }
  return d;
}
float browser(vec3 p) {
  float d = box(p, vec3(1.45, 1., .16), .13);
  d = max(d, -box(p - vec3(0., -.17, .2), vec3(1.3, .68, .12), .06));
  d = min(d, box(p - vec3(-.62, -.17, .1), vec3(.5, .5, .1), .08));
  d = min(d, box(p - vec3(.6, .13, .1), vec3(.55, .1, .08), .07));
  d = min(d, box(p - vec3(.45, -.2, .1), vec3(.4, .1, .08), .07));
  for (int i = 0; i < 3; i++) d = min(d, length(p - vec3(-1.22 + float(i) * .2, .76, .15)) - .07);
  return d;
}
float container(vec3 p) {
  float d = box(p, vec3(1.45, .75, .7), .05);
  float ribs = smoothstep(-.35, .35, sin(p.x * 17.)) * .06;
  float inside = step(abs(p.x), 1.32) * step(abs(p.y), .62);
  return (d + ribs * inside) * .75;
}
float chain(vec3 p) {
  float a = sin(time * .8) * .25;
  float d = torus(p - vec3(-1.05, a * .4, 0.), vec2(.62, .19));
  d = min(d, torus((p - vec3(0., -a * .4, 0.)).xzy, vec2(.62, .19)));
  return min(d, torus(p - vec3(1.05, a * .4, 0.), vec2(.62, .19)));
}
float shape(int s, vec3 p) {
  if (s == 0) return blobs(p);
  if (s == 1) return browser(p);
  if (s == 2) return container(p);
  return chain(p);
}
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

float map(vec3 p) {
  if (from != 0) {
    p.yz *= turn(-.35 + mouse.y * .35 + sin(time * .6) * .1);
    p.xz *= turn(.5 * sin(time * .5) + mouse.x * .5 + spin);
  }
  if (blend <= 0.) return shape(from, p);
  if (blend >= 1.) return shape(to, p);
  float swell = sin(blend * 3.1416) * .1;
  return mix(shape(from, p), shape(to, p), blend) * .8 - swell;
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2. - size) / min(size.y * 1.25, size.x * 1.05) - centre;
  vec3 eye = vec3(0., 0., 5.);
  vec3 ray = normalize(vec3(uv * zoom, -2.6));
  float t = 2.5, near = 9., d = 0.;
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    d = map(eye + ray * t);
    near = min(near, d / t);
    if (d < .002 * t) { hit = true; break; }
    t += d;
    if (t > 8.) break;
  }
  float pixel = zoom / min(size.y, size.x);
  if (!hit) {
    float edge = 1. - smoothstep(0., pixel, near - .002);
    if (edge <= 0.) { gl_FragColor = vec4(0.); return; }
    gl_FragColor = vec4(colorB * edge, edge) * .8;
    return;
  }
  vec3 p = eye + ray * t;
  vec2 e = vec2(.004, -.004);
  vec3 n = normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx));
  float light = dot(n, normalize(vec3(-.5, .8, .6))) * .5 + .5;
  float rim = pow(1. - max(dot(n, -ray), 0.), 2.5);
  vec3 h = normalize(normalize(vec3(-.4, .7, .8)) - ray);
  float shine = smoothstep(.965, .985, dot(n, h));
  vec3 color = mix(colorB, colorA, smoothstep(.15, .85, light + n.x * .25));
  color = mix(color, colorB, rim * .6);
  color = mix(color, vec3(1.), shine * .85);
  gl_FragColor = vec4(color, 1.);
}`;

export function createObject(canvas) {
  const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('3D object unavailable', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, 'a');
  gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);

  const at = {};
  const names = ['size', 'mouse', 'centre', 'time', 'blend', 'zoom', 'spin', 'from', 'to', 'colorA', 'colorB'];
  for (const name of names) at[name] = gl.getUniformLocation(program, name);

  // Start sharp, and drop the resolution if this device can't keep up.
  let budget = 900000;
  let slow = 0;
  let last = 0;

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(budget / Math.max(1, w * h)));
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  return {
    resize,
    draw(now, o) {
      const gap = now - last;
      last = now;
      if (gap < 200) slow = gap > 24 ? slow + 1 : Math.max(0, slow - 0.5);
      if (slow > 12 && budget > 90000) {
        budget *= 0.55;
        slow = 0;
        resize();
      }
      gl.uniform2f(at.size, canvas.width, canvas.height);
      gl.uniform2f(at.mouse, o.mouse.x, o.mouse.y);
      gl.uniform2f(at.centre, o.centre[0], o.centre[1]);
      gl.uniform1f(at.time, o.time);
      gl.uniform1f(at.blend, o.blend ?? 0);
      gl.uniform1f(at.zoom, o.zoom ?? 1);
      gl.uniform1f(at.spin, o.spin ?? 0);
      gl.uniform1i(at.from, o.from);
      gl.uniform1i(at.to, o.to ?? o.from);
      gl.uniform3fv(at.colorA, o.colors[0]);
      gl.uniform3fv(at.colorB, o.colors[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
