// 大量のゾンビをまとめて描く。骨の動きを先に焼き付けておき、画面側で再生する
import { T, V3, clamp, lerp, GRADE } from './engine.js';
import { Zombie } from './actors.js';
import { LIT } from './city.js';
const FR = 36, MOV = [['Sprint', 'run', 2], ['Run', 'reach', 2], ['Run', 'hang', 2]];
export class Crowd {
  constructor(W, city, cap = 34) { this.W = W; this.city = city; this.cap = cap; this.t = []; }
  async load(names, tick) {
    for (const n of names) {
      const a = await this.W.actor(n, { zombie: true }); a.root.position.set(0, 0, 0); let mesh; a.body.traverse(o => { if (o.isSkinnedMesh) mesh = o; }); const N = mesh.skeleton.bones.length, tw = N * 3, th = FR * MOV.length, D = new Float32Array(tw * th * 4), z = new Zombie(this.W, a, 'r'); z.tw = 0; z.ph = 0; z.lt = 1e9; const dur = [];
      for (let m = 0; m < MOV.length; m++) { const [clip, style, cyc] = MOV[m]; await a.borrow('moves', clip); a.mix.stopAllAction(); const act = a.acts[clip]; act.reset().play(); const len = act.getClip().duration; dur.push(len * cyc); z.style = style; const read = f => { act.time = f / FR * len * cyc % len; a.mix.update(0); z.t = f / FR * len * cyc * 1.6; z.pose(0); a.root.updateMatrixWorld(true); mesh.skeleton.update(); return mesh.skeleton.boneMatrices.slice(0, N * 16); }; const K = []; for (let f = 0; f < FR + 6; f++) K.push(read(f));
        for (let f = 0; f < FR; f++) { const w = f < 6 ? 1 - f / 6 : 0, A = K[f], B = K[f + FR] || A; for (let b = 0; b < N; b++) for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) D[(((m * FR + f) * tw) + b * 3 + r) * 4 + c] = lerp(A[b * 16 + c * 4 + r], B[b * 16 + c * 4 + r], w); } }
      const tex = new T.DataTexture(D, tw, th, T.RGBAFormat, T.FloatType); tex.needsUpdate = true; const g = new T.InstancedBufferGeometry(), s = mesh.geometry; g.setIndex(s.index); for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) g.setAttribute(k, s.attributes[k]);
      const mk = () => { const b = new T.InstancedBufferAttribute(new Float32Array(this.cap * 4), 4); b.setUsage(T.DynamicDrawUsage); return b; }, A = mk(), B = mk(), C = mk(); g.setAttribute('iA', A); g.setAttribute('iB', B); g.setAttribute('iC', C); g.instanceCount = 0;
      const M = new T.Mesh(g, this.mat(tex, mesh.material.map)); M.frustumCulled = false; this.W.scene.add(M); this.t.push({ n, M, g, A, B, C, k: 0, dur }); this.W.r.initTexture(tex); a.free(); tick && tick();
    }
  }
  mat(tex, map) {
    return new T.ShaderMaterial({ uniforms: { ...this.city.u, bt: { value: tex }, m: { value: map } },
      vertexShader: `precision highp float;precision highp sampler2D;uniform sampler2D bt;attribute vec4 skinIndex,skinWeight,iA,iB,iC;varying vec3 vN,vP,vO;varying vec2 vU;varying vec4 vI;
mat4 bm(float i,float f){int x=int(i+.5)*3,y=int(f);vec4 a=texelFetch(bt,ivec2(x,y),0),b=texelFetch(bt,ivec2(x+1,y),0),c=texelFetch(bt,ivec2(x+2,y),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 sk(float f){return bm(skinIndex.x,f)*skinWeight.x+bm(skinIndex.y,f)*skinWeight.y+bm(skinIndex.z,f)*skinWeight.z+bm(skinIndex.w,f)*skinWeight.w;}
void main(){vU=uv;vO=position;vI=iC;mat4 S=sk(iB.x)*(1.-iB.z)+sk(iB.y)*iB.z;vec3 p=(S*vec4(position,1.)).xyz,n=mat3(S)*normal;float h=iC.w;p*=h;float l=iB.w,cl=cos(l),sl=sin(l);p=vec3(p.x,p.y*cl-p.z*sl,p.y*sl+p.z*cl);n=vec3(n.x,n.y*cl-n.z*sl,n.y*sl+n.z*cl);float c=cos(iA.w),s=sin(iA.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iA.xyz;n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vN=n;vP=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D m;varying vec3 vN,vP,vO;varying vec2 vU;varying vec4 vI;${GRADE}${LIT}void main(){vec4 t=texture2D(m,vU);vec3 c=pow(t.rgb,vec3(1.25))*mix(vec3(1.),vec3(.78,.86,.74)+.3*hs(vec2(vI.x,1.)),.6);float b=ns(vO.xy*vec2(7.,4.)+vI.x*7.)*.5+ns(vO.zy*17.+vI.x)*.3+ns(vO.xy*41.)*.2,bl=smoothstep(.66-vI.y*.16,.80-vI.y*.12,b);c=mix(c*(.72+.4*b),vec3(.045,.004,.0035),bl*.8);if(vI.z>0.&&hs(floor(vO.xy*90.))<vI.z)discard;vec3 n=normalize(vN);float dl=length(cameraPosition-vP);vec3 v=(cameraPosition-vP)/dl;vec3 L=lit(c,n,vP,.1);L+=vec3(.05,.06,.075)*pow(1.-max(0.,dot(n,v)),3.);gl_FragColor=vec4(grade(min(L,vec3(1.)),dl,vP,0.),1.);}`, side: T.DoubleSide });
  }
  begin() { for (const t of this.t) t.k = 0; }
  // z:{m,mv,ph,x,y,z,ry,lean,seed,gore,dis,h}
  put(z) { const t = this.t[z.m]; if (t.k >= this.cap) return false; const i = t.k++ * 4, f = z.ph * FR % FR, a = f | 0, b = (a + 1) % FR, o = z.mv * FR; const A = t.A.array, B = t.B.array, C = t.C.array; A[i] = z.x; A[i + 1] = z.y || 0; A[i + 2] = z.z; A[i + 3] = z.ry; B[i] = o + a; B[i + 1] = o + b; B[i + 2] = f - a; B[i + 3] = z.lean || 0; C[i] = z.seed; C[i + 1] = z.gore || 0; C[i + 2] = z.dis || 0; C[i + 3] = z.h; return true; }
  end() { for (const t of this.t) { t.g.instanceCount = t.k; for (const b of [t.A, t.B, t.C]) { b.clearUpdateRanges(); b.addUpdateRange(0, t.k * 4); b.needsUpdate = true; } t.M.visible = t.k > 0; } }
  free() { for (const t of this.t) { this.W.scene.remove(t.M); t.g.dispose(); t.M.material.uniforms.bt.value.dispose(); t.M.material.dispose(); } this.t = []; }
}
