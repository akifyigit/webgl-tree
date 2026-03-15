// grab the canvas and get the webgl context from it
const canvas = document.getElementById("glCanvas");
const gl = canvas.getContext("webgl");

// two shaders — vertex moves points to screen, fragment colors pixels
const vsSource = `
  attribute vec3 a_position;
  attribute vec3 a_color;
  uniform mat4 u_mvp;
  varying vec3 v_color;
  void main() {
    gl_Position = u_mvp * vec4(a_position, 1.0);
    v_color = a_color;
  }
`;
const fsSource = `
  precision mediump float;
  varying vec3 v_color;
  void main() {
    gl_FragColor = vec4(v_color, 1.0);
  }
`;

// compile both shaders and link them into one gpu program
function createShader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return s;
}
const program = gl.createProgram();
gl.attachShader(program, createShader(gl.VERTEX_SHADER, vsSource));
gl.attachShader(program, createShader(gl.FRAGMENT_SHADER, fsSource));
gl.linkProgram(program);
gl.useProgram(program);

// two arrays to hold all triangle corners and their colors
const pos = [],
  col = [];

// push one triangle into the arrays
function tri(p0, p1, p2, color) {
  for (const p of [p0, p1, p2]) {
    pos.push(...p);
    col.push(...color);
  }
}

// make a cone by placing triangles around a circle all meeting at the tip
function cone(baseY, tipY, radius, color, segments = 16) {
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2,
      a1 = ((i + 1) / segments) * Math.PI * 2;
    const x0 = Math.cos(a0) * radius,
      z0 = Math.sin(a0) * radius;
    const x1 = Math.cos(a1) * radius,
      z1 = Math.sin(a1) * radius;
    tri([x0, baseY, z0], [x1, baseY, z1], [0, tipY, 0], color);
  }
}

// make a cylinder by placing rectangles (2 triangles each) around a circle
function cylinder(y0, y1, radius, color, segments = 12) {
  for (let i = 0; i < segments; i++) {
    const a0 = (i / segments) * Math.PI * 2,
      a1 = ((i + 1) / segments) * Math.PI * 2;
    const x0 = Math.cos(a0) * radius,
      z0 = Math.sin(a0) * radius;
    const x1 = Math.cos(a1) * radius,
      z1 = Math.sin(a1) * radius;
    tri([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], color);
    tri([x0, y0, z0], [x1, y1, z1], [x0, y1, z0], color);
  }
}

// star is just two 5-sided cones back to back
function star(y) {
  const c = [1.0, 0.92, 0.2];
  cone(y, y + 0.18, 0.1, c, 5);
  cone(y + 0.08, y - 0.1, 0.1, c, 5);
}

// build the tree — y goes up, 0 is center
cylinder(-1.0, -0.35, 0.09, [0.45, 0.24, 0.08]); // trunk
cone(-0.6, 0.05, 0.55, [0.12, 0.5, 0.12]); // bottom layer
cone(-0.2, 0.4, 0.42, [0.13, 0.56, 0.13]); // middle layer
cone(0.2, 0.78, 0.28, [0.15, 0.63, 0.15]); // top layer
star(0.78); // star on top

// copy both arrays to the gpu as buffers so the shaders can read them
function makeBuffer(data, attrib, size) {
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, attrib);
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
}
makeBuffer(pos, "a_position", 3);
makeBuffer(col, "a_color", 3);

// matrix helpers — multiply, rotate around y, perspective, translate
function mul(a, b) {
  const o = new Float32Array(16);
  for (let r = 0; r < 4; r++)
    for (let c = 0; c < 4; c++)
      for (let k = 0; k < 4; k++) o[r + c * 4] += a[r + k * 4] * b[k + c * 4];
  return o;
}
function rotY(t) {
  const c = Math.cos(t),
    s = Math.sin(t);
  return new Float32Array([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1]);
}
function perspective(fov, asp, n, f) {
  const t = 1 / Math.tan(fov / 2),
    d = n - f;
  return new Float32Array([
    t / asp,
    0,
    0,
    0,
    0,
    t,
    0,
    0,
    0,
    0,
    (f + n) / d,
    -1,
    0,
    0,
    (2 * f * n) / d,
    0,
  ]);
}
function translate(tx, ty, tz) {
  return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, tx, ty, tz, 1]);
}

// build the mvp: rotate the tree a bit, push it back, add perspective
const uMVP = gl.getUniformLocation(program, "u_mvp");
const model = rotY(0.5);
const view = translate(0, 0.05, -3.2);
const proj = perspective(Math.PI / 3.5, 1, 0.1, 100);

// clear the canvas and draw everything in one call
gl.clearColor(0.04, 0.04, 0.1, 1.0);
gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
gl.enable(gl.DEPTH_TEST);
gl.uniformMatrix4fv(uMVP, false, mul(proj, mul(view, model)));
gl.drawArrays(gl.TRIANGLES, 0, pos.length / 3);
