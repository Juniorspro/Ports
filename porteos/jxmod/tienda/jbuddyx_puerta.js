// ---------------- la puerta de JBuddyX: su conexión fija con Discord ----------------
// Un Durable Object («PuertaJB», uno solo: «principal») que mantiene abierto el WebSocket del gateway con el token de
// JBuddyX (JBUDDYX_TOKEN), late, se identifica y reparte lo que llega a jbuddyx.js:
//   · MESSAGE_CREATE → cuenta los mensajes de quien se vinculó (y las capturas, links de Rezona y respuestas), y contesta
//     si lo mencionan en el canal de JBuddys;
//   · MESSAGE_REACTION_ADD → la misión de reaccionar.
// Intents: GUILDS, GUILD_MESSAGES, GUILD_MESSAGE_REACTIONS y MESSAGE_CONTENT (si Discord cierra con 4014 porque ese permiso
// no está, se reconecta sin él: andan las reacciones y las menciones, pero no se cuentan mensajes).
// Además hace los trabajos largos del Worker (/ask espera a la IA: un pedido común se cortaba): POST /ask. Y se entera de
// quién se vinculó o desvinculó (POST /olvidar) para no usar datos viejos.
// Es independiente de PuertaJX (JXBot): otra clase, otro binding (JB_PUERTA), otro token.
// Si se corta, una alarma cada minuto (y el cron de cada 10) la vuelve a abrir; si el Worker le pasa otra versión (?v=),
// cierra y se reinicia, igual que PuertaJX.
import { dcb, procesarMensaje, procesarReaccion, manejarMencion, contestarAsk, crearMem, olvidarJugador, bienvenidaMiembro, registrarComandosEn } from './jbuddyx.js';

const GATEWAY = 'https://gateway.discord.gg/?v=10&encoding=json';
const GUILDS = 1 << 0, GUILD_MEMBERS = 1 << 1, GUILD_MESSAGES = 1 << 9, GUILD_MESSAGE_REACTIONS = 1 << 10, MESSAGE_CONTENT = 1 << 15;
const NO_REINTENTAR = new Set([4004, 4010, 4011, 4012, 4013]);

async function abrirGateway() {
  const r = await fetch(GATEWAY, { headers: { Upgrade: 'websocket' } });
  if (!r.webSocket) throw new Error('el gateway no abrió el WebSocket: ' + r.status);
  r.webSocket.accept(); return r.webSocket;
}

export class PuertaJB {
  constructor(state, env) {
    this.state = state; this.env = env; this.ws = null; this.hb = null; this.seq = null; this.ack = true; this.yo = null;
    this.listo = false; this.ultimo = 0; this.sinContenido = false; this.sinMiembros = false; this.sistema = new Map(); this.app = null; this.registrados = new Set(); this.bienvenidas = 0; this.parado = null; this.eventos = 0; this.mensajes = 0; this.reacciones = 0; this.contados = 0; this.desde = 0;
    this.mem = crearMem(); this.abrir = env.__abrirWs || abrirGateway;
  }
  falla(e, donde) { this.error = String((e && e.stack) || e).slice(0, 500); this.errorT = Date.now(); console.error('puertaJB ' + donde, e); }
  async fetch(req) {
    const u = new URL(req.url), p = u.pathname, v = u.searchParams.get('v'), mia = this.env.CF_VERSION_METADATA && this.env.CF_VERSION_METADATA.id;
    if (v && mia && v !== mia) { this.cerrar(); this.state.abort('hay una versión nueva del bot'); }
    if (p === '/olvidar' && req.method === 'POST') { olvidarJugador(this.mem, (await req.text()).trim()); return new Response('ok'); }
    if (p === '/ask' && req.method === 'POST') {   // (el trabajo de /ask que manda el Worker: se acepta enseguida y se hace acá)
      const j = await req.json();
      this.asegurar().catch(() => {});
      contestarAsk(this.env, j).then(() => { this.preguntas = (this.preguntas || 0) + 1; }).catch((e) => this.falla(e, 'ask'));
      return new Response('ok', { status: 202 });
    }
    if (p === '/asegurar' || p === '/diag') { await this.asegurar(); if (!(await this.state.storage.getAlarm())) await this.state.storage.setAlarm(Date.now() + 60e3); }
    let api;
    if (p === '/diag') { try { const me = await dcb(this.env, 'GET', '/users/@me'); api = 'ok: ' + me.username; } catch (e) { api = 'error: ' + String(e.message).slice(0, 300); } }
    return new Response(JSON.stringify({ version: mia || null, conectado: !!(this.ws && this.listo), lee_texto: !this.sinContenido, recibe_miembros: !this.sinMiembros, bienvenidas: this.bienvenidas, desde: this.desde, eventos: this.eventos, mensajes: this.mensajes, contados: this.contados, reacciones: this.reacciones, preguntas: this.preguntas || 0, error: this.error || null, error_t: this.errorT || null, parado: this.parado, api }), { headers: { 'Content-Type': 'application/json' } });
  }
  async alarm() { await this.asegurar(); await this.state.storage.setAlarm(Date.now() + 60e3); }
  async asegurar() {
    if (this.parado || !this.env.JBUDDYX_TOKEN) return;
    if (this.ws && Date.now() - this.ultimo < 120e3) return;
    await this.conectar();
  }
  async conectar() {
    this.cerrar();
    const ws = await this.abrir(); this.ws = ws; this.ultimo = Date.now(); this.listo = false; this.ack = true;
    ws.addEventListener('message', (e) => { if (this.ws === ws) this.evento(e.data).catch((er) => this.falla(er, 'evento')); });
    ws.addEventListener('close', (e) => {
      if (this.ws !== ws) return; this.ws = null; this.listo = false; clearInterval(this.hb);
      // (un permiso que el bot no tiene en el portal de Discord: primero se deja el de miembros —la bienvenida—, después el del texto)
      if (e.code === 4014 && !this.sinMiembros) { this.sinMiembros = true; this.conectar().catch(() => {}); return; }
      if (e.code === 4014 && !this.sinContenido) { this.sinContenido = true; this.conectar().catch(() => {}); return; }
      if (NO_REINTENTAR.has(e.code)) { this.parado = 'Discord cerró con ' + e.code; return; }
      setTimeout(() => this.asegurar().catch(() => {}), 3000 + Math.random() * 4000);
    });
  }
  cerrar() { clearInterval(this.hb); if (this.ws) { const w = this.ws; this.ws = null; try { w.close(1000, 'reconecto'); } catch (e) { /* ya estaba */ } } }
  enviar(o) { if (this.ws) this.ws.send(JSON.stringify(o)); }
  latir() { if (!this.ack) { this.conectar().catch(() => {}); return; } this.ack = false; this.enviar({ op: 1, d: this.seq }); }
  async evento(data) {
    const p = JSON.parse(data); this.ultimo = Date.now(); this.eventos++;
    if (p.s != null) this.seq = p.s;
    if (p.op === 10) {
      clearInterval(this.hb); const cada = p.d.heartbeat_interval;
      setTimeout(() => this.latir(), Math.random() * cada); this.hb = setInterval(() => this.latir(), cada);
      this.enviar({ op: 2, d: { token: this.env.JBUDDYX_TOKEN, intents: GUILDS | GUILD_MESSAGES | GUILD_MESSAGE_REACTIONS | (this.sinContenido ? 0 : MESSAGE_CONTENT) | (this.sinMiembros ? 0 : GUILD_MEMBERS),
        properties: { os: 'linux', browser: 'jbuddyx', device: 'jbuddyx' },
        presence: { status: 'online', afk: false, since: null, activities: [{ type: 4, name: 'Custom Status', state: '🐾 /tasks · misiones de JBuddys' }] } } });
    } else if (p.op === 11) this.ack = true;
    else if (p.op === 1) this.latir();
    else if (p.op === 7 || p.op === 9) { setTimeout(() => this.conectar().catch(() => {}), 1000 + Math.random() * 4000); }
    else if (p.op === 0) {
      if (p.t === 'READY') { this.yo = p.d.user.id; this.app = (p.d.application && p.d.application.id) || null; this.listo = true; this.desde = Date.now(); }
      else if (p.t === 'GUILD_CREATE') {   // (el canal del sistema, para la bienvenida; y los comandos de ese servidor, una vez)
        const g = p.d; if (g.system_channel_id) this.sistema.set(g.id, g.system_channel_id);
        if (this.app && !this.registrados.has(g.id)) { this.registrados.add(g.id); registrarComandosEn(this.env, this.app, g.id).catch((e) => this.falla(e, 'comandos')); }
      }
      else if (p.t === 'GUILD_MEMBER_ADD') { this.bienvenidas++; bienvenidaMiembro(this.env, p.d, this.sistema.get(p.d.guild_id)).catch((e) => this.falla(e, 'bienvenida')); }
      else if (p.t === 'MESSAGE_CREATE') {
        this.mensajes++; const md = p.d;
        if (!this.sinContenido) procesarMensaje(this.env, md, this.mem).then((r) => { if (r && r.contado) this.contados++; }).catch((e) => this.falla(e, 'mensaje'));
        manejarMencion(this.env, md, this.yo, this.mem).catch((e) => this.falla(e, 'mención'));
      }
      else if (p.t === 'MESSAGE_REACTION_ADD') { this.reacciones++; procesarReaccion(this.env, p.d, this.mem, this.yo).catch((e) => this.falla(e, 'reacción')); }
    }
  }
}
