import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const BASE_A = 8.89;
const EQUATORIAL_B = 11.275;
const canvas = document.getElementById('eye3dCanvas');
const wrapper = document.getElementById('eye3d-wrap');
const status = document.getElementById('pde-run-status');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(wrapper.clientWidth, wrapper.clientHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;
renderer.setClearColor(0, 0);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
const studio = new RoomEnvironment();
scene.environment = pmrem.fromScene(studio, 0.035).texture;
scene.environmentIntensity = 0.5;
studio.dispose();
pmrem.dispose();

const camera = new THREE.PerspectiveCamera(38, wrapper.clientWidth / wrapper.clientHeight, 0.001, 2);
const resetCameraTarget = new THREE.Vector3(-0.001, 0.0035, 0);
const resetCameraPosition = new THREE.Vector3();
function frameEye() {
  const aspect = Math.max(0.5, camera.aspect || 1);
  resetCameraPosition.set(resetCameraTarget.x, 0.006, Math.max(0.054, 0.055 / aspect));
}
frameEye();
camera.position.copy(resetCameraPosition);
const controls = new OrbitControls(camera, canvas);
controls.target.copy(resetCameraTarget);
controls.enableDamping = true;
controls.minDistance = 0.035;
controls.maxDistance = 0.15;
let cameraResetProgress = 1;
const resetCameraStart = new THREE.Vector3();
const resetTargetStart = new THREE.Vector3();

scene.add(new THREE.HemisphereLight(0xfff4ee, 0x845b65, 1.18));
const keyLight = new THREE.DirectionalLight(0xfff0e6, 1.75);
keyLight.position.set(-0.035, 0.046, 0.055);
scene.add(keyLight);
const fillLight = new THREE.DirectionalLight(0xf6e5ee, 0.6);
fillLight.position.set(0.045, -0.018, 0.025);
scene.add(fillLight);
const rimLight = new THREE.DirectionalLight(0xffddd0, 1.15);
rimLight.position.set(0.025, 0.025, -0.055);
scene.add(rimLight);

const displayGroup = new THREE.Group();
displayGroup.rotation.z = Math.PI / 2;
scene.add(displayGroup);
const fieldGroup = new THREE.Group();
fieldGroup.rotation.z = Math.PI / 2;
scene.add(fieldGroup);

const sceneTarget = new THREE.WebGLRenderTarget(1, 1, {
  format: THREE.RGBAFormat,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  depthBuffer: true,
  stencilBuffer: false
});
sceneTarget.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
sceneTarget.depthTexture.format = THREE.DepthFormat;

const postScene = new THREE.Scene();
const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
// Share the palette across the volume, slice, and their legend.
const concentrationStops = [
  [0, '#471016'],
  [0.30, '#932D40'],
  [0.63, '#EB6D6E'],
  [0.84, '#F6B6A8'],
  [1, '#EDE8D1']
];
const rgbGLSL = hex => 'vec3(' + new THREE.Color(hex).toArray().map(value => value.toFixed(6)).join(',') + ')';
const concentrationRamp = [
  'vec3 concentrationColor(float value) {',
  ...concentrationStops.slice(1).map(([position, hex], i) => {
    const [prevPosition, prevHex] = concentrationStops[i];
    return 'if (value <= ' + position.toFixed(2) + ') return mix(' + rgbGLSL(prevHex) + ',' +
      rgbGLSL(hex) + ', (value-' + prevPosition.toFixed(2) + ')/' + (position-prevPosition).toFixed(2) + ');';
  }),
  'return ' + rgbGLSL(concentrationStops.at(-1)[1]) + ';',
  '}'
].join('\n');
wrapper.closest('.viewport-card')?.style.setProperty(
  '--concentration-ramp',
  'linear-gradient(90deg, ' + concentrationStops.map(([position, color]) =>
    color + ' ' + Math.round(position * 100) + '%').join(', ') + ')'
);
const volumeMaterial = new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    sceneColor: { value: sceneTarget.texture },
    sceneDepth: { value: sceneTarget.depthTexture },
    fieldTexture: { value: null },
    domainMask: { value: null },
    gridSize: { value: new THREE.Vector2(1, 1) },
    projectionInverse: { value: camera.projectionMatrixInverse },
    cameraWorld: { value: camera.matrixWorld },
    fieldWorldInverse: { value: new THREE.Matrix4() },
    axes: { value: new THREE.Vector2(EQUATORIAL_B * 0.001, BASE_A * 0.001) },
    referenceConcentration: { value: 0.12 },
    logMinimum: { value: Math.log10(0.01) },
    logMaximum: { value: Math.log10(1000) },
    cloudOpacity: { value: 0.68 },
    displaySensitivity: { value: 1.0 },
    introductionOpacity: { value: 0.0 },
    halfEyeClip: { value: 1.0 },
    showContour: { value: 0.0 },
    renderCloud: { value: 1.0 },
    stepCount: { value: 104.0 }
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = vec4(position.xy, 0.0, 1.0);
    }
  `,
  fragmentShader: `
    precision highp float;
    varying vec2 vUv;
    uniform sampler2D sceneColor;
    uniform sampler2D sceneDepth;
    uniform sampler2D fieldTexture;
    uniform sampler2D domainMask;
    uniform vec2 gridSize;
    uniform mat4 projectionInverse;
    uniform mat4 cameraWorld;
    uniform mat4 fieldWorldInverse;
    uniform vec2 axes;
    uniform float referenceConcentration;
    uniform float logMinimum;
    uniform float logMaximum;
    uniform float cloudOpacity;
    uniform float displaySensitivity;
    uniform float introductionOpacity;
    uniform float halfEyeClip;
    uniform float showContour;
    uniform float renderCloud;
    uniform float stepCount;

    float maskedValue(vec2 index) {
      vec2 texelUv = (index + vec2(0.5)) / gridSize;
      if (texture2D(domainMask, texelUv).r < 0.5) return -1.0;
      return texture2D(fieldTexture, texelUv).r;
    }

    float concentrationAt(vec2 uv) {
      if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
      vec2 grid = uv * (gridSize - vec2(1.0));
      vec2 low = floor(grid);
      vec2 high = min(low + vec2(1.0), gridSize - vec2(1.0));
      vec2 f = fract(grid);
      float c00 = maskedValue(vec2(low.x, low.y));
      float c10 = maskedValue(vec2(high.x, low.y));
      float c01 = maskedValue(vec2(low.x, high.y));
      float c11 = maskedValue(vec2(high.x, high.y));
      vec4 weights = vec4((1.0-f.x)*(1.0-f.y), f.x*(1.0-f.y), (1.0-f.x)*f.y, f.x*f.y);
      vec4 valid = vec4(step(0.0,c00), step(0.0,c10), step(0.0,c01), step(0.0,c11));
      weights *= valid;
      float total = dot(weights, vec4(1.0));
      if (total <= 0.00001) return 0.0;
      return dot(weights, max(vec4(c00,c10,c01,c11), vec4(0.0))) / total;
    }

    ${concentrationRamp}

    void main() {
      vec4 baseColor = texture2D(sceneColor, vUv);
      vec2 ndc = vUv * 2.0 - 1.0;
      vec4 farView = projectionInverse * vec4(ndc, 1.0, 1.0);
      vec3 directionView = normalize(farView.xyz / farView.w);
      vec3 directionWorld = normalize(mat3(cameraWorld) * directionView);
      vec3 originLocal = (fieldWorldInverse * vec4(cameraWorld[3].xyz, 1.0)).xyz;
      vec3 directionLocal = normalize(mat3(fieldWorldInverse) * directionWorld);

      float opaqueDistance = 1.0e6;
      float depth = texture2D(sceneDepth, vUv).x;
      if (depth < 0.999999) {
        vec4 sceneView = projectionInverse * vec4(ndc, depth * 2.0 - 1.0, 1.0);
        opaqueDistance = length(sceneView.xyz / sceneView.w);
      }

      vec3 bMin = vec3(-axes.x, -axes.y, -axes.x);
      vec3 bMax = vec3( axes.x,  axes.y, mix(axes.x, 0.0, halfEyeClip));
      vec3 invDirection = 1.0 / directionLocal;
      vec3 ta = (bMin-originLocal)*invDirection;
      vec3 tb = (bMax-originLocal)*invDirection;
      vec3 tLow = min(ta,tb);
      vec3 tHigh = max(ta,tb);
      float startDistance = max(max(tLow.x,tLow.y),tLow.z);
      float endDistance = min(min(tHigh.x,tHigh.y),tHigh.z);
      startDistance = max(startDistance,0.0);
      endDistance = min(endDistance,opaqueDistance);

      vec4 accumulated = vec4(0.0);
      if (renderCloud > 0.5 && endDistance > startDistance && cloudOpacity > 0.001 && introductionOpacity > 0.001) {
        float ds = (endDistance-startDistance)/stepCount;
        float previousConcentration = 0.0;
        for (int stepIndex=0; stepIndex<128; stepIndex++) {
          if (float(stepIndex) >= stepCount || accumulated.a > 0.985) break;
          float distanceAlongRay = startDistance+(float(stepIndex)+0.5)*ds;
          vec3 point = originLocal+directionLocal*distanceAlongRay;
          float ellipse = (point.x*point.x+point.z*point.z)/(axes.x*axes.x)+(point.y*point.y)/(axes.y*axes.y);
          if (ellipse <= 1.0 && (halfEyeClip < 0.5 || point.z <= 0.000001)) {
            float radiusMm = length(point.xz)*1000.0;
            float axialMm = point.y*1000.0;
            vec2 fieldUv = vec2(radiusMm/(axes.x*1000.0),(axialMm+axes.y*1000.0)/(2.0*axes.y*1000.0));
            float concentration = concentrationAt(fieldUv);
            if (concentration > 0.0) {
              float normalized = clamp((log(concentration)/log(10.0)-logMinimum)/(logMaximum-logMinimum),0.0,1.0);
              float opticalDensity = (0.002+0.083*pow(normalized,1.15))*displaySensitivity*cloudOpacity*introductionOpacity;
              float alpha = 1.0-exp(-opticalDensity*ds/0.00022);
              vec3 sampleColor = concentrationColor(normalized);
              if (showContour > 0.5 && previousConcentration < referenceConcentration && concentration >= referenceConcentration) {
                sampleColor = mix(sampleColor,vec3(0.72,0.98,0.92),0.88);
                alpha = max(alpha,0.24*cloudOpacity*introductionOpacity);
              }
              accumulated.rgb += (1.0-accumulated.a)*sampleColor*alpha;
              accumulated.a += (1.0-accumulated.a)*alpha;
            }
            previousConcentration = concentration;
          }
        }
      }
      float finalAlpha = accumulated.a+(1.0-accumulated.a)*baseColor.a;
      vec3 finalColor = accumulated.rgb+(1.0-accumulated.a)*baseColor.rgb;
      gl_FragColor = vec4(finalColor/max(finalAlpha,0.00001), finalAlpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb *= finalAlpha;
    }
  `
});
const postQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), volumeMaterial);
postScene.add(postQuad);

const sliceMaterial = new THREE.ShaderMaterial({
  transparent: true,
  depthTest: true,
  depthWrite: false,
  side: THREE.DoubleSide,
  uniforms: {
    fieldTexture: { value: null },
    domainMask: { value: null },
    gridSize: { value: new THREE.Vector2(1,1) },
    axes: { value: new THREE.Vector2(EQUATORIAL_B*0.001,BASE_A*0.001) },
    referenceConcentration: { value: 0.12 },
    logMinimum: { value: Math.log10(0.01) },
    logMaximum: { value: Math.log10(1000) },
    sliceOpacity: { value: 0.82 },
    displaySensitivity: { value: 1.0 },
    showContour: { value: 0.0 },
    introductionOpacity: { value: 0.0 }
  },
  vertexShader: `varying vec3 vLocal; void main(){ vLocal=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    precision highp float;
    varying vec3 vLocal;
    uniform sampler2D fieldTexture;
    uniform sampler2D domainMask;
    uniform vec2 gridSize;
    uniform vec2 axes;
    uniform float referenceConcentration;
    uniform float logMinimum;
    uniform float logMaximum;
    uniform float sliceOpacity;
    uniform float displaySensitivity;
    uniform float showContour;
    uniform float introductionOpacity;
    float maskedValue(vec2 index){vec2 uv=(index+vec2(0.5))/gridSize;if(texture2D(domainMask,uv).r<0.5)return -1.0;return texture2D(fieldTexture,uv).r;}
    float concentrationAt(vec2 uv){
      if(uv.x<0.0||uv.x>1.0||uv.y<0.0||uv.y>1.0)return 0.0;
      vec2 g=uv*(gridSize-vec2(1.0));vec2 lo=floor(g);vec2 hi=min(lo+vec2(1.0),gridSize-vec2(1.0));vec2 f=fract(g);
      float c00=maskedValue(vec2(lo.x,lo.y));float c10=maskedValue(vec2(hi.x,lo.y));float c01=maskedValue(vec2(lo.x,hi.y));float c11=maskedValue(vec2(hi.x,hi.y));
      vec4 w=vec4((1.0-f.x)*(1.0-f.y),f.x*(1.0-f.y),(1.0-f.x)*f.y,f.x*f.y)*vec4(step(0.0,c00),step(0.0,c10),step(0.0,c01),step(0.0,c11));
      float total=dot(w,vec4(1.0));if(total<=0.00001)return 0.0;return dot(w,max(vec4(c00,c10,c01,c11),vec4(0.0)))/total;
    }
    ${concentrationRamp}
    void main(){
      float radius=abs(vLocal.x);float axial=vLocal.y;float ellipse=(radius*radius)/(axes.x*axes.x)+(axial*axial)/(axes.y*axes.y);if(ellipse>1.0)discard;
      vec2 uv=vec2(radius/axes.x,(axial+axes.y)/(2.0*axes.y));float c=concentrationAt(uv);if(c<=0.0)discard;
      float normalized=clamp((log(c)/log(10.0)-logMinimum)/(logMaximum-logMinimum),0.0,1.0);
      float alpha=sliceOpacity*displaySensitivity*(0.28+0.34*normalized)*introductionOpacity;
      vec3 color=concentrationColor(normalized);
      if(showContour>0.5&&abs(log(max(c,1e-8)/referenceConcentration))<0.08){color=mix(color,vec3(0.72,0.98,0.92),0.85);alpha=max(alpha,0.88);}
      gl_FragColor=vec4(color,clamp(alpha,0.0,0.95));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
});
let slicePlane = null;
const needleRoot = new THREE.Group();
needleRoot.visible = false;
needleRoot.renderOrder = 2;
displayGroup.add(needleRoot);

const injectorMaterials = [];
function injectorMaterial(properties, opacity = 1) {
  const material = new THREE.MeshPhysicalMaterial({
    roughness: 0.3, ...properties, opacity, transparent: opacity < 1, depthWrite: opacity === 1
  });
  injectorMaterials.push({ material, opacity });
  return material;
}
const steel = injectorMaterial({ color: '#b9baba', metalness: 0.7, roughness: 0.23 });
const burgundy = injectorMaterial({ color: '#74303d', clearcoat: 0.5 });
const ivory = injectorMaterial({ color: '#dfdeca', clearcoat: 0.45 });
const glass = injectorMaterial({ color: '#f8e9de', clearcoat: 1, roughness: 0.16 }, 0.46);
const dose = injectorMaterial({ color: '#d87985', roughness: 0.24 }, 0.82);
const scaleMarks = injectorMaterial({ color: '#684e51', roughness: 0.7 });
const needleShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.00009, 0.00009, 1, 12), steel);
const barrel = new THREE.Group();
needleRoot.add(needleShaft, barrel);
function cylinder(part, top, bottom, length, position) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, length, 32), part);
  mesh.position.y = position;
  barrel.add(mesh);
}
cylinder(burgundy, 0.00068, 0.00019, 0.00145, 0.00073);
cylinder(glass, 0.00086, 0.00086, 0.0063, 0.0044);
cylinder(dose, 0.00068, 0.00068, 0.0041, 0.00353);
cylinder(burgundy, 0.00070, 0.00070, 0.00046, 0.00578);
cylinder(ivory, 0.00140, 0.00132, 0.00045, 0.00756);
cylinder(ivory, 0.00036, 0.00036, 0.0033, 0.00896);
cylinder(burgundy, 0.00116, 0.00116, 0.00044, 0.01062);
for (let i = 0; i < 5; i++) {
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.00038, 0.00005, 0.000025), scaleMarks);
  tick.position.set(0, 0.0025 + i * 0.00068, 0.00086);
  barrel.add(tick);
}
// The injector points to the display-plane sample of the axisymmetric bolus.
const injectorDirection = new THREE.Vector3(0.80, 0.60, 0);
needleRoot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), injectorDirection);

let eyeRoot = null;
let injectionMarker = null;
let fieldResult = null;
let fieldConcentration = null;
let fieldMask = null;
let fieldTexture = null;
let maskTexture = null;
let lastFieldTime = -1;
let showInjectionNeedle = document.getElementById('show-injection-needle')?.checked ?? true;
let latestEyeParams = { a: BASE_A, rho: 0.25, q: 0 };
let latestEyeTime = 0;
let fieldMode = 'cloud';
let halfEyeClip = true;
let introductionOpacity = 0.0;
let introductionStart = 0;
let introductionActive = false;
const probeRaycaster = new THREE.Raycaster();
let probePointerStart = null;
let probeCoordinates = null;
canvas.addEventListener('pointerdown', event => { probePointerStart = { x: event.clientX, y: event.clientY }; });
canvas.addEventListener('pointerup', event => {
  if (!probePointerStart || Math.hypot(event.clientX - probePointerStart.x, event.clientY - probePointerStart.y) > 5) return;
  if (!fieldResult) return;
  const rect = canvas.getBoundingClientRect();
  probeRaycaster.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1), camera);
  const planeOrigin = fieldGroup.localToWorld(new THREE.Vector3(0, 0, 0));
  const planeNormal = fieldGroup.localToWorld(new THREE.Vector3(0, 0, 1)).sub(planeOrigin).normalize();
  const hit = probeRaycaster.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(planeNormal, planeOrigin), new THREE.Vector3());
  if (!hit) return;
  const local = fieldGroup.worldToLocal(hit.clone());
  const axes = volumeMaterial.uniforms.axes.value;
  const radial = Math.abs(local.x) * 1000;
  const axial = local.y * 1000;
  if ((radial / (axes.x * 1000)) ** 2 + (axial / (axes.y * 1000)) ** 2 > 1 || (halfEyeClip && local.z > 0.000001)) return;
  probeCoordinates = { radial, axial };
  refreshConcentrationProbe();
});

function refreshConcentrationProbe() {
  if (!fieldResult || !probeCoordinates || !fieldConcentration) return;
  const field = fieldResult.field;
  const nr = field.radial_mm.length;
  const nz = field.axial_mm.length;
  const { radial, axial } = probeCoordinates;
  const axes = volumeMaterial.uniforms.axes.value;
  const ri = radial / (axes.x * 1000) * (nr - 1);
  const zi = (axial - field.axial_mm[0]) / (field.axial_mm[nz - 1] - field.axial_mm[0]) * (nz - 1);
  if (ri < 0 || ri > nr - 1 || zi < 0 || zi > nz - 1) return;
  const r0 = Math.floor(ri), r1 = Math.min(nr - 1, r0 + 1), z0 = Math.floor(zi), z1 = Math.min(nz - 1, z0 + 1);
  const fr = ri - r0, fz = zi - z0;
  const weights = [(1 - fr) * (1 - fz), fr * (1 - fz), (1 - fr) * fz, fr * fz];
  const indices = [z0 * nr + r0, z0 * nr + r1, z1 * nr + r0, z1 * nr + r1];
  const frame = fieldConcentration;
  let value = 0, total = 0;
  indices.forEach((index, i) => { if (field.inside_mask[index]) { value += frame[index] * weights[i]; total += weights[i]; } });
  const probe = document.getElementById('concentration-probe');
  if (!probe) return;
  if (!total) { probe.textContent = 'Selected point is outside the valid FEM domain.'; return; }
  value /= total;
  probe.textContent = `r ${radial.toFixed(2)} mm · z ${axial.toFixed(2)} mm · ${value.toPrecision(4)} µg/mL at day ${latestEyeTime.toFixed(3)}`;
}

const layerRules = {
  sclera: path => path.includes('Sclera'),
  choroid: path => path.includes('Choroid'),
  retina: path => path.includes('Retina') && !path.includes('RetinalVessels'),
  vessels: path => path.includes('RetinalVessels') || /^(Artery|Vein)_/.test(path),
  cornea: path => path.includes('Cornea'),
  lens: path => path.includes('Lens'),
  iris: path => path.includes('Iris') && !path.includes('IrisRadial_'),
  'iris-fibers': path => path.includes('IrisRadial_'),
  'ciliary-body': path => path.includes('CiliaryBody'),
  zonules: path => path.includes('Zonule_'),
  macula: path => path.includes('Macula') && !path.includes('MacularMeasurementProxy'),
  fovea: path => path.includes('Fovea'),
  'optic-disc': path => path.includes('OpticDisc'),
  'optic-nerve': path => path.includes('OpticNerve')
};

function nodePath(node) {
  const names = [];
  for (let current = node; current; current = current.parent) names.push(current.name || '');
  return names.join('/');
}

function addOpticalShading(material, center, span, radius) {
  material.onBeforeCompile = shader => {
    shader.uniforms.opticalCenter = { value: center };
    shader.uniforms.opticalSpan = { value: span };
    shader.uniforms.opticalRadius = { value: radius };
    shader.vertexShader = 'varying vec3 opticalPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nopticalPosition = position;'
    );
    shader.fragmentShader = [
      'varying vec3 opticalPosition;',
      'uniform float opticalCenter, opticalSpan, opticalRadius;',
      shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 opticalUV = vec2((opticalPosition.y - opticalCenter) / opticalSpan,
                              opticalPosition.x / opticalRadius);
        float softEdge = smoothstep(0.16, 1.0, length(opticalUV * vec2(0.84, 0.95)));
        vec2 streak = (opticalUV - vec2(0.36, 0.21)) * vec2(4.7, 1.7);
        float reflection = exp(-dot(streak, streak));
        diffuseColor.rgb *= 1.0 - 0.27 * softEdge;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.92, 0.82), reflection * 0.24);
      `)
    ].join('\n');
  };
}

function styledMaterial(source, path) {
  const material = new THREE.MeshPhysicalMaterial({
    color: source.color, side: source.side, roughness: 0.43
  });

  if (path.includes('Sclera')) {
    material.color.set('#dfd9d0');
    material.roughness = 0.31;
    material.clearcoat = 0.45;
  } else if (path.includes('Choroid')) {
    material.color.set('#574851');
    material.roughness = 0.52;
  } else if (path.includes('RetinalVessels') || /\/(Artery|Vein)_/.test(path)) {
    material.color.set(path.includes('Vein_') ? '#6c7775' : '#965161');
    material.roughness = 0.36;
  } else if (path.includes('Retina')) {
    material.color.set('#c57b90');
    material.roughness = 0.43;
    material.clearcoat = 0.35;
    material.clearcoatRoughness = 0.34;
  } else if (path.includes('Cornea')) {
    material.color.set('#8da58e');
    material.transparent = true;
    material.opacity = 0.60;
    material.depthWrite = false;
    material.side = THREE.DoubleSide;
    material.roughness = 0.19;
    material.clearcoat = 1;
    material.clearcoatRoughness = 0.14;
    addOpticalShading(material, 0.0123, 0.00195, 0.0061);
  } else if (path.includes('Lens')) {
    material.color.set('#a4b298');
    material.transparent = true;
    material.opacity = 0.88;
    material.depthWrite = false;
    material.roughness = 0.16;
    material.clearcoat = 0.85;
    material.clearcoatRoughness = 0.13;
    addOpticalShading(material, 0, 0.00195, 0.0047);
  } else if (path.includes('Iris')) {
    material.color.set(path.includes('IrisRadial_') ? '#787e76' : '#424542');
    material.roughness = 0.61;
  } else if (path.includes('CiliaryBody')) {
    material.color.set('#6a4b54');
    material.roughness = 0.58;
  } else if (path.includes('Zonule_')) {
    material.color.set('#c8b58f');
    material.roughness = 0.62;
  } else if (path.includes('Macula')) {
    material.color.set('#e1aa9b');
    material.roughness = 0.45;
  } else if (path.includes('Fovea')) {
    material.color.set('#784753');
    material.roughness = 0.4;
  } else if (path.includes('OpticDisc')) {
    material.color.set('#d7aaa0');
    material.roughness = 0.48;
  } else if (path.includes('OpticNerve')) {
    material.color.set('#dbd2c7');
    material.roughness = 0.34;
    material.clearcoat = 0.25;
  }

  material.needsUpdate = true;
  return material;
}

function applyLayerVisibility() {
  if (!eyeRoot) return;
  const enabled = new Map(
    [...document.querySelectorAll('[data-eye-layer]')].map(input => [input.dataset.eyeLayer, input.checked])
  );
  eyeRoot.traverse(node => {
    if (!node.isMesh) return;
    const path = nodePath(node);
    if (path.includes('/Simulation/')) {
      node.visible = false;
      return;
    }
    for (const [layer, matches] of Object.entries(layerRules)) {
      if (matches(path)) {
        node.visible = enabled.get(layer) !== false;
        return;
      }
    }
  });
}

for (const input of document.querySelectorAll('[data-eye-layer]')) {
  input.addEventListener('change', applyLayerVisibility);
}

function loadEye() {
  const modelUrl = new URL('../Half_Eye_v2/half_eye_v2.glb', import.meta.url);
  new GLTFLoader().load(modelUrl.href, gltf => {
    eyeRoot = gltf.scene;
    eyeRoot.scale.set(1, 1, 1);
    displayGroup.add(eyeRoot);
    eyeRoot.traverse(node => {
      if (!node.isMesh) return;
      node.frustumCulled = true;
      const path = nodePath(node);
      node.material = Array.isArray(node.material)
        ? node.material.map(material => styledMaterial(material, path))
        : styledMaterial(node.material, path);
      if (node.name === 'InjectionMarker') injectionMarker = node;
    });
    applyLayerVisibility();
    window.updateEyeParameters({ a: BASE_A, rho: 0.25, q: 0 }, 0);
  }, undefined, error => {
    status.textContent = `Could not load the half-eye model: ${error.message || 'check the local server and model path.'}`;
  });
}

function setField(result) {
  fieldResult = result || null;
  lastFieldTime = -1;
  if (fieldTexture) fieldTexture.dispose();
  if (maskTexture) maskTexture.dispose();
  if (slicePlane) {
    fieldGroup.remove(slicePlane);
    slicePlane.geometry.dispose();
    slicePlane = null;
  }
  fieldConcentration = null;
  fieldMask = null;
  fieldTexture = null;
  maskTexture = null;
  volumeMaterial.uniforms.fieldTexture.value = null;
  volumeMaterial.uniforms.domainMask.value = null;
  sliceMaterial.uniforms.fieldTexture.value = null;
  sliceMaterial.uniforms.domainMask.value = null;
  if (!fieldResult) return;

  const { radial_mm: radial, axial_mm: axial, inside_mask: mask, concentration_ug_per_mL: frames } = fieldResult.field;
  const nr = radial.length;
  const nz = axial.length;
  fieldConcentration = new Float32Array(nr*nz);
  // Unsigned-byte texture samples are normalized to [0, 1]; encode inside as 255,
  // otherwise a mask value of 1 samples as 1/255 and fails the shader's 0.5 test.
  fieldMask = Uint8Array.from(mask, value => value ? 255 : 0);
  fieldConcentration.set(frames[0]);
  fieldTexture = new THREE.DataTexture(fieldConcentration,nr,nz,THREE.RedFormat,THREE.FloatType);
  fieldTexture.minFilter = THREE.NearestFilter;
  fieldTexture.magFilter = THREE.NearestFilter;
  fieldTexture.generateMipmaps = false;
  fieldTexture.unpackAlignment = 1;
  fieldTexture.needsUpdate = true;
  maskTexture = new THREE.DataTexture(fieldMask,nr,nz,THREE.RedFormat,THREE.UnsignedByteType);
  maskTexture.minFilter = THREE.NearestFilter;
  maskTexture.magFilter = THREE.NearestFilter;
  maskTexture.generateMipmaps = false;
  maskTexture.unpackAlignment = 1;
  maskTexture.needsUpdate = true;

  volumeMaterial.uniforms.fieldTexture.value = fieldTexture;
  volumeMaterial.uniforms.domainMask.value = maskTexture;
  volumeMaterial.uniforms.gridSize.value.set(nr,nz);
  volumeMaterial.uniforms.axes.value.set(fieldResult.inputs.b ? fieldResult.inputs.b*0.001 : EQUATORIAL_B*0.001,fieldResult.inputs.a*0.001);
  volumeMaterial.uniforms.referenceConcentration.value = fieldResult.fixed_parameters.C_ref;
  sliceMaterial.uniforms.fieldTexture.value = fieldTexture;
  sliceMaterial.uniforms.domainMask.value = maskTexture;
  sliceMaterial.uniforms.gridSize.value.set(nr,nz);
  sliceMaterial.uniforms.axes.value.copy(volumeMaterial.uniforms.axes.value);
  sliceMaterial.uniforms.referenceConcentration.value = fieldResult.fixed_parameters.C_ref;

  slicePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(2*volumeMaterial.uniforms.axes.value.x,2*volumeMaterial.uniforms.axes.value.y),
    sliceMaterial
  );
  slicePlane.position.z = 0;
  slicePlane.renderOrder = 1;
  fieldGroup.add(slicePlane);
  updateFieldAppearance();
  updateField(0);
  updateFieldMode();
}

function updateField(time) {
  if (!fieldResult || !fieldTexture || Math.abs(time - lastFieldTime) < 0.0001) return;
  const times = fieldResult.field.times_days;
  let upper = times.findIndex(day => day >= time);
  if (upper < 0) upper = times.length - 1;
  const lower = Math.max(0, upper - (times[upper] > time ? 1 : 0));
  const span = times[upper] - times[lower];
  const fraction = span > 0 ? Math.max(0, Math.min(1, (time - times[lower]) / span)) : 0;
  const first = fieldResult.field.concentration_ug_per_mL[lower];
  const second = fieldResult.field.concentration_ug_per_mL[upper];
  if (!first || !second || first.length !== fieldConcentration.length || second.length !== fieldConcentration.length) return;
  for (let index = 0; index < fieldConcentration.length; index++) {
    fieldConcentration[index] = first[index] + (second[index]-first[index])*fraction;
  }
  fieldTexture.needsUpdate = true;
  lastFieldTime = time;
  refreshConcentrationProbe();
}

window.updateEyeParameters = (params, time = 0) => {
  const visualParams = fieldResult ? {
    a: fieldResult.inputs.a,
    rho: fieldResult.inputs.rho,
    q: fieldResult.inputs.q
  } : params;
  latestEyeParams = visualParams;
  latestEyeTime = time;
  if (eyeRoot) eyeRoot.scale.y = visualParams.a / BASE_A;
  if (injectionMarker) {
    injectionMarker.position.set(EQUATORIAL_B * visualParams.rho * 0.001, visualParams.a * visualParams.q * 0.001, 0);
    injectionMarker.visible = false;
  }
  updateInjectionNeedle(visualParams, time);
  updateField(time);
};

function updateInjectionNeedle(params, time) {
  const b = EQUATORIAL_B * 0.001;
  const a = params.a * 0.001;
  const x = b * params.rho;
  const y = a * params.q;
  const dx = injectorDirection.x / b;
  const dy = injectorDirection.y / a;
  const quadratic = dx * dx + dy * dy;
  const projection = params.rho * dx + params.q * dy;
  const distanceToSurface = (Math.sqrt(projection ** 2 +
    quadratic * (1 - params.rho ** 2 - params.q ** 2)) - projection) / quadratic;
  const shaftLength = distanceToSurface + 0.0008;

  needleRoot.position.set(x, y, 0);
  needleShaft.scale.y = shaftLength;
  needleShaft.position.y = shaftLength * 0.5;
  barrel.position.y = shaftLength;

  const needleOpacity = Math.max(0, Math.min(1, 1 - time / 0.5));
  needleRoot.visible = showInjectionNeedle && needleOpacity > 0;
  for (const { material, opacity } of injectorMaterials) {
    material.opacity = opacity * needleOpacity;
    material.transparent = material.opacity < 1;
    material.depthWrite = !material.transparent;
  }
}

document.getElementById('show-injection-needle')?.addEventListener('change', event => {
  showInjectionNeedle = event.currentTarget.checked;
  updateInjectionNeedle(latestEyeParams, latestEyeTime);
});

window.setEyeField = setField;
window.resetEyeView = () => {
  frameEye();
  resetCameraStart.copy(camera.position);
  resetTargetStart.copy(controls.target);
  cameraResetProgress = 0;
};

new ResizeObserver(() => {
  const { clientWidth: width, clientHeight: height } = wrapper;
  if (!width || !height) return;
  const atDefaultView = camera.position.distanceToSquared(resetCameraPosition) < 1e-9;
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  frameEye();
  if (atDefaultView) camera.position.copy(resetCameraPosition);
  camera.updateProjectionMatrix();
}).observe(wrapper);

function animate() {
  requestAnimationFrame(animate);
  const { clientWidth: width, clientHeight: height } = wrapper;
  if (!width || !height) return;
  controls.update();
  if (cameraResetProgress < 1) {
    cameraResetProgress = Math.min(1, cameraResetProgress + 0.055);
    const eased = cameraResetProgress * cameraResetProgress * (3 - 2 * cameraResetProgress);
    camera.position.lerpVectors(resetCameraStart, resetCameraPosition, eased);
    controls.target.lerpVectors(resetTargetStart, resetCameraTarget, eased);
    controls.update();
  }
  if (introductionActive) {
    const introElapsed = (performance.now() - introductionStart) / 1000;
    introductionOpacity = Math.min(1, Math.max(0, introElapsed / 1.4));
    volumeMaterial.uniforms.introductionOpacity.value = introductionOpacity;
    sliceMaterial.uniforms.introductionOpacity.value = introductionOpacity;
    if (introElapsed >= 2.1) {
      introductionActive = false;
      const introLabel = document.getElementById('injection-intro-label');
      if (introLabel) introLabel.hidden = true;
      window.dispatchEvent(new Event('ocudose-intro-complete'));
    }
  }
  if (sceneTarget.width !== Math.floor(width * renderer.getPixelRatio()) || sceneTarget.height !== Math.floor(height * renderer.getPixelRatio())) {
    sceneTarget.setSize(Math.floor(width * renderer.getPixelRatio()), Math.floor(height * renderer.getPixelRatio()));
  }
  camera.updateMatrixWorld();
  displayGroup.updateMatrixWorld(true);
  fieldGroup.updateMatrixWorld(true);
  volumeMaterial.uniforms.projectionInverse.value.copy(camera.projectionMatrixInverse);
  volumeMaterial.uniforms.cameraWorld.value.copy(camera.matrixWorld);
  volumeMaterial.uniforms.fieldWorldInverse.value.copy(fieldGroup.matrixWorld).invert();
  renderer.setRenderTarget(sceneTarget);
  renderer.clear(true, true, true);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  const cloudVisible = fieldMode !== 'slice';
  volumeMaterial.uniforms.renderCloud.value = cloudVisible ? 1 : 0;
  renderer.render(postScene, postCamera);
}

window.startEyeIntroduction = () => {
  introductionOpacity = 0;
  introductionStart = performance.now();
  introductionActive = true;
  const introLabel = document.getElementById('injection-intro-label');
  if (introLabel) introLabel.hidden = false;
  volumeMaterial.uniforms.introductionOpacity.value = 0;
  sliceMaterial.uniforms.introductionOpacity.value = 0;
};

function updateFieldAppearance() {
  const opacity = (Number(document.getElementById('cloud-opacity')?.value ?? 68) / 100);
  const sensitivity = Number(document.getElementById('display-sensitivity')?.value ?? 1);
  const max = Number(document.getElementById('concentration-ceiling')?.value ?? 1000);
  const min = Number(document.getElementById('concentration-floor')?.value ?? 0.01);
  for (const material of [volumeMaterial, sliceMaterial]) {
    if (material.uniforms.cloudOpacity) material.uniforms.cloudOpacity.value = opacity;
    if (material.uniforms.sliceOpacity) material.uniforms.sliceOpacity.value = opacity;
    material.uniforms.displaySensitivity.value = sensitivity;
    material.uniforms.logMinimum.value = Math.log10(min);
    material.uniforms.logMaximum.value = Math.log10(max);
    material.uniforms.showContour.value = document.getElementById('show-cref-contour')?.checked ? 1 : 0;
    material.uniforms.introductionOpacity.value = introductionOpacity;
  }
}

function updateFieldMode() {
  if (slicePlane) slicePlane.visible = fieldMode !== 'cloud';
}

for (const id of ['cloud-opacity', 'display-sensitivity', 'concentration-floor', 'concentration-ceiling', 'show-cref-contour']) {
  document.getElementById(id)?.addEventListener('input', updateFieldAppearance);
  document.getElementById(id)?.addEventListener('change', updateFieldAppearance);
}
window.setFieldMode = mode => {
  fieldMode = ['cloud', 'slice', 'both'].includes(mode) ? mode : 'cloud';
  document.querySelectorAll('[data-field-mode]').forEach(button => {
    const active = button.dataset.fieldMode === fieldMode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  updateFieldMode();
};
window.setHalfEyeClip = enabled => {
  halfEyeClip = Boolean(enabled);
  volumeMaterial.uniforms.halfEyeClip.value = halfEyeClip ? 1 : 0;
};
window.setCrefContour = enabled => { volumeMaterial.uniforms.showContour.value = sliceMaterial.uniforms.showContour.value = enabled ? 1 : 0; };

loadEye();
animate();
