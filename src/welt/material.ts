// Gemeinsamer Malstil: Jedes Material bekommt Fluch (verblasste Tinte), Farbwelle, Papier-Übergang und Wind.
import * as THREE from 'three';

export const u = {
  uZeit: { value: 0 },
  uKam: { value: new THREE.Matrix4() },
  uBlick: { value: new THREE.Vector3() }, // Punkt, den die Kamera ansieht
  uWellen: { value: [new THREE.Vector3(0, 0, -50), new THREE.Vector3(0, 0, -50), new THREE.Vector3(0, 0, -50)] }, // x, z, Radius
  uRand: { value: 0 },
  uPapier: { value: 0 },
  uWind: { value: 1 },
};
const KOPF = `
uniform vec3 uWellen[3]; uniform float uRand; uniform float uPapier; uniform float uZeit; varying vec3 vWelt;
float mHash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float mRausch(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mHash(i),mHash(i+vec2(1,0)),f.x), mix(mHash(i+vec2(0,1)),mHash(i+vec2(1,1)),f.x), f.y); }`;
const SCHLUSS = `
#include <fog_fragment>
{
  float n = mRausch(vWelt.xz * .45) * 3.5 + mRausch(vWelt.xz * 1.7) * 1.2;
  float frei = 0., saum = 0.;
  for (int i = 0; i < 3; i++) {
    float a = uWellen[i].z - distance(vWelt.xz, uWellen[i].xy) - n;
    frei = max(frei, smoothstep(0., 2.5, a));
    saum = max(saum, exp(-abs(a - .6) * .55) * step(.5, uWellen[i].z));
  }
  #ifdef IMMER_BUNT
    frei = 1.; saum = 0.;
  #endif
  if (frei < .999 || uPapier > 0.) {
  float l = dot(gl_FragColor.rgb, vec3(.3, .59, .11));
  vec3 tinte = mix(vec3(.37, .34, .33), vec3(.93, .89, .81), smoothstep(.04, .78, l));
  tinte *= .94 + .1 * mRausch(vWelt.xz * .9 + vWelt.y);
  float strich = smoothstep(.55, .9, abs(fract((gl_FragCoord.x + gl_FragCoord.y) * .11) - .5) * 2.);
  tinte = mix(tinte, tinte * .84, strich * smoothstep(.48, .2, l));
  gl_FragColor.rgb = mix(tinte, gl_FragColor.rgb, frei);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.97, .93, .83) * (.62 + .4 * l), uPapier);
  }
  gl_FragColor.rgb += vec3(1., .74, .26) * saum * uRand;
}`;
const LUECKE = `
{ vec3 k = uKam[3].xyz, r = uBlick - k; float l = length(r); vec3 d = r / max(l, .01), q = vWelt - k; float a = dot(q, d);
  float s = a > -.5 && a < l - .8 ? 1. - smoothstep(.55, 1.3, length(q - d * a)) : 0.; s = max(s, 1. - smoothstep(.8, 1.7, length(q)));
  if (s > .02 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711056, .00583715)))) < s * .88) discard; }
`;
export interface MalOpt { immerBunt?: boolean; wind?: number; rand?: number; /** Zwischen Kamera und Figur fast unsichtbar, zum Beispiel Bäume. */ durchsicht?: boolean }
export function malen<T extends THREE.Material>(m: T, o: MalOpt = {}): T {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uZeit: u.uZeit, uKam: u.uKam, uBlick: u.uBlick, uWellen: u.uWellen, uRand: u.uRand, uPapier: u.uPapier, uWind: u.uWind });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform mat4 uKam; uniform float uZeit; uniform float uWind; varying vec3 vWelt;')
      .replace('#include <project_vertex>', (o.wind ? `
        { vec4 wo = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            wo = instanceMatrix * wo;
          #endif
          float h = max(0., transformed.y) * ${o.wind.toFixed(3)} * uWind;
          transformed.x += (sin(uZeit * 1.3 + wo.x * .35 + wo.z * .2) + .4 * sin(uZeit * 3.1 + wo.x)) * h;
          transformed.z += cos(uZeit * 1.1 + wo.z * .3) * h * .6; }` : '') + `
        #include <project_vertex>
        vWelt = (uKam * mvPosition).xyz;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', (o.immerBunt ? '#define IMMER_BUNT\n' : '') + '#include <common>\n' + KOPF)
      .replace('#include <fog_fragment>', SCHLUSS);
    if (o.durchsicht) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat4 uKam; uniform vec3 uBlick;').replace('#include <clipping_planes_fragment>', LUECKE + '#include <clipping_planes_fragment>');
  };
  m.customProgramCacheKey = () => `mal${o.immerBunt ? 1 : 0}|${o.wind ?? 0}|${o.durchsicht ? 1 : 0}`;
  return m;
}
export const farbMat = (o: MalOpt = {}, p: THREE.MeshLambertMaterialParameters = {}) => malen(new THREE.MeshLambertMaterial({ vertexColors: true, ...p }), o);

// Eine gemalte, leicht fleckige Struktur für Boden und Papier
export function pinselTextur(groesse = 512, grund = 235, streu = 20): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = c.height = groesse; const g = c.getContext('2d')!;
  g.fillStyle = `rgb(${grund},${grund},${grund})`; g.fillRect(0, 0, groesse, groesse);
  let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    const x = r() * groesse, y = r() * groesse, l = 14 + r() * 46, w = r() * Math.PI, v = grund + (r() - .5) * 2 * streu;
    g.strokeStyle = `rgba(${v},${v},${v},.35)`; g.lineWidth = 2 + r() * 7; g.lineCap = 'round';
    for (const dx of [-groesse, 0, groesse]) for (const dy of [-groesse, 0, groesse]) {
      if (x + dx < -60 || x + dx > groesse + 60 || y + dy < -60 || y + dy > groesse + 60) continue;
      g.beginPath(); g.moveTo(x + dx, y + dy); g.quadraticCurveTo(x + dx + Math.cos(w) * l * .5 + 4, y + dy + Math.sin(w) * l * .5 - 4, x + dx + Math.cos(w) * l, y + dy + Math.sin(w) * l); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
