// The 3D shape in the hero: a slowly morphing, iridescent form with a wireframe
// shell and a field of particles. It follows the mouse, drifts away as you scroll,
// and pauses whenever it isn't on screen. Uses three.js, loaded only on the home page.

const NOISE = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

const VERT = /* glsl */`
uniform float uTime; uniform vec2 uMouse; uniform float uMorph;
varying vec3 vNormalV; varying vec3 vView; varying float vNoise; varying vec3 vWorldNormal;
${NOISE}
float field(vec3 p){
  float n = snoise(p * 0.85 + vec3(uTime * 0.16, uTime * 0.11, 0.0));
  float n2 = snoise(p * 2.0 - uTime * 0.25) * 0.035;
  float pull = dot(normalize(p), normalize(vec3(uMouse, 1.2))) * 0.1;
  return (n * 0.22 + n2) * uMorph + pull;
}
vec3 displaced(vec3 p){ return p + normalize(p) * field(p); }
void main(){
  vec3 n = normalize(position);
  vec3 t = normalize(cross(n, abs(n.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
  vec3 b = cross(n, t);
  float e = 0.01;
  vec3 p0 = displaced(position);
  vec3 p1 = displaced(position + t * e);
  vec3 p2 = displaced(position + b * e);
  vec3 dn = normalize(cross(p1 - p0, p2 - p0));
  vNoise = snoise(position * 0.85 + vec3(uTime * 0.16, uTime * 0.11, 0.0));
  vWorldNormal = normalize(mat3(modelMatrix) * dn);
  vNormalV = normalize(normalMatrix * dn);
  vec4 mv = modelViewMatrix * vec4(p0, 1.0);
  vView = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */`
uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform vec3 uC; uniform float uLight;
varying vec3 vNormalV; varying vec3 vView; varying float vNoise; varying vec3 vWorldNormal;
void main(){
  vec3 N = normalize(vNormalV);
  vec3 V = normalize(-vView);
  float facing = max(dot(N, V), 0.0);
  float fres = pow(1.0 - facing, 3.0);
  // Brand colours flowing over the surface, with a hint of iridescence at the edges.
  vec3 brand = mix(uB, uA, smoothstep(-0.35, 0.85, vWorldNormal.y * 0.8 + vNoise * 0.6));
  brand = mix(brand, uC, smoothstep(0.3, 1.0, -vWorldNormal.x + vNoise * 0.3) * 0.5);
  vec3 irid = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + vNoise * 0.6 + facing));
  vec3 rim = mix(brand, irid, 0.25);
  // Studio lighting: a soft key light, a cool fill and a crisp highlight.
  vec3 L = normalize(vec3(-0.5, 0.75, 0.6));
  float diff = max(dot(N, L), 0.0);
  float spec = pow(max(dot(N, normalize(L + V)), 0.0), 120.0);
  float spec2 = pow(max(dot(N, normalize(normalize(vec3(0.8, -0.2, 0.5)) + V)), 0.0), 40.0) * 0.3;
  vec3 dark = mix(vec3(0.02, 0.02, 0.035), vec3(0.16, 0.16, 0.2), uLight);
  vec3 c = mix(dark, brand, 0.18 + diff * 0.45) + rim * fres * 1.25 + vec3(spec * 1.1 + spec2);
  gl_FragColor = vec4(c, 1.0);
}`;

function webglOK() {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
}

export async function startHero(container, { reduced = false, light = false } = {}) {
  if (!webglOK()) return null;
  const THREE = await import('../lib/three.module.min.js?v=5');
  const mobile = matchMedia('(max-width: 760px)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 7);

  const group = new THREE.Group();
  scene.add(group);

  const uniforms = {
    uTime: { value: 0 }, uMouse: { value: new THREE.Vector2() }, uMorph: { value: 1 },
    uA: { value: new THREE.Color('#FEC544') }, uB: { value: new THREE.Color('#2F35C8') }, uC: { value: new THREE.Color('#19C3B4') },
    uLight: { value: light ? 1 : 0 }
  };
  const blob = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.35, mobile ? 48 : 96),
    new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms })
  );
  group.add(blob);

  const wireMat = new THREE.MeshBasicMaterial({ color: light ? 0x000000 : 0xffffff, wireframe: true, transparent: true, opacity: light ? 0.08 : 0.07 });
  const wire = new THREE.Mesh(new THREE.IcosahedronGeometry(2.05, 2), wireMat);
  group.add(wire);

  const ringMat = new THREE.MeshBasicMaterial({ color: 0xFEC544, transparent: true, opacity: 0.55 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.006, 8, 200), ringMat);
  ring.rotation.set(1.2, 0.3, 0);
  group.add(ring);

  const count = mobile ? 500 : 1100;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 3 + Math.random() * 5;
    const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
    pos.set([r * Math.sin(ph) * Math.cos(th), r * Math.sin(ph) * Math.sin(th), r * Math.cos(ph) - 2], i * 3);
  }
  const ptsGeo = new THREE.BufferGeometry();
  ptsGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const ptsMat = new THREE.PointsMaterial({ color: light ? 0x111111 : 0xffffff, size: 0.018, transparent: true, opacity: 0.55, sizeAttenuation: true });
  const points = new THREE.Points(ptsGeo, ptsMat);
  scene.add(points);

  // Layout: shape on the right on wide screens, centred higher up on phones.
  let baseX = 0, baseY = 0, baseScale = 1;
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const wide = w > 760;
    baseX = wide ? Math.min(2.4, (w / h) * 1.2) : 0.2;
    baseY = wide ? 0.55 : 0.95;
    baseScale = wide ? 0.82 : 0.66;
  };
  resize();
  new ResizeObserver(resize).observe(container);

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => {
    mouse.tx = (e.clientX / innerWidth) * 2 - 1;
    mouse.ty = -((e.clientY / innerHeight) * 2 - 1);
  }, { passive: true });

  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible && !running) loop(); }).observe(container);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !running) loop(); });

  const clock = new THREE.Clock();
  let running = false;
  function frame() {
    const t = clock.getElapsedTime();
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    const sc = Math.min(1, scrollY / Math.max(1, container.clientHeight));
    uniforms.uTime.value = t;
    uniforms.uMouse.value.set(mouse.x, mouse.y);
    uniforms.uMorph.value = 1 + sc * 0.8;
    group.position.set(baseX + mouse.x * 0.25, baseY + mouse.y * 0.2 + sc * 1.6, 0);
    group.scale.setScalar(baseScale * (1 - sc * 0.25));
    blob.rotation.set(t * 0.08 + mouse.y * 0.4, t * 0.12 + mouse.x * 0.5, 0);
    wire.rotation.set(-t * 0.05, -t * 0.07 + sc, 0);
    ring.rotation.z = t * 0.15;
    points.rotation.y = t * 0.015 + mouse.x * 0.05;
    camera.position.x = mouse.x * 0.15; camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
  }
  function loop() {
    if (!visible || document.hidden) { running = false; return; }
    running = true;
    frame();
    if (!reduced) requestAnimationFrame(loop); else running = false;
  }
  loop();

  return {
    setTheme(isLight) {
      uniforms.uLight.value = isLight ? 1 : 0;
      wireMat.color.set(isLight ? 0x000000 : 0xffffff);
      ptsMat.color.set(isLight ? 0x111111 : 0xffffff);
      if (reduced) frame();
    }
  };
}
