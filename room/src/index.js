// 部屋コードの中つぎ（Cloudflare Workers + Durable Objects）
// - 部屋ごとに、押したボタンや書いた答えを「来た順」に番号をつけて、部屋の人にくばるだけ。ゲームのルールは知らない
//   （だから、ゲームを足しても、ここは直さなくてよい）
// - 覚えておくのは、部屋の人の呼び名・今のゲームの記録だけ。さいごに使ってから24時間で全部消える
// - IPアドレスやメールアドレスは保存しない
import { DurableObject } from "cloudflare:workers";

const KEEP = 24 * 3600e3;     // さいごに使ってから消えるまで
const MAX_MEM = 20;           // 1部屋の人数
const MAX_MSG = 320000;       // 1回に送れる大きさ（声・絵が入る）
const MAX_LOG = 4000;         // 1ゲームの記録の数
const MAX_SUM = 24e6;         // 1ゲームの記録の大きさの合計
const CODE = /^\d{5}$/, TOK = /^[a-z0-9]{24,40}$/, GAME = /^[a-z0-9-]{1,30}$/;

const okOrigin = (o, env) => !!o && String(env.ORIGINS || "").split(",").map((x) => x.trim()).includes(o);
const json = (b, s, o) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Access-Control-Allow-Origin": o || "null", "Vary": "Origin", "Cache-Control": "no-store" } });

// 番号の当てずっぽうをおくらせる（この機械の中だけで数える。保存しない）
const hits = new Map();
function tooMany(ip, max) {
  const now = Date.now(), a = (hits.get(ip) || []).filter((t) => now - t < 60e3);
  a.push(now); hits.set(ip, a.slice(-max - 1)); if (hits.size > 5000) hits.clear();
  return a.length > max;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url), origin = req.headers.get("Origin"), ok = okOrigin(origin, env);
    if (url.pathname === "/") return new Response("べんりツール箱の部屋コードの中つぎです。動いています。", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
    if (!ok) return json({ error: "origin" }, 403);
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST", "Access-Control-Max-Age": "86400", "Vary": "Origin" } });
    const ip = req.headers.get("CF-Connecting-IP") || "?";
    if (url.pathname === "/room/new" && req.method === "POST") {
      if (tooMany("n" + ip, 10)) return json({ error: "busy" }, 429, origin);
      for (let i = 0; i < 12; i++) {
        const code = String(10000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 90000));
        if (await env.ROOM.get(env.ROOM.idFromName(code)).claim()) return json({ code }, 200, origin);
      }
      return json({ error: "full" }, 503, origin);
    }
    if (url.pathname === "/room/ws") {
      const code = url.searchParams.get("code") || "";
      if (!CODE.test(code) || req.headers.get("Upgrade") !== "websocket") return json({ error: "bad" }, 400, origin);
      if (tooMany("w" + ip, 60)) return json({ error: "busy" }, 429, origin);
      return env.ROOM.get(env.ROOM.idFromName(code)).fetch(req);
    }
    return json({ error: "notfound" }, 404, origin);
  },
};

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.ready = false;
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    this.rate = new WeakMap();
  }
  tables() {
    if (this.ready) return;
    this.sql.exec("CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS log(q INTEGER PRIMARY KEY, e TEXT)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS mem(id INTEGER PRIMARY KEY, tok TEXT, name TEXT)");
    this.ready = true;
  }
  get(k, d = null) { const r = this.sql.exec("SELECT v FROM kv WHERE k=?", k).toArray(); return r.length ? JSON.parse(r[0].v) : d; }
  set(k, v) { this.sql.exec("INSERT OR REPLACE INTO kv VALUES(?,?)", k, JSON.stringify(v)); }
  async exists() { return (await this.ctx.storage.getAlarm()) !== null; }
  async touch(force) { const a = await this.ctx.storage.getAlarm(); if (force || a === null || a - Date.now() < KEEP - 3600e3) await this.ctx.storage.setAlarm(Date.now() + KEEP); }
  // 空いている番号なら、部屋を作る
  async claim() {
    if (await this.exists()) return false;
    this.tables(); await this.touch(true); this.set("ep", 0); return true;
  }
  async alarm() {
    for (const ws of this.ctx.getWebSockets()) try { ws.close(4004, "end"); } catch {}
    this.ready = false; await this.ctx.storage.deleteAll();
  }
  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server);
    if (!(await this.exists())) { server.send('{"m":"no","r":"none"}'); server.close(4001, "none"); }
    return new Response(null, { status: 101, webSocket: client });
  }
  socks() { return this.ctx.getWebSockets().filter((w) => { try { return w.readyState === 1 && w.deserializeAttachment(); } catch { return false; } }); }
  all(o, no) { const s = JSON.stringify(o); for (const w of this.socks()) if (w !== no) try { w.send(s); } catch {} }
  who(no) {
    const on = new Set(this.socks().filter((w) => w !== no).map((w) => w.deserializeAttachment().id));
    return { m: "who", host: this.get("host", 0), mem: this.sql.exec("SELECT id,name FROM mem ORDER BY id").toArray().map((x) => ({ id: x.id, name: x.name, on: on.has(x.id) })) };
  }
  async webSocketMessage(ws, raw) {
    if (typeof raw !== "string" || raw.length > MAX_MSG) return ws.close(4009, "big");
    const now = Date.now(), r = this.rate.get(ws) || { t: now, n: 0 };
    if (now - r.t > 10e3) { r.t = now; r.n = 0; } r.n++; this.rate.set(ws, r); if (r.n > 80) return ws.close(4008, "fast");
    let d; try { d = JSON.parse(raw); } catch { return; } if (!d || typeof d !== "object") return;
    if (!(await this.exists())) return ws.close(4001, "none");
    this.tables();
    const at = ws.deserializeAttachment();
    if (d.m === "hi") return this.hi(ws, d);
    if (!at) return;
    const me = at.id, host = this.get("host", 0) === me;
    if (d.m === "e" && d.e && typeof d.e === "object" && !Array.isArray(d.e)) {
      if (d.ep !== this.get("ep", 0) || !this.get("cfg")) return;
      const q = (this.sql.exec("SELECT MAX(q) AS m FROM log").one().m || 0) + 1, e = { ...d.e, u: me, h: host ? 1 : 0, t: now }, s = JSON.stringify(e), sum = this.get("sum", 0) + s.length;
      if (q > MAX_LOG || sum > MAX_SUM) return ws.send('{"m":"no","r":"long"}');
      this.sql.exec("INSERT INTO log VALUES(?,?)", q, s); if (s.length > 5000 || q % 20 === 0) this.set("sum", sum);
      this.all({ m: "e", ep: d.ep, q, e }); return this.touch();
    }
    if (d.m === "name") { this.sql.exec("UPDATE mem SET name=? WHERE id=?", this.name(d.name, me), me); return this.all(this.who()); }
    if (d.m === "leave") { ws.serializeAttachment(null); this.out(me); try { ws.close(1000, "bye"); } catch {} return; }
    if (d.m === "take") { // 部屋を作った人がいなくなったときに、かわる
      if (!this.socks().some((w) => w.deserializeAttachment().id === this.get("host", 0))) { this.set("host", me); this.all(this.who()); } return;
    }
    if (!host) return;
    if (d.m === "kick" && Number.isInteger(d.id) && d.id !== me) { for (const w of this.socks()) if (w.deserializeAttachment().id === d.id) { try { w.send('{"m":"no","r":"kick"}'); w.serializeAttachment(null); w.close(4003, "kick"); } catch {} } return this.out(d.id); }
    if (d.m === "game" && GAME.test(String(d.id))) { this.stop(); this.set("game", d.id); this.all({ m: "game", id: d.id, ep: this.get("ep", 0) }); return this.touch(); }
    if (d.m === "stop") { this.stop(); return this.all({ m: "stop", ep: this.get("ep", 0) }); }
    if (d.m === "start" && d.cfg && typeof d.cfg === "object" && JSON.stringify(d.cfg).length < 60000) {
      this.stop(); const cfg = { ...d.cfg, t: now }; this.set("cfg", cfg); this.all({ m: "start", ep: this.get("ep", 0), cfg, t: now }); return this.touch();
    }
  }
  name(n, id) {
    n = String(n || "").replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, "").trim().slice(0, 10) || "ゲスト" + id;
    const u = new Set(this.sql.exec("SELECT name FROM mem WHERE id<>?", id).toArray().map((x) => x.name)); let k = n, i = 2; while (u.has(k)) k = n.slice(0, 8) + i++; return k;
  }
  stop() { this.sql.exec("DELETE FROM log"); this.set("ep", this.get("ep", 0) + 1); this.set("cfg", null); this.set("sum", 0); }
  out(id) {
    this.sql.exec("DELETE FROM mem WHERE id=?", id);
    if (this.get("host", 0) === id) { const on = this.socks().map((w) => w.deserializeAttachment().id).sort((a, b) => a - b); this.set("host", on[0] || 0); }
    this.all(this.who());
  }
  hi(ws, d) {
    if (!TOK.test(String(d.tok))) return ws.close(4000, "bad");
    let x = this.sql.exec("SELECT id FROM mem WHERE tok=?", d.tok).toArray()[0];
    if (!x) {
      if (this.sql.exec("SELECT COUNT(*) AS c FROM mem").one().c >= MAX_MEM) { ws.send('{"m":"no","r":"full"}'); return ws.close(4002, "full"); }
      const id = this.get("next", 1); this.set("next", id + 1);
      this.sql.exec("INSERT INTO mem VALUES(?,?,?)", id, d.tok, this.name(d.name, id)); x = { id };
    }
    // 同じ人が2つ開いたら、古いほうを閉じる
    for (const w of this.socks()) if (w !== ws && w.deserializeAttachment().id === x.id) try { w.serializeAttachment(null); w.close(4005, "other"); } catch {}
    ws.serializeAttachment({ id: x.id });
    if (!this.get("host", 0)) this.set("host", x.id);
    const ep = this.get("ep", 0), since = d.ep === ep && Number.isInteger(d.since) ? d.since : 0, log = this.sql.exec("SELECT q,e FROM log WHERE q>? ORDER BY q", since).toArray();
    ws.send(JSON.stringify({ m: "ok", me: x.id, t: Date.now(), ep, game: this.get("game"), cfg: this.get("cfg"), since }));
    // 声や絵で大きくなるので、分けて送る
    let b = [], n = 0; for (const r of log) { b.push(`{"q":${r.q},"e":${r.e}}`); n += r.e.length; if (n > 400000) { ws.send(`{"m":"log","ep":${ep},"l":[${b.join()}]}`); b = []; n = 0; } }
    ws.send(`{"m":"log","ep":${ep},"l":[${b.join()}],"end":1}`);
    this.all(this.who());
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1006 || code === 1005 ? 1000 : code); } catch {} if (await this.exists()) { this.tables(); this.all(this.who(ws)); } }
  async webSocketError(ws) { if (await this.exists()) { this.tables(); this.all(this.who(ws)); } }
}
