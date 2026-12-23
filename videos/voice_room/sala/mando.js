// Mando de la sala: window.sala.pinta(estado) dibuja un instante exacto (sin reloj real, sin azar).
(() => {
  document.body.classList.add('clean'); $('coins').checked = false; $('badge').checked = false;
  let dy = 0;
  sheet = function (y) { box(0, 0, 540, 960, 0, `rgba(0,0,0,${(.62 * (1 - clamp(dy / 700))).toFixed(3)})`); c.translate(0, dy); box(0, y, 540, 996 - y, 29, '#171717'); box(248, y + 15, 44, 5, 3, '#a3a3a3'); };
  const ESC = {
    pool: `const e=window.__e;cue=ball(e.blanca[0],e.blanca[1],0,white);foul=!!e.adentro;const C={3:'#f85749',11:'#f85749',8:'#202437',5:'#f88327',14:'#009d78'};
      balls=[cue,...(e.bolas||[]).map(([n,x,y])=>ball(x,y,n,C[n]||'#3887fd'))];turn=e.turno||0;aim=e.angulo??-1;power=e.fuerza||900;move=!!e.rodando;drag=null`,
    cards: `const e=window.__e;turn=e.turno;dir=e.sentido||1;pile=e.pila.map(p=>[...p]);hands=e.manos.map(h=>h.map(p=>[...p]));chosen=-1;fly=null;
      if(e.vuela&&T-e.vuela.t<.55){const v=e.vuela,[x,y]=v.de===me?[269,768]:loc(v.de);fly={p:v.carta,t:v.t,x,y,owner:v.de}}`,
    darts: `const e=window.__e;D=!e.real;points=seats().map(i=>e.puntos[i]||0);turn=e.turno||0;angle=e.angulo||0;hits=(e.clavos||[]).map(([j,bien])=>({a:pi/2-(pi/2-j*step),j,good:bien!==false}));flying=e.vuela!=null?T+e.vuela*.18:0;zoom=e.zumba!=null?T+e.zumba:0;last=e.ultimo||0;round=e.ronda||3`,
    tiles: `const e=window.__e;D=!e.real;turn=e.turno||0;chain=e.cadena.map(q=>[...q]);hands=e.manos.map(h=>h.map(q=>[...q]));deck=Array(e.pila??9).fill([0,1]);pending=-1;fly=null;
      if(e.va){const v=e.va,[x,y]=v.de===me?[270,780]:coord(v.de);fly={p:v.ficha,start:!!v.inicio,t:T-v.u*.5,x,y}}`,
    marbles: `const e=window.__e;D=!e.real;turn=e.turno||0;hands=e.manos.map(h=>h.map(q=>q&&[...q]));e.tablero.forEach((r,i)=>board[i]=r.slice());last=e.ultima||null;chosen=e.elegida??-1;go=null;if(e.va){const v=e.va;go={i:v.i,j:v.j,p:v.p,t:v.t,when:T-v.u*.8,duration:.8}}`,
    draw: `const e=window.__e;if(e.dibujo){prompts[0]=[e.palabra,['','',''],e.dibujo]}num=0;T=(e.avance-.03)*10.4;start=T-(60-e.reloj_s);answered=e.acierta??-1;miss=e.dice?e.dice[0]:-1;guessLine=e.dice?e.dice[1]:'';talkUntil=e.dice?T+1:0`,
  };
  window.sala = {
    async elenco(L) {
      await Promise.all(L.map(async ([n, src], i) => { const im = new Image(); im.src = src; await im.decode(); Object.assign(slots[i], { n, img: im }); }));
      await Promise.all([400, 500, 600, 700, 800, 900].map(w => document.fonts.load(w + ' 20px Poppins'))); await document.fonts.ready; await Promise.all(Object.values(art).map(i => i.decode().catch(() => 0)));
    },
    lienzo: cv,
    // e: {t, n, yo, voz, linea, lobby:[listos], fin:{orden,puntos,sube}, regalo, …estado del juego}
    pinta(e) {
      __reloj(100 + e.t); __semilla(9); window.__e = e; window.__esc = e.libre ? '' : ESC[file] || '';
      if (rosterN !== e.n) rosterN = e.n; me = e.yo || 0; artist = e.artista ?? 2; winner = e.gana ?? 0; loser = seats().find(i => i !== winner);
      D = true; auto = false; paused = true; overlay = false; panel = ''; startAt = 0; muted = !!e.mudo; T = e.T ?? e.t; until = 0; message = ''; if (e.cartel) { message = e.cartel; until = T + .7; } fx = []; done = ''; matchOrder = []; scroll = e.corre || 0; lastVoice = -9;
      giftLog = []; giftTimer = 0; if (e.regalo) { giftLog = [{ from: e.regalo[0], to: e.regalo[1], g: e.regalo[2], n: e.regalo[3] || 1, t: clock() }]; giftTimer = clock() + 1; }
      roomWait = !!e.lobby; ready = e.lobby ? e.lobby.slice() : [];
      if (!roomWait && e.hueco == null) game.scene();
      voice = e.voz ?? -1; words = e.linea || ''; $('speaker').value = e.voz == null ? '-2' : '-1'; $('talk').checked = !!e.linea; if (e.voz != null && $('speaker').value !== '-1') $('speaker').value = '-1';
      dy = 0; if (e.fin) { done = 'x'; roundWin = e.fin.orden[0]; matchOrder = e.fin.orden; resultScores = e.fin.puntos || []; dy = (1 - (e.fin.sube ?? 1)) * 760; if (T >= 12) T = 11.9; } else if (T >= 12) T = 11.9;
      $('roomId').value = e.id || '777777'; const [cx, cy, z, giro] = e.cam || [270, 480, 1, 0];
      const base = () => { c.setTransform(2, 0, 0, 2, 0, 0); c.lineJoin = c.lineCap = 'round'; }, cam = () => { base(); c.translate(270, 480); c.rotate((giro || 0) * Math.PI / 180); c.scale(z, z); c.translate(-cx, -cy); };
      const sinFondo = f => { const g = c.fillRect; c.fillRect = () => {}; try { f(); } finally { delete c.fillRect; void g; } };
      base(); c.globalAlpha = 1; c.clearRect(0, 0, 540, 960);
      if (e.hueco != null) {                                    // la interfaz real alrededor del 3D: hueco 0 = la tarjeta del juego, 1 = pantalla completa
        const k = e.hueco, l = (p, q) => p + (q - p) * k, r = [l(20, 0), l(149, 0), l(500, 540), l(704, 960)], par = e.partes || 'todo';
        if (k < 1) { header(); c.save(); c.globalCompositeOperation = 'destination-out'; box(r[0], r[1], r[2], r[3], 24 * (1 - k), '#000'); c.restore(); }
        const av = c.globalAlpha; c.globalAlpha = av * k; if (par !== 'abajo') { c.fillStyle = grad(0, 0, 0, 175, '#0a0714d8', '#0a071490', '#0a071400'); c.fillRect(0, 0, 540, 175); }
        c.fillStyle = grad(0, 800, 0, 960, '#0a071400', '#0a0714c8'); c.fillRect(0, 800, 540, 160); c.globalAlpha = av;
        if (par !== 'abajo') sinFondo(header); sinFondo(bottom); if (e.regalo) sinFondo(giftBanner); return;
      }
      if (e.cam) { c.fillStyle = '#171717'; c.fillRect(0, 0, 540, 960); }
      if (e.lupa) {                                             // la interfaz quieta y sólo el juego se acerca
        const [x, y, zz, g] = e.lupa; header(); c.save(); box(20, 149, 500, 704, 24, null); c.clip(); c.translate(270, 501); c.rotate((g || 0) * Math.PI / 180); c.scale(zz, zz); c.translate(-x, -y); showMatch();
        if (e.encima) (0, eval)(e.encima)(c, e, { box, dot, labelText, line, face, icon, grad }); c.restore(); bottom(); popup(); return;
      }
      cam(); render(); if (e.encima) { cam(); (0, eval)(e.encima)(c, e, { box, dot, labelText, line, face, icon, grad }); }
    },
  };
})();
