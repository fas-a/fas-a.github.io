// Soft 3D background: a liquid pastel blob in the hero + soft floating shapes and glowing dust.
(function () {
  if (!window.THREE) return;
  var wrap = document.getElementById('bg3d');
  var renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  wrap.appendChild(renderer.domElement);

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 14);

  // ---------- soft pastel shader (shared by blob and shapes) ----------
  var NOISE = [
    'vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}',
    'vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}',
    'vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}',
    'vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}',
    'float snoise(vec3 v){',
    ' const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);',
    ' vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);',
    ' vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);',
    ' vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy; i=mod289(i);',
    ' vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));',
    ' float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx; vec4 j=p-49.0*floor(p*ns.z*ns.z);',
    ' vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_); vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);',
    ' vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw); vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));',
    ' vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;',
    ' vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);',
    ' vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;',
    ' vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;',
    ' return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));}'
  ].join('\n');

  var VERT = NOISE + [
    'uniform float uTime,uAmp,uFreq,uPokeS; uniform vec3 uPoke;',
    'varying vec3 vN; varying vec3 vView; varying float vNoise; varying vec3 vObj;',
    'float field(vec3 n){',
    ' float f=snoise(n*uFreq+vec3(uTime*0.22))*uAmp + snoise(n*uFreq*2.2-vec3(uTime*0.15))*uAmp*0.3;',
    ' f+=uPokeS*pow(max(dot(n,uPoke),0.0),6.0); return f;}',
    'vec3 disp(vec3 n){return n*(1.0+field(n));}',
    'void main(){',
    ' vec3 p=position; vec3 nrm=normal;',
    ' if(uAmp>0.0){',
    '  vec3 n=normalize(position); vec3 t=normalize(cross(n,abs(n.y)<0.99?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0))); vec3 b=cross(n,t);',
    '  float e=0.01; p=disp(n); vec3 p1=disp(normalize(n+t*e)); vec3 p2=disp(normalize(n+b*e));',
    '  nrm=normalize(cross(p1-p,p2-p)); if(dot(nrm,n)<0.0) nrm=-nrm; vNoise=field(n)/max(uAmp,0.001);',
    ' } else { vNoise=sin(position.x*2.0+position.y*1.5); }',
    ' vObj=normalize(position);',
    ' vec4 mv=modelViewMatrix*vec4(p,1.0); vView=-mv.xyz; vN=normalize(normalMatrix*nrm);',
    ' gl_Position=projectionMatrix*mv;}'
  ].join('\n');

  var FRAG = [
    'uniform vec3 c1,c2,c3,c4; uniform float uTime;',
    'varying vec3 vN; varying vec3 vView; varying float vNoise; varying vec3 vObj;',
    'void main(){',
    ' vec3 N=normalize(vN); vec3 V=normalize(vView);',
    ' float fres=pow(1.0-max(dot(N,V),0.0),2.2);',
    ' float sweep=sin(vObj.y*2.2+vObj.x*1.4+uTime*0.35)*0.5+0.5;',
    ' vec3 col=mix(c1,c2,smoothstep(0.0,1.0,sweep));',
    ' col=mix(col,c3,smoothstep(-0.2,0.9,vNoise)*0.55);',
    ' col=mix(col,c4,smoothstep(0.2,1.0,N.x*0.5+0.5)*0.5);',
    ' vec3 L=normalize(vec3(0.35,0.75,0.55)); float diff=dot(N,L)*0.5+0.5;',
    ' col*=0.82+0.28*diff;',
    ' vec3 H=normalize(L+V); col+=pow(max(dot(N,H),0.0),48.0)*0.45;',
    ' col+=pow(max(dot(N,normalize(vec3(-0.6,-0.3,0.7))),0.0),3.0)*vec3(0.10,0.08,0.16);',
    ' col=mix(col,vec3(1.0),fres*0.55);',
    ' gl_FragColor=vec4(col,1.0);}'
  ].join('\n');

  function softMat(a, b, c, d, amp, freq) {
    return new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG,
      uniforms: {
        uTime: { value: 0 }, uAmp: { value: amp || 0 }, uFreq: { value: freq || 1.1 }, uPoke: { value: new THREE.Vector3(0, 0, 1) }, uPokeS: { value: 0 },
        c1: { value: new THREE.Color(a) }, c2: { value: new THREE.Color(b) }, c3: { value: new THREE.Color(c) }, c4: { value: new THREE.Color(d) }
      }
    });
  }
  var mats = [];

  // ---------- hero blob ----------
  var blobMat = softMat(0xffc4da, 0xc9b8ff, 0xa9d8ff, 0xffe2c6, 0.2, 1.05); mats.push(blobMat);
  var blob = new THREE.Mesh(new THREE.SphereGeometry(1, 180, 140), blobMat); scene.add(blob);
  // palettes the blob cycles through when clicked
  var PALS = [[0xffc4da, 0xc9b8ff, 0xa9d8ff, 0xffe2c6], [0xbfe6d4, 0xa9d8ff, 0xfff0b8, 0xc9b8ff], [0xffe2c6, 0xffc4da, 0xfff0b8, 0xbfe6d4], [0xc9b8ff, 0xa9d8ff, 0xffc4da, 0xd6ecff]];
  var palI = 0, palT = PALS[0].map(function (c) { return new THREE.Color(c); });
  var jiggle = 0, spinX = 0, spinY = 0, tilt = 0;

  // burst particles for clicks
  var NB = 48, bpos = new Float32Array(NB * 3), bvel = [], bcol = new Float32Array(NB * 3), blife = 0;
  for (var q = 0; q < NB; q++) bvel.push(new THREE.Vector3());
  var bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.BufferAttribute(bpos, 3)); bgeo.setAttribute('color', new THREE.BufferAttribute(bcol, 3));
  var burstMat = new THREE.PointsMaterial({ size: 0.32, vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
  var burst = new THREE.Points(bgeo, burstMat); burst.frustumCulled = false; scene.add(burst);
  function doBurst() {
    var cs = PALS[palI].map(function (c) { return new THREE.Color(c); });
    for (var q = 0; q < NB; q++) {
      var d = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      bpos[q * 3] = blob.position.x + d.x * blob.scale.x; bpos[q * 3 + 1] = blob.position.y + d.y * blob.scale.x; bpos[q * 3 + 2] = blob.position.z + d.z * blob.scale.x;
      bvel[q].copy(d).multiplyScalar(0.06 + Math.random() * 0.08);
      var c = cs[q % 4]; bcol[q * 3] = c.r; bcol[q * 3 + 1] = c.g; bcol[q * 3 + 2] = c.b;
    }
    bgeo.attributes.color.needsUpdate = true; blife = 1;
  }

  // soft glow behind the blob
  function glowTex(rgb) {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d');
    var g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(' + rgb + ',.55)'); g.addColorStop(0.45, 'rgba(' + rgb + ',.22)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
  }
  function glow(rgb, s) { var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(rgb), transparent: true, depthWrite: false })); sp.scale.set(s, s, 1); scene.add(sp); return sp; }
  var glowA = glow('255,170,205', 11), glowB = glow('170,160,255', 9), glowC = glow('150,205,255', 8);

  // orbiting ring around the blob
  var ringMat = softMat(0xffffff, 0xffd6e6, 0xdcd2ff, 0xd6ecff, 0, 1); mats.push(ringMat);
  var ring = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.06, 24, 200), ringMat); scene.add(ring);
  var moons = [0, 1, 2].map(function (i) {
    var m = softMat([0xffc4da, 0xc9b8ff, 0xbfe6d4][i], 0xffffff, 0xffe2c6, 0xa9d8ff, 0.12, 1.6); mats.push(m);
    var s = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), m); s.scale.setScalar([0.32, 0.22, 0.26][i]); scene.add(s); return s;
  });

  // ---------- floating shapes down the page ----------
  var pal = [[0xffc4da, 0xffe2c6], [0xc9b8ff, 0xa9d8ff], [0xbfe6d4, 0xfff0b8], [0xa9d8ff, 0xffc4da], [0xffe2c6, 0xc9b8ff]];
  var seed = 11; function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  var DEPTH = 64, shapes = [];
  for (var i = 0; i < 14; i++) {
    var p = pal[i % pal.length], k = i % 4, geo, mat;
    if (k === 0) { geo = new THREE.SphereGeometry(1, 96, 72); mat = softMat(p[0], p[1], 0xffffff, p[1], 0.16, 1.3); }
    else if (k === 1) { geo = new THREE.TorusGeometry(0.75, 0.32, 48, 120); mat = softMat(p[0], p[1], 0xffffff, p[0]); }
    else if (k === 2) { geo = new THREE.CapsuleGeometry(0.42, 0.9, 24, 48); mat = softMat(p[0], p[1], 0xffffff, p[1]); }
    else { geo = new THREE.TorusGeometry(0.85, 0.12, 32, 140); mat = softMat(p[1], p[0], 0xffffff, p[0]); }
    mats.push(mat);
    var m = new THREE.Mesh(geo, mat), side = i % 2 ? 1 : -1;
    m.userData = { x: side * (5.2 + rnd() * 3), y: -7 - (i / 14) * (DEPTH - 8) + rnd() * 2, z: -2 - rnd() * 4, s: (k === 0 ? 0.7 : 0.9) + rnd() * 0.6, rs: (rnd() - 0.5), ph: rnd() * 6.28 };
    m.rotation.set(rnd() * 3, rnd() * 3, 0);
    scene.add(m); shapes.push(m);
  }

  // ---------- glowing dust ----------
  var dotTex = (function () { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'); var g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  var NP = 160, dpos = new Float32Array(NP * 3), dcol = new Float32Array(NP * 3), dc = [new THREE.Color(0xff9ec2), new THREE.Color(0xb3a0ff), new THREE.Color(0x8fc4ff), new THREE.Color(0xffc98f)];
  for (i = 0; i < NP; i++) { dpos[i * 3] = (rnd() - 0.5) * 22; dpos[i * 3 + 1] = 6 - rnd() * (DEPTH + 10); dpos[i * 3 + 2] = -1 - rnd() * 8; var cc = dc[i % 4]; dcol[i * 3] = cc.r; dcol[i * 3 + 1] = cc.g; dcol[i * 3 + 2] = cc.b; }
  var dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3)); dgeo.setAttribute('color', new THREE.BufferAttribute(dcol, 3));
  var dust = new THREE.Points(dgeo, new THREE.PointsMaterial({ size: 0.22, map: dotTex, vertexColors: true, transparent: true, opacity: 0.8, depthWrite: false }));
  scene.add(dust);

  // ---------- input ----------
  var mx = 0, my = 0, tx = 0, ty = 0, scrollP = 0, sp = 0, speed = 0, lastX = 0, lastY = 0;
  addEventListener('pointermove', function (e) {
    tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5;
    speed = Math.min(1, speed + (Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY)) / 400); lastX = e.clientX; lastY = e.clientY;
  }, { passive: true });
  function onScroll() { var max = document.documentElement.scrollHeight - innerHeight; scrollP = max > 0 ? scrollY / max : 0; }
  addEventListener('scroll', onScroll, { passive: true });

  // blob drag + click (canvas ignores pointer events, so hit-test in screen space)
  var blobNDC = new THREE.Vector3(), blobR = 0, overBlob = false, dragging = false, dMoved = 0, dLX = 0, dLY = 0;
  function isUI(el) { return el && el.closest && el.closest('a,button,input,textarea,.card,.nav,.filters'); }
  function hitBlob(e) {
    var nx = (e.clientX / innerWidth) * 2 - 1, ny = -(e.clientY / innerHeight) * 2 + 1;
    return Math.hypot((nx - blobNDC.x) * camera.aspect, ny - blobNDC.y) < blobR && !isUI(e.target);
  }
  addEventListener('pointerdown', function (e) {
    if (!hitBlob(e)) return;
    dragging = true; dMoved = 0; dLX = e.clientX; dLY = e.clientY; document.body.classList.add('grabbing');
  });
  addEventListener('pointermove', function (e) {
    if (dragging) {
      var dx = e.clientX - dLX, dy = e.clientY - dLY; dMoved += Math.abs(dx) + Math.abs(dy); dLX = e.clientX; dLY = e.clientY;
      spinY = dx * 0.006; spinX = dy * 0.006; e.preventDefault(); return;
    }
    var o = hitBlob(e); if (o !== overBlob) { overBlob = o; document.body.classList.toggle('on-blob', o); }
  });
  addEventListener('pointerup', function () {
    if (!dragging) return; dragging = false; document.body.classList.remove('grabbing');
    if (dMoved < 6) {
      jiggle = 1; palI = (palI + 1) % PALS.length; palT = PALS[palI].map(function (c) { return new THREE.Color(c); }); doBurst();
      window.dispatchEvent(new CustomEvent('blobpoke'));
    }
  });
  var lastSP = 0, scrollVel = 0, ndc = new THREE.Vector3();
  var mobile = false;
  function resize() { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); mobile = innerWidth < 800; onScroll(); }
  addEventListener('resize', resize); resize();

  // ---------- loop ----------
  var clock = new THREE.Clock(), poke = new THREE.Vector3(), inv = new THREE.Quaternion(), scr = new THREE.Vector3(), pokeS = 0;
  function loop() {
    requestAnimationFrame(loop);
    var t = reduce ? 0 : clock.getElapsedTime();
    mx += (tx - mx) * 0.05; my += (ty - my) * 0.05; sp += (scrollP - sp) * 0.08; speed *= 0.95;
    var camY = -sp * DEPTH;
    camera.position.set(mx * 1.0, camY - my * 0.6, 14); camera.lookAt(mx * 0.3, camY, 0);
    mats.forEach(function (m) { m.uniforms.uTime.value = t; });

    // blob: right of hero text, rises and shrinks as you scroll away
    var hp = Math.min(1, scrollY / innerHeight), hw = 4.41 * camera.aspect;
    var bx = mobile ? 0 : hw * 0.5, by = (mobile ? 2.5 : 0.2) + hp * 3, bs = (mobile ? 1.55 : 2.15 * Math.min(1, camera.aspect / 1.7)) * (1 - hp * 0.3);
    blob.position.set(bx, by, mobile ? -2 : 0);
    jiggle *= 0.965;
    blob.scale.setScalar(bs * (1 + jiggle * 0.09 * Math.sin(t * 18)));
    spinX *= 0.95; spinY *= 0.95;
    blob.rotation.y += (reduce ? 0 : 0.0025) + spinY; tilt += spinX; tilt += (my * 0.35 - tilt) * 0.02; blob.rotation.x = tilt;
    blobMat.uniforms.uAmp.value = 0.17 + speed * 0.12 + jiggle * 0.22 * (0.6 + 0.4 * Math.sin(t * 22)) + Math.min(0.12, Math.abs(scrollVel) * 0.6);
    ['c1', 'c2', 'c3', 'c4'].forEach(function (k, n) { blobMat.uniforms[k].value.lerp(palT[n], 0.05); });
    blobNDC.copy(blob.position).project(camera);
    ndc.copy(blob.position); ndc.x += bs * 1.15; ndc.project(camera); blobR = Math.abs(ndc.x - blobNDC.x) * camera.aspect;
    // burst particles
    if (blife > 0) {
      blife = Math.max(0, blife - 0.018); burstMat.opacity = blife;
      for (var q = 0; q < NB; q++) { bpos[q * 3] += bvel[q].x; bpos[q * 3 + 1] += bvel[q].y; bpos[q * 3 + 2] += bvel[q].z; bvel[q].multiplyScalar(0.97); bvel[q].y -= 0.0015; }
      bgeo.attributes.position.needsUpdate = true;
    }
    // the blob bulges gently toward the cursor when it is close
    scr.copy(blob.position).project(camera);
    var dx = (tx * 2) - scr.x, dy = (-ty * 2) - scr.y, near = Math.max(0, 1 - Math.hypot(dx * camera.aspect, dy) / 0.9);
    pokeS += (near * 0.28 - pokeS) * 0.08; blobMat.uniforms.uPokeS.value = pokeS;
    poke.set(dx * camera.aspect, dy, 0.8).normalize(); inv.copy(blob.quaternion).invert(); poke.applyQuaternion(inv); blobMat.uniforms.uPoke.value.copy(poke);

    glowA.position.set(bx - 1.2, by + 0.9, -3); glowB.position.set(bx + 1.4, by - 1.0, -3.2); glowC.position.set(bx + 0.2, by + 0.2, -3.6);
    var gs = bs / 2.15; glowA.scale.setScalar(11 * gs * (1 + Math.sin(t * 0.8) * 0.05)); glowB.scale.setScalar(9 * gs * (1 + Math.cos(t * 0.7) * 0.06)); glowC.scale.setScalar(8 * gs);
    ring.position.copy(blob.position); ring.scale.setScalar(bs / 2.15); ring.rotation.set(1.2 + my * 0.3, mx * 0.4, t * 0.12);
    moons.forEach(function (m, i) {
      var a = t * (0.35 + i * 0.12) + i * 2.1, r = (2.9 + i * 0.5) * bs / 2.15;
      m.position.set(bx + Math.cos(a) * r, by + Math.sin(a * 0.8) * r * 0.45, Math.sin(a) * r * 0.6);
    });

    scrollVel += ((scrollP - lastSP) * DEPTH - scrollVel) * 0.2; lastSP = scrollP;
    var cx = tx * 2, cy = -ty * 2;
    shapes.forEach(function (m) {
      var u = m.userData, b = Math.sin(t * 0.7 + u.ph) * 0.45;
      // shapes drift away from the cursor
      ndc.set(u.x, u.y + b, u.z).project(camera);
      var ddx = (ndc.x - cx) * camera.aspect, ddy = ndc.y - cy, dd = Math.hypot(ddx, ddy), push = Math.max(0, 1 - dd / 0.35);
      u.ox = (u.ox || 0) + ((dd > 0 ? ddx / dd : 0) * push * 1.6 - (u.ox || 0)) * 0.08;
      u.oy = (u.oy || 0) + ((dd > 0 ? ddy / dd : 0) * push * 1.6 - (u.oy || 0)) * 0.08;
      m.position.set(u.x - mx * 0.8 * u.s + u.ox, u.y + b + u.oy, u.z);
      m.scale.setScalar(u.s * (1 + Math.sin(t * 0.9 + u.ph) * 0.04 + push * 0.12));
      if (!reduce) { var sv = Math.abs(scrollVel) * 0.08 + push * 0.02; m.rotation.x += 0.002 + u.rs * 0.002 + sv; m.rotation.y += 0.003 + u.rs * 0.002 + sv; }
    });
    dust.position.y = reduce ? 0 : Math.sin(t * 0.2) * 0.6; dust.rotation.y = mx * 0.05;
    renderer.render(scene, camera);
  }
  loop();
})();
