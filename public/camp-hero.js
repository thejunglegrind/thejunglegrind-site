/* Fight camp hero: FIGHT CAMP rises behind the two fighters and lights them like the sun.
   Sky, letters, trees and fighters are separate layers. The light rays are cut by the fighters' outlines.
   Without WebGL the plain layers under the canvas stay as they are. */
(function () {
  var hero = document.querySelector('.fc-hero'), cv = document.getElementById('fc-light'), h1 = hero && hero.querySelector('h1');
  if (!hero || !cv || !h1 || !window.WebGLRenderingContext) return;
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = cv.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) { hero.classList.remove('wait'); return; }
  var small = Math.min(screen.width, innerWidth) < 760;

  var VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}';
  var HEAD = 'precision highp float;varying vec2 v;uniform sampler2D sky,map,txt,ray;uniform vec4 crop;uniform vec2 res,sun;uniform vec4 off;uniform vec2 pan;uniform float t,rise,glow;' +
    'vec2 im(vec2 p,float o,float k){return crop.xy+(p-vec2(pan.x*k,o+pan.y*k))*crop.zw;}' +
    'float M(vec2 u,float i){u=clamp(u,vec2(.002),vec2(.998));return texture2D(map,vec2((u.x+i)/3.,u.y)).r;}' +
    'float T(vec2 p){vec2 q=p-vec2(pan.x*.2,off.y+pan.y*.2+(1.-rise)*.42);if(q.y<0.||q.y>1.)return 0.;return texture2D(txt,vec2(q.x,q.y)).r;}';
  // 1: only what gives light, with the fighters and trees cut out of it
  var F1 = HEAD + 'void main(){float f=max(M(im(v,off.w,1.),0.),M(im(v,off.z,.5),2.));vec2 u=im(v,off.x,.1);float hz=exp(-pow((u.y-sun.y)*9.,2.));gl_FragColor=vec4(vec3((T(v)*(.35+.65*rise)+hz*.34)*(1.-f)*glow),1.);}';
  // 2: smear that light away from the sun
  var F2 = 'precision highp float;varying vec2 v;uniform sampler2D ray;uniform vec2 at;uniform float len;void main(){vec2 p=vec2(v.x,1.-v.y),d=(at-p)*len/22.;float s=0.,w=1.,n=0.;for(int i=0;i<22;i++){s+=texture2D(ray,p).r*w;n+=w;w*=.93;p+=d;}gl_FragColor=vec4(vec3(s/n),1.);}';
  // 3: the picture
  var F3 = HEAD + 'uniform vec2 px;uniform float k;float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}' +
    'void main(){vec2 us=im(v,off.x,.1);vec3 c=texture2D(sky,clamp(us,.002,.998)).rgb;c*=mix(.42,1.08,glow);' +
    'float r=texture2D(ray,vec2(v.x,1.-v.y)).r;' +
    'c+=vec3(1.,.42,.10)*r*.55;' +
    'float x=T(v);vec2 tq=v-vec2(0.,off.y);vec3 hot=mix(vec3(1.,.97,.87),vec3(1.,.84,.50),smoothstep(sun.x-.34,sun.x+.06,tq.y));' +
    'c=mix(c,hot*mix(.75,1.06,glow),x);' +
    'vec2 um=im(v,off.z,.5);float m=M(um,2.);float ml=M(um+vec2(0.,-.004),2.);c=mix(c,vec3(.10,.030,.028)+vec3(.9,.32,.07)*max(m-ml,0.)*.5,m);' +
    'vec2 uf=im(v,off.w,1.);float f=M(uf,0.),d=M(uf,1.);' +
    'vec2 L=normalize(vec2(.5,sun.x)-v+.0001);vec2 q=vec2(L.x*.55,-abs(L.y)*.6-.4)*crop.zw/px*k;float e=f*(1.-M(uf+q*1.5,0.))*.6+f*(1.-M(uf+q*3.,0.))*.4;float e2=f*(4.-M(uf+q*5.,0.)-M(uf+q*8.,0.)-M(uf+q*12.,0.)-M(uf+q*17.,0.))*.25;' +
    'vec3 body=vec3(.030,.016,.022)+vec3(.52,.26,.18)*d*.95*(.55+.45*glow);' +
    'body+=(vec3(1.,.70,.34)*e*1.1+vec3(.95,.25,.04)*e2*.40)*(.25+.75*glow);' +
    'c=mix(c,body,f);' +
    'c+=vec3(1.,.46,.13)*r*mix(.0,.30,max(f,m));' +
    'float vg=smoothstep(1.25,.35,length((v-vec2(.5,.42))*vec2(1.05,.95)));c*=mix(.58,1.,vg);' +
    'c*=mix(1.,.35,smoothstep(.62,.95,v.y));c=mix(c,vec3(.031,.145,.102),smoothstep(.90,1.,v.y));' +
    'c+=(h(v*px+fract(t)*61.)-.5)*.045;gl_FragColor=vec4(c,1.);}';
  // embers
  var VP = 'attribute vec4 s;uniform float t,glow,dpr;uniform vec2 pan;varying float b;void main(){float y=fract(s.y+t*(.012+.03*s.z));float x=s.x+sin(t*(.3+s.z)+s.w*6.3)*.025+pan.x*(.6+s.z);b=glow*smoothstep(0.,.18,y)*smoothstep(1.,.55,y)*(.45+.55*sin(t*(1.4+3.*s.z)+s.w*40.));gl_Position=vec4(x*2.-1.,y*2.-1.+.1,0.,1.);gl_PointSize=(1.2+4.2*s.z*s.z)*dpr;}';
  var FP = 'precision mediump float;varying float b;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.55,.18)*max(b,0.)*pow(max(1.-d,0.),1.6),1.);}';

  function prog(vs, fs) {
    var p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (k) { var s = gl.createShader(k[0]); gl.shaderSource(s, k[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.linkProgram(p); var u = {}; p.u = function (n) { return u[n] || (u[n] = gl.getUniformLocation(p, n)); }; return p;
  }
  var P1, P2, P3, PP;
  try { P1 = prog(VS, F1); P2 = prog(VS, F2); P3 = prog(VS, F3); PP = prog(VP, FP); } catch (e) { console.warn('camp hero', e); hero.classList.remove('wait'); return; }
  var quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var N = small ? 46 : 90, seeds = new Float32Array(N * 4); for (var i = 0; i < N * 4; i++) seeds[i] = Math.random();
  var dots = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, dots); gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
  function tex(unit, src) {
    var x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x);
    [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (k) { gl.texParameteri(gl.TEXTURE_2D, k[0], k[1]); });
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); return x;
  }
  function load(src) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = src; }); }

  var W, H, w, h, bw, bh, crop, sunY, textTex, fb = [], words = document.createElement('canvas'), RATIO = 1080 / 1766;
  function size() {
    w = hero.clientWidth; h = hero.clientHeight; if (!w) return;
    var d = Math.min(devicePixelRatio || 1, 2), cap = small ? 1080 : 1680; if (w * d > cap) d = cap / w;
    W = cv.width = Math.round(w * d); H = cv.height = Math.round(h * d); cv.dpr = d;
    // same framing as the CSS layers: object-fit cover in a box a little larger than the hero
    var cs = getComputedStyle(hero.querySelector('.fc-front')), pos = cs.objectPosition.split(' ').map(parseFloat);
    var BW = w * 1.04, BH = h * 1.14, s = Math.max(BW * 1, BH * RATIO), iw = s, ih = s / RATIO;
    var x0 = -.02 * w - (iw - BW) * pos[0] / 100, y0 = -.04 * h - (ih - BH) * pos[1] / 100;
    crop = [-x0 / iw, -y0 / ih, w / iw, h / ih];
    // letters, drawn where the real headline stands
    words.width = W; words.height = H; var c = words.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff';
    var f = getComputedStyle(h1), fs = parseFloat(f.fontSize), lh = parseFloat(f.lineHeight), top = h1.offsetTop, lines = w <= 760 ? ['FIGHT', 'CAMP'] : ['FIGHT CAMP'];
    c.font = '400 ' + fs * d + 'px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    lines.forEach(function (l, k) { c.fillText(l, W / 2, (top + lh * k + lh * .5 + fs * .355) * d); });
    sunY = (top + lh * lines.length) / h;
    if (textTex) gl.deleteTexture(textTex); textTex = tex(2, words);
    fb.forEach(function (o) { gl.deleteFramebuffer(o.f); gl.deleteTexture(o.t); });
    bw = Math.round(W / 3); bh = Math.round(H / 3);
    fb = [3, 4].map(function (u) { var t = tex(u); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, bw, bh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); var f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { f: f, t: t, u: u }; });
  }
  function full(p) { gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); var a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); }
  function common(p, t, rise, glow, s) {
    gl.uniform1i(p.u('sky'), 0); gl.uniform1i(p.u('map'), 1); gl.uniform1i(p.u('txt'), 2); gl.uniform4fv(p.u('crop'), crop);
    gl.uniform4f(p.u('off'), s * .32, s * .20, s * .11, -s * .06); gl.uniform2f(p.u('pan'), mx * .022, my * .012);
    gl.uniform2f(p.u('sun'), sunY + s * .2, .395); gl.uniform1f(p.u('t'), t); gl.uniform1f(p.u('rise'), rise); gl.uniform1f(p.u('glow'), glow);
  }
  var mx = 0, my = 0, tx = 0, ty = 0, start = 0, live = true, asked = false, ready = false;
  function draw(now) {
    asked = false; if (!ready) return; if (!start) start = now;
    var t = (now - start) / 1000, k = still ? 1 : Math.min(1, t / 2.6), rise = 1 - Math.pow(1 - k, 4), g = still ? 1 : Math.min(1, Math.max(0, (t - .5) / 2.2)); g = g * g * (3 - 2 * g);
    if (!still) g *= 1 + .16 * Math.exp(-Math.pow((t - 2.7) * 2.2, 2)) + .05 * Math.sin(t * .9);
    mx += (tx - mx) * .06; my += (ty - my) * .06;
    var s = Math.max(0, Math.min(1, scrollY / h)), lx = .5 + mx * .10 + (still ? 0 : Math.sin(t * .22) * .05), ly = sunY + .09;
    gl.disable(gl.BLEND); gl.viewport(0, 0, bw, bh);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb[0].f); full(P1); common(P1, t, rise, g, s); gl.drawArrays(gl.TRIANGLES, 0, 3);
    [[1, 0, .55], [0, 1, .16]].forEach(function (q) { gl.bindFramebuffer(gl.FRAMEBUFFER, fb[q[0]].f); full(P2); gl.uniform1i(P2.u('ray'), fb[q[1]].u); gl.uniform2f(P2.u('at'), lx, 1 - ly); gl.uniform1f(P2.u('len'), q[2]); gl.drawArrays(gl.TRIANGLES, 0, 3); });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
    full(P3); common(P3, still ? 0 : t, rise, g, s); gl.uniform1i(P3.u('ray'), fb[0].u); gl.uniform2f(P3.u('px'), W, H); gl.uniform1f(P3.u('k'), cv.dpr); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!still) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(PP); gl.bindBuffer(gl.ARRAY_BUFFER, dots); var a = gl.getAttribLocation(PP, 's'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 0, 0); gl.uniform1f(PP.u('t'), t); gl.uniform1f(PP.u('glow'), g); gl.uniform1f(PP.u('dpr'), cv.dpr); gl.uniform2f(PP.u('pan'), mx * .02, 0); gl.drawArrays(gl.POINTS, 0, N); }
    if (!cv.classList.contains('on')) { cv.classList.add('on'); setTimeout(function () { hero.classList.remove('wait'); }, 700); } if (live && !still && !hero.frozen) ask();
  }
  function ask() { if (!asked) { asked = true; requestAnimationFrame(draw); } }
  hero.wake = ask;
  Promise.all([load('/img/camp/sky2.webp'), load('/img/camp/map-' + (small ? 's' : 'l') + '.webp'), document.fonts ? document.fonts.load('400 100px "Lilita One"', 'FIGHT CAMP') : 0]).then(function (r) {
    tex(0, r[0]); tex(1, r[1]); size(); ready = true; ask();
  }).catch(function () { hero.classList.remove('wait'); });
  var last = innerWidth; addEventListener('resize', function () { if (ready && (innerWidth !== last || !small)) { last = innerWidth; size(); ask(); } });
  addEventListener('scroll', function () { if (live) ask(); }, { passive: true });
  if (matchMedia('(hover: hover)').matches) hero.addEventListener('pointermove', function (e) { tx = e.clientX / w - .5; ty = e.clientY / h - .5; ask(); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { live = e[0].isIntersecting; if (live) ask(); }).observe(hero);
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); ready = false; cv.classList.remove('on'); });
})();
