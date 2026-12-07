// mqtt.js — un cliente MQTT 3.1.1 mínimo por WebSocket (QoS 0): lo justo para hablar con la sala del lobby de JXMod
// en el mismo broker público que usan la web y el nativo (red.rs). Conectar, suscribirse, publicar (con retención) y
// recibir; un ping cada 20 s y reconexión sola si se corta.
const te = new TextEncoder(), td = new TextDecoder();
const largo = (n) => { const b = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; b.push(d); } while (n > 0); return b; };
const cad = (s) => { const u = te.encode(s); return [u.length >> 8, u.length & 255, ...u]; };
const paquete = (tipo, cuerpo) => new Uint8Array([tipo, ...largo(cuerpo.length), ...cuerpo]);

export class Mqtt {
  constructor(url, id, { alMensaje, alConectar, testamento } = {}) {
    Object.assign(this, { url, id, alMensaje, alConectar, testamento, subs: new Set(), ws: null, vivo: false, cerrado: false, pid: 1, ping: null });
    this.abrir();
  }
  abrir() {
    if (this.cerrado) return;
    let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch (e) { this.reintentar(); return; }
    ws.binaryType = 'arraybuffer'; this.ws = ws; this.resto = new Uint8Array(0);
    ws.onopen = () => {
      const t = this.testamento; let flags = 0x02; const pay = [...cad(this.id)];
      if (t) { flags |= 0x04 | (t.retener ? 0x20 : 0); pay.push(...cad(t.tema), ...[0, t.dato.length], ...te.encode(t.dato)); }
      ws.send(paquete(0x10, [...cad('MQTT'), 4, flags, 0, 30, ...pay]));
    };
    ws.onmessage = (e) => this.leer(new Uint8Array(e.data));
    ws.onclose = () => { this.vivo = false; clearInterval(this.ping); this.reintentar(); };
    ws.onerror = () => { try { ws.close(); } catch { /* ya */ } };
  }
  reintentar() { if (!this.cerrado) setTimeout(() => this.abrir(), 2500); }
  leer(b) {
    const u = new Uint8Array(this.resto.length + b.length); u.set(this.resto); u.set(b, this.resto.length); let i = 0;
    while (i < u.length) {
      let n = 0, m = 1, k = i + 1, d; do { if (k >= u.length) { this.resto = u.slice(i); return; } d = u[k++]; n += (d & 127) * m; m *= 128; } while (d & 128);
      if (k + n > u.length) { this.resto = u.slice(i); return; }
      this.paquete(u[i], u.subarray(k, k + n)); i = k + n;
    }
    this.resto = new Uint8Array(0);
  }
  paquete(c, p) {
    const tipo = c >> 4;
    if (tipo === 2) { // CONNACK
      if (p[1] !== 0) return; this.vivo = true; for (const s of this.subs) this.enviarSub(s);
      clearInterval(this.ping); this.ping = setInterval(() => { try { this.ws.send(new Uint8Array([0xc0, 0])); } catch { /* nada */ } }, 20000);
      if (this.alConectar) this.alConectar();
    } else if (tipo === 3) { // PUBLISH
      const lt = (p[0] << 8) | p[1], tema = td.decode(p.subarray(2, 2 + lt)); let o = 2 + lt; if ((c >> 1) & 3) o += 2;
      if (this.alMensaje) this.alMensaje(tema, p.subarray(o));
    }
  }
  enviarSub(tema) { if (!this.vivo) return; const id = this.pid++ & 0xffff || 1; this.ws.send(paquete(0x82, [id >> 8, id & 255, ...cad(tema), 0])); }
  suscribir(tema) { this.subs.add(tema); this.enviarSub(tema); }
  publicar(tema, dato, retener = false) {
    if (!this.vivo) return false; const d = typeof dato === 'string' ? te.encode(dato) : dato;
    try { this.ws.send(paquete(0x30 | (retener ? 1 : 0), [...cad(tema), ...d])); return true; } catch { return false; }
  }
  cerrar() { this.cerrado = true; clearInterval(this.ping); try { if (this.vivo) this.ws.send(new Uint8Array([0xe0, 0])); this.ws.close(); } catch { /* nada */ } }
}
export const txt = (b) => td.decode(b);
