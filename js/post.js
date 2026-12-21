// 후처리: 블룸 + ACES 톤매핑 + 비네팅 + 환경 반사
const POST = { on: false };
const FinalShader = {
  uniforms: { tDiffuse: { value: null }, exposure: { value: 0.92 }, vig: { value: 0.28 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float exposure; uniform float vig; varying vec2 vUv;
    vec3 aces(vec3 x){ const float a=2.51,b=0.03,c=2.43,d=0.59,e=0.14; return clamp((x*(a*x+b))/(x*(c*x+d)+e),0.0,1.0); }
    void main(){
      vec4 t = texture2D(tDiffuse, vUv);
      vec3 col = aces(t.rgb * exposure);
      vec2 q = vUv - 0.5; col *= 1.0 - vig * dot(q, q) * 2.2;
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.25); // 약한 대비
      gl_FragColor = vec4(pow(col, vec3(1.0 / 2.2)), 1.0);
    }`,
};
function postInit(renderer, scene, camera) {
  POST.scene = scene; POST.cam = camera; POST.renderer = renderer;
  try {
    if (!THREE.EffectComposer || !THREE.UnrealBloomPass || /nopost/.test(location.search)) return;
    const size = renderer.getSize(new THREE.Vector2());
    const pr = renderer.getPixelRatio();
    const rt = new THREE.WebGLRenderTarget(size.x * pr, size.y * pr, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, encoding: THREE.LinearEncoding });
    POST.composer = new THREE.EffectComposer(renderer, rt);
    POST.composer.addPass(new THREE.RenderPass(scene, camera));
    POST.bloom = new THREE.UnrealBloomPass(new THREE.Vector2(size.x, size.y), 0.4, 0.6, 0.9);
    POST.composer.addPass(POST.bloom);
    const fin = new THREE.ShaderPass(FinalShader);
    POST.composer.addPass(fin);
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.outputEncoding = THREE.LinearEncoding;
    POST.on = true;
    POST.scene = scene; POST.cam = camera; POST.renderer = renderer;
  } catch (e) { console.warn('post fail', e); POST.on = false; }
}
function postResize(w, h) { if (POST.on) { POST.composer.setSize(w, h); POST.bloom.setSize(w, h); } }
function postRender() { if (POST.on) POST.composer.render(); else POST.renderer && POST.renderer.render(POST.scene, POST.cam); }

// 절차적 하늘에서 환경 반사맵 생성 (금속이 하늘/달빛을 비춤)
function postEnv(renderer, scene) {
  try {
    const pm = new THREE.PMREMGenerator(renderer);
    if (ART.skyTex) { scene.environment = pm.fromEquirectangular(ART.skyTex).texture; pm.dispose(); return; }
    const env = new THREE.Scene();
    const c = document.createElement('canvas'); c.width = 8; c.height = 256;
    const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#9fb4ff'); gr.addColorStop(0.5, '#6a6aa8'); gr.addColorStop(0.75, '#d98a8a'); gr.addColorStop(1, '#3a2f48');
    g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
    const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
    env.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide })));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff1d0 }));
    moon.position.set(-30, 25, -30); env.add(moon);
    scene.environment = pm.fromScene(env, 0.02).texture;
    pm.dispose();
  } catch (e) { console.warn('env fail', e); }
}
