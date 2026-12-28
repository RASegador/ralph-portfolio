/* ============================================================
   Cinematic smoke, drawn on the graphics card (WebGL).
   - #smokeBg : soft smoke drifting behind the whole site; the
                mouse stirs it, scrolling lifts it.
   - #smokeFx : full-screen smoke for the hero → RAS transition.
                script.js drives it with RasSmoke.cover(p):
                p 0 → 1  smoke rises and covers the screen
                p 1 → 2  smoke thins out and drifts away
   Smoke is soft, so it is drawn at a fraction of screen size
   and scaled up; that keeps it light on phones.
   Without WebGL a simple dark veil stands in for the transition.
   ============================================================ */
(() => {
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const small = window.matchMedia("(max-width: 760px)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const SETTINGS = {
    bgWidth: small ? 300 : 560,   // render width of the background smoke (px)
    fxWidth: small ? 360 : 800,   // render width of the transition smoke (px)
    octaves: small ? 4 : 5,       // detail layers in the noise
    bgFps: 30,                    // background smoke is slow; 30 fps is plenty
    bgStrength: 0.65,              // how visible the background smoke is (0–1)
  };

  const VERT = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";

  // 2D simplex noise by Ian McEwan / Ashima Arts (MIT), layered (fbm) and
  // gently folded back on itself (domain warping), which gives smoke its billows.
  const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uMode, uCover, uOct, uScroll, uStrength, uMouseOn;
uniform vec2 uMouse;
vec3 permute(vec3 x){return mod(((x*34.0)+1.0)*x,289.0);}
float snoise(vec2 v){
  const vec4 C=vec4(0.211324865405187,0.366025403784439,-0.577350269189626,0.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.0,0.0):vec2(0.0,1.0);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod(i,289.0);
  vec3 p=permute(permute(i.y+vec3(0.0,i1.y,1.0))+i.x+vec3(0.0,i1.x,1.0));
  vec3 m=max(0.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.0);
  m=m*m; m=m*m;
  vec3 x=2.0*fract(p*C.www)-1.0; vec3 h=abs(x)-0.5; vec3 ox=floor(x+0.5); vec3 a0=x-ox;
  m*=1.79284291400159-0.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;
  return 130.0*dot(m,g);
}
float fbm(vec2 p, float o){
  float v=0.0, a=0.5;
  mat2 r=mat2(1.6,1.2,-1.2,1.6);
  for(int i=0;i<6;i++){ if(float(i)>=o) break; v+=a*snoise(p); p=r*p; a*=0.5; }
  return v;
}
// one smoke layer: soft, rising, feathered at the edges.
// returns x = density (0..1), y = fine wisp detail
vec2 smoke(vec2 sp, float t, float o){
  float o2=max(o-2.0,2.0);                          // the warp needs less detail than the smoke itself
  vec2 q=vec2(fbm(sp*0.8+vec2(0.0,t*0.035),o2), fbm(sp*0.8+vec2(5.2,1.3)-t*0.025,o2));
  vec2 r=vec2(fbm(sp+1.2*q+vec2(1.7,9.2)+0.05*t,o2+1.0), fbm(sp+1.2*q+vec2(8.3,2.8)-0.04*t,o2+1.0));
  vec2 wp=sp+0.9*r;
  float d=fbm(wp,o)*0.5+0.5;
  // fine wisps eat into the thinner parts, so edges feather instead of ending sharply
  float w=abs(snoise(wp*3.2+vec2(0.0,-t*0.12)));
  d-=0.16*w*(1.0-d);
  return vec2(d, w);
}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes;
  vec2 p=(gl_FragCoord.xy-0.5*uRes)/uRes.y;
  float t=uTime;
  bool fx=uMode>0.5;

  // the mouse stirs the smoke into a slow swirl
  vec2 m=p-uMouse; float md=exp(-dot(m,m)*4.0)*uMouseOn;
  p+=vec2(-m.y,m.x)*md*0.35;

  float lift = fx ? uCover*0.55 : uScroll;
  // smoke climbs, so its shapes are taller than they are wide
  vec2 n=smoke(p*vec2(1.0,0.62)+vec2(0.0,-t*0.06-lift), t, uOct);
  vec2 f=smoke(p*vec2(0.55,0.36)+vec2(3.1,-t*0.032-lift*0.6), t*0.7, uOct-1.0);   // far layer: softer, less detail

  // thicker smoke scatters more light, so it is brighter; thin smoke takes the background's blue
  vec3 dark=vec3(0.05,0.07,0.13);
  vec3 light=vec3(0.62,0.67,0.78);
  vec3 cn=mix(dark,light,smoothstep(0.35,0.95,n.x));
  vec3 cf=mix(dark,light*0.75,smoothstep(0.35,0.95,f.x));
  cn+=vec3(0.01,0.03,0.09)*(1.0-n.x);
  cn+=vec3(0.06,0.20,0.65)*md*0.4;                 // a touch of RAS blue near the mouse

  float an, af;
  if(!fx){
    an=pow(smoothstep(0.46,0.88,n.x),1.5);
    af=pow(smoothstep(0.42,0.88,f.x),1.5)*0.8;
    float low=0.45+0.55*(1.0-uv.y);
    float sides=0.6+0.4*smoothstep(0.1,0.85,abs(p.x));
    float g=low*sides*uStrength;
    an*=g; af*=g;
  } else {
    float c=uCover;
    float k=c<=1.0?c:2.0-c;                          // thickness: 0 -> 1 -> 0
    float ks=k*k*(3.0-2.0*k);
    float shape;
    if(c<=1.0) shape=(1.0-uv.y)*0.9+smoothstep(0.2,1.0,abs(p.x))*0.35-0.55; // rises from below and the sides
    else       shape=(clamp(length(p*vec2(0.8,1.1)),0.0,1.2)-0.55)*0.8;      // clears from the middle first
    float off=mix(-0.78,1.2,pow(ks,c<=1.0?1.3:1.15))+shape*(1.0-ks);  // builds steadily from the first scroll; lingers as it clears
    an=pow(smoothstep(0.25,0.9,n.x+off),1.3);
    af=pow(smoothstep(0.2,0.85,f.x+off*0.95),1.3);
    float edge=smoothstep(0.0,0.05,k);
    an*=edge; af*=edge;
    // thick smoke is a lit, billowing mass rather than wisps on a dark sky:
    // big soft billows (far layer) light it from above, creases stay in shadow
    float bil=smoothstep(0.3,0.8,f.x);
    vec3 mass=mix(vec3(0.07,0.09,0.15), vec3(0.36,0.40,0.50), bil*(0.55+0.45*uv.y));
    float thick=pow(ks,1.5);
    cn=mix(cn, mix(mass, light*0.92, smoothstep(0.45,0.95,n.x)), thick);
    cf=mix(cf, mass, thick);
  }
  // far layer behind, near layer over it
  float a=af+an*(1.0-af);
  vec3 col=(cf*af*(1.0-an)+cn*an)/max(a,0.001);
  gl_FragColor=vec4(col*a,a);
}`;

  const make = (canvas, mode) => {
    if (!canvas) return null;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: "low-power" });
    if (!gl) return null;
    const sh = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn("smoke shader:", gl.getShaderInfoLog(s)); return null; }
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT), fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ["uRes", "uTime", "uMode", "uCover", "uOct", "uScroll", "uStrength", "uMouse", "uMouseOn"].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
    gl.uniform1f(U.uMode, mode);
    gl.uniform1f(U.uOct, SETTINGS.octaves);
    gl.uniform1f(U.uStrength, SETTINGS.bgStrength);
    const maxW = mode ? SETTINGS.fxWidth : SETTINGS.bgWidth;
    let quality = 1;                                  // lowered automatically on slow devices
    const resize = () => {
      const w = Math.max(160, Math.round(Math.min(maxW, window.innerWidth * 0.6) * quality));
      const h = Math.max(120, Math.round((w * window.innerHeight) / Math.max(1, window.innerWidth)));
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
      gl.uniform2f(U.uRes, w, h);
    };
    resize();
    const draw = (s) => {
      gl.uniform1f(U.uTime, s.time);
      gl.uniform1f(U.uCover, s.cover);
      gl.uniform1f(U.uScroll, s.scroll);
      gl.uniform2f(U.uMouse, s.mx, s.my);
      gl.uniform1f(U.uMouseOn, s.mouseOn);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    const lower = () => { if (quality <= 0.55) return false; quality = Math.max(0.55, quality * 0.8); resize(); return true; };
    return { draw, resize, lower };
  };

  const bgCanvas = document.getElementById("smokeBg");
  const fxCanvas = document.getElementById("smokeFx");
  const bg = make(bgCanvas, 0);
  const fx = make(fxCanvas, 1);
  if (!bg && bgCanvas) bgCanvas.style.display = "none";

  // no WebGL: a soft dark veil stands in for the transition smoke
  let veil = null;
  if (!fx && fxCanvas) {
    fxCanvas.style.display = "none";
    veil = document.createElement("div");
    veil.className = "smoke-veil";
    document.body.appendChild(veil);
  }

  const S = { time: 0, cover: 0, scroll: 0, mx: 0, my: 0, mouseOn: 0, tmx: 0, tmy: 0, tOn: 0 };
  let fxActive = false;

  const api = {
    webgl: !!fx,
    cover(p) {
      S.cover = Math.max(0, Math.min(2, p));
      const on = S.cover > 0.001 && S.cover < 1.999;
      if (fx) {
        if (on !== fxActive) fxCanvas.style.visibility = on ? "visible" : "hidden";
        fxActive = on;
        if (on && reduceMotion) fx.draw(S);
      } else if (veil) {
        const k = S.cover <= 1 ? S.cover : 2 - S.cover;
        veil.style.opacity = (k * k * (3 - 2 * k)).toFixed(3);
      }
    },
  };
  window.RasSmoke = api;
  if (fxCanvas) fxCanvas.style.visibility = "hidden";

  window.addEventListener("resize", () => { if (bg) bg.resize(); if (fx) fx.resize(); if (reduceMotion && bg) bg.draw(S); });

  if (reduceMotion) { if (bg) bg.draw(S); return; }   // a still haze, no movement

  window.addEventListener("scroll", () => { S.scroll = (window.scrollY / Math.max(1, window.innerHeight)) * 0.22; }, { passive: true });
  if (finePointer) {
    window.addEventListener("pointermove", (e) => {
      S.tmx = (e.clientX - window.innerWidth / 2) / window.innerHeight;
      S.tmy = (window.innerHeight / 2 - e.clientY) / window.innerHeight;
      S.tOn = 1;
    }, { passive: true });
    document.addEventListener("pointerleave", () => { S.tOn = 0; });
  }

  let running = true, lastBg = 0, lastT = 0, slow = 0;
  const start = performance.now();
  const frame = (now) => {
    if (!running) return;
    // if frames run long for a while, draw the smoke at a lower resolution (it's soft, so it barely shows)
    if (lastT) {
      const dt = now - lastT;
      slow = dt > 24 && dt < 200 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 45) { slow = 0; if (!(fx && fxActive && fx.lower())) { if (bg) bg.lower(); } }
    }
    lastT = now;
    S.time = (now - start) / 1000;
    S.mx += (S.tmx - S.mx) * 0.06;
    S.my += (S.tmy - S.my) * 0.06;
    S.mouseOn += (S.tOn - S.mouseOn) * 0.04;
    const hidden = S.cover > 0.82 && S.cover < 1.18;   // the screen is fully covered: no need to draw the background
    if (bg && !hidden && now - lastBg >= 1000 / SETTINGS.bgFps - 2) { bg.draw(S); lastBg = now; }
    if (fx && fxActive) fx.draw(S);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) running = false;
    else if (!running) { running = true; requestAnimationFrame(frame); }
  });
})();
