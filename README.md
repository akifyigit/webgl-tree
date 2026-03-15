# WebGL Christmas Tree

## What I Did

For this lab I built a 3D Christmas tree using WebGL from scratch. I had no prior WebGL experience so I spent a few days reading through [webglfundamentals.org](https://webglfundamentals.org) before writing any code. The site walks through the WebGL pipeline step by step and I used it as my main reference throughout.

## What I Learned

### The WebGL Pipeline

The first thing I read about was how WebGL actually works. Unlike regular canvas drawing where you just say "draw a rectangle here", WebGL makes you set up the whole pipeline yourself. I learned that everything on screen is made of triangles(not everything but as said on webglfundamentals site "The majority of this site draws everything with triangles. This is arguably the normal thing that 99% of WebGL programs do") and the GPU processes them in two stages.

**Vertex shader** — runs once per corner of every triangle. Its job is to take a 3D coordinate and output where it should land on the 2D screen.

**Fragment shader** — runs once per pixel. Its job is just to say what color that pixel should be.

I wrote both shaders as strings in JavaScript and compiled them at runtime, which felt strange at first but made sense once I read about how the GPU works.

```glsl
// vertex shader — I multiply the position by the MVP matrix to place it on screen
void main() {
  gl_Position = u_mvp * vec4(a_position, 1.0);
  v_color = a_color;
}

// fragment shader — I just pass the color through
void main() {
  gl_FragColor = vec4(v_color, 1.0);
}
```

### Attributes, Uniforms and Varyings

From webglfundamentals I learned the difference between the three types of shader inputs:

- `attribute` — data that is different per vertex, like position and color
- `uniform` — data that is the same for every vertex in a draw call, like the camera matrix
- `varying` — a value passed from the vertex shader to the fragment shader, automatically blended across the triangle

### Buffers

I learned that JavaScript arrays live in CPU memory and the GPU cannot read them directly. I had to create a buffer on the GPU with `gl.createBuffer()`, copy the data into it with `gl.bufferData()`, and then tell WebGL how to read it with `gl.vertexAttribPointer()`. This was the part that confused me the most at first but it clicked once I understood it is just moving data from one place to another.

### The MVP Matrix

This was the most important concept I picked up. To go from a 3D position to a pixel on screen you multiply by three matrices combined into one:

- **Model** — rotates or moves the object itself
- **View** — positions the camera
- **Projection** — adds perspective so far things look smaller

I wrote the matrix math by hand (multiply, rotate around Y, perspective, translate) because I wanted to understand what was actually being sent to the shader rather than just using a library.

### Depth Testing

I learned that without `gl.enable(gl.DEPTH_TEST)` WebGL just draws triangles in order, so the last one always appears on top even if it is behind something else. Enabling depth testing makes the GPU track which triangle is closest and hide the ones behind it.

## What I Built

I built a 3D Christmas tree made entirely of triangles. The tree has:

- A **cylindrical trunk** built by placing rectangles around a circle
- **Three cone layers** for the tree, each one smaller as they go up, built by placing triangles around a circle all meeting at a tip point
- A **star on top** made of two small 5-sided cones back to back

I stored all triangle corners in a flat `pos` array and all colors in a `col` array, then uploaded both to the GPU as buffers. I used a fixed `rotY(0.5)` rotation in the model matrix so the tree is viewed from a slight angle and looks 3D without needing to spin.

```javascript
// I build the tree by calling helpers that push triangles into pos[] and col[]
cylinder(-1.0, -0.35, 0.09, [0.45, 0.24, 0.08]); // trunk
cone(-0.6, 0.05, 0.55, [0.12, 0.5, 0.12]); // bottom layer
cone(-0.2, 0.4, 0.42, [0.13, 0.56, 0.13]); // middle layer
cone(0.2, 0.78, 0.28, [0.15, 0.63, 0.15]); // top layer
star(0.78); // star on top

// then I combine model + view + projection into one matrix and draw everything in one call
gl.uniformMatrix4fv(uMVP, false, mul(proj, mul(view, model)));
gl.drawArrays(gl.TRIANGLES, 0, pos.length / 3);
```

---

## References

- [WebGL Fundamentals](https://webglfundamentals.org) — main resource I used to understand the pipeline, shaders and buffers
