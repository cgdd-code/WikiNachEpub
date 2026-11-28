// Minimale Browser-Shims für JavaScriptCore (macOS `jsc`), damit die DOM-freien
// Module von WikiNachEpub ohne Browser getestet werden können.
'use strict';
var globalThis = this;
if (typeof globalThis.TextEncoder === 'undefined') {
  globalThis.TextEncoder = class {
    encode(str) {
      const out = [];
      for (let i = 0; i < str.length; i++) {
        let c = str.charCodeAt(i);
        if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
          const d = str.charCodeAt(i + 1);
          if (d >= 0xdc00 && d <= 0xdfff) { c = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00); i++; }
        }
        if (c < 0x80) out.push(c);
        else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
        else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      }
      return new Uint8Array(out);
    }
  };
}
if (typeof globalThis.URL === 'undefined') {
  // Minimaler WHATWG-URL-Ersatz (nur absolute http(s)-URLs und einfache relative Pfade).
  globalThis.URL = class {
    constructor(input, base) {
      let s = String(input);
      if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) {
        if (!base) throw new TypeError('Invalid URL');
        const b = new URL(base);
        if (s.startsWith('//')) s = b.protocol + s;
        else if (s.startsWith('/')) s = `${b.protocol}//${b.host}${s}`;
        else if (s.startsWith('#')) s = `${b.protocol}//${b.host}${b.pathname}${b.search}${s}`;
        else s = `${b.protocol}//${b.host}${b.pathname.replace(/[^/]*$/, '')}${s.replace(/^\.\//, '')}`;
      }
      const m = s.match(/^([a-z][a-z0-9+.-]*:)\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i);
      if (!m) throw new TypeError('Invalid URL');
      this.protocol = m[1].toLowerCase();
      this.host = this.hostname = m[2].toLowerCase();
      this.pathname = m[3] || '/';
      this.search = m[4] || '';
      this.hash = m[5] || '';
      this.origin = `${this.protocol}//${this.host}`;
      this.href = this.origin + this.pathname + this.search + this.hash;
      const params = new Map();
      for (const kv of this.search.replace(/^\?/, '').split('&').filter(Boolean)) {
        const [k, v = ''] = kv.split('=');
        params.set(decodeURIComponent(k), decodeURIComponent(v.replace(/\+/g, ' ')));
      }
      this.searchParams = { get: (k) => (params.has(k) ? params.get(k) : null) };
    }
  };
}
if (typeof globalThis.setTimeout === 'undefined') {
  globalThis.setTimeout = (fn) => { Promise.resolve().then(fn); return 0; };
  globalThis.clearTimeout = () => {};
}
if (typeof globalThis.clearTimeout === 'undefined') globalThis.clearTimeout = () => {};
if (typeof globalThis.console === 'undefined') {
  globalThis.console = { log: (...a) => print(a.join(' ')), warn: (...a) => print('WARN ' + a.join(' ')), error: (...a) => print('ERROR ' + a.join(' ')) };
}
