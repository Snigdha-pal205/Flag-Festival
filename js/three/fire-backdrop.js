/* A living ember gradient, drawn behind the opening's character and globe. */
(function (FF) {
  'use strict';
  const T = THREE, F3 = FF.three;
  F3.fireBackdrop = function (world) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const uniforms = { intensity: { value: 1 }, time: { value: performance.now() / 1000 }, aspect: { value: FF.VW / 720 } };
    const material = F3.ownMat(new T.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: `varying vec2 uvScreen;
        void main() { uvScreen = uv; gl_Position = vec4(position.xy, .9999, 1.); }`,
      fragmentShader: `precision highp float;
        varying vec2 uvScreen;
        uniform float time;
        uniform float aspect;
        uniform float intensity;
        float glow(vec2 p, vec2 centre, vec2 radius) {
          vec2 d = (p - centre) / radius; return exp(-dot(d, d));
        }
        void main() {
          vec2 p = uvScreen;
          float t = time * .22;
          float drift = sin(p.y * 4.5 - t) * .065 + sin(p.y * 8. + t * .7) * .025;
          vec2 flow = p + vec2(drift, sin(p.x * 4. + t * .6) * .035);
          vec3 colour = mix(vec3(.105, .018, .055), vec3(.28, .027, .075), 1. - p.y);
          float red = glow(flow, vec2(.21 + sin(t * .62) * .12, -.08), vec2(.51, .91));
          float coral = glow(flow, vec2(.81 + sin(t * .48 + 2.) * .13, .13), vec2(.45, .69));
          float gold = glow(flow, vec2(.49 + sin(t * .75) * .12, -.21), vec2(.30, .77));
          colour += red * vec3(.37, .024, .025) + coral * vec3(.31, .045, .014);
          colour += gold * vec3(.28, .092, .012);
          // Broad, soft flame tongues rise and bend through the red gradient.
          float bend = .5 + .5 * sin(flow.x * 13. + sin(flow.y * 5. - t) * 1.6 + t * .55);
          float flame = pow(bend, 4.) * pow(1. - p.y, 2.2);
          colour += flame * vec3(.11, .027, .006);
          // Sparse embers with soft halos; no flashes or rapid flickering.
          for (int i = 0; i < 14; i++) {
            float seed = float(i);
            float cycle = fract(time * (.021 + fract(seed * .371) * .017) + fract(seed * .618));
            float x = fract(seed * .7549 + .09) + sin(cycle * 5. + seed) * .025;
            vec2 d = (p - vec2(x, cycle * 1.16 - .08)) * vec2(aspect, 1.);
            float fade = smoothstep(0., .13, cycle) * (1. - smoothstep(.72, 1., cycle));
            colour += vec3(1., .36, .10) * fade *
              (exp(-dot(d, d) * 190000.) * .65 + exp(-dot(d, d) * 8500.) * .07);
          }
          float vignette = smoothstep(.15, .85, length((p - .5) * vec2(.9, .75)));
          colour *= 1. - vignette * .32;
          gl_FragColor = vec4(colour * intensity, 1.);
        }`
    }));
    const mesh = new T.Mesh(new T.PlaneGeometry(2, 2), material);
    mesh.name = 'Living flame gradient'; mesh.frustumCulled = false; mesh.renderOrder = -1000;
    world.scene.add(mesh);
    const media = () => { if (reduced.matches) uniforms.time.value = 12; };
    media();
    world.onUpdate(dt => {
      media();
      if (!reduced.matches) uniforms.time.value += dt;
      uniforms.aspect.value = FF.VW / 720;
    });
    return mesh;
  };
})(window.FF);
