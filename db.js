/* PROJECT 75 — almacenamiento persistente (IndexedDB con respaldo en localStorage) */
'use strict';
window.P70 = window.P70 || {};

P70.DB = (function () {
  var DB_NAME = 'project70';
  var DB_VER = 1;
  var STORES = ['kv', 'sessions', 'days'];
  var KEYS = { kv: 'key', sessions: 'id', days: 'date' };
  var db = null;
  var useLS = false;

  function open() {
    return new Promise(function (resolve) {
      if (!('indexedDB' in window)) { useLS = true; return resolve(); }
      var req;
      try { req = indexedDB.open(DB_NAME, DB_VER); } catch (e) { useLS = true; return resolve(); }
      req.onupgradeneeded = function () {
        var d = req.result;
        STORES.forEach(function (s) {
          if (!d.objectStoreNames.contains(s)) d.createObjectStore(s, { keyPath: KEYS[s] });
        });
      };
      req.onsuccess = function () {
        db = req.result;
        db.onversionchange = function () { db.close(); };
        resolve();
      };
      req.onerror = function () { useLS = true; resolve(); };
      req.onblocked = function () { useLS = true; resolve(); };
    });
  }

  function lsKey(store) { return 'p70:' + store; }
  function lsAll(store) { try { return JSON.parse(localStorage.getItem(lsKey(store)) || '{}'); } catch (e) { return {}; } }
  function lsSave(store, obj) { localStorage.setItem(lsKey(store), JSON.stringify(obj)); }

  function tx(store, mode, fn) {
    return new Promise(function (resolve, reject) {
      var t = db.transaction(store, mode);
      var s = t.objectStore(store);
      var result;
      var r = fn(s);
      if (r) r.onsuccess = function () { result = r.result; };
      t.oncomplete = function () { resolve(result); };
      t.onerror = function () { reject(t.error); };
      t.onabort = function () { reject(t.error || new Error('Transacción cancelada')); };
    });
  }

  function clone(v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); }

  return {
    open: open,
    get backend() { return useLS ? 'localStorage' : 'IndexedDB'; },
    getAll: function (store) {
      if (useLS) { var o = lsAll(store); return Promise.resolve(Object.keys(o).map(function (k) { return o[k]; })); }
      return tx(store, 'readonly', function (s) { return s.getAll(); }).then(function (r) { return r || []; });
    },
    put: function (store, value) {
      value = clone(value);
      if (useLS) { var o = lsAll(store); o[value[KEYS[store]]] = value; lsSave(store, o); return Promise.resolve(); }
      return tx(store, 'readwrite', function (s) { return s.put(value); });
    },
    del: function (store, key) {
      if (useLS) { var o = lsAll(store); delete o[key]; lsSave(store, o); return Promise.resolve(); }
      return tx(store, 'readwrite', function (s) { return s.delete(key); });
    },
    clear: function (store) {
      if (useLS) { localStorage.removeItem(lsKey(store)); return Promise.resolve(); }
      return tx(store, 'readwrite', function (s) { return s.clear(); });
    },
    /* Reemplazo atómico de todo el contenido (importación de respaldo) */
    replaceAll: function (data) {
      if (useLS) {
        STORES.forEach(function (st) {
          var o = {}; (data[st] || []).forEach(function (v) { o[v[KEYS[st]]] = v; }); lsSave(st, o);
        });
        return Promise.resolve();
      }
      return new Promise(function (resolve, reject) {
        var t = db.transaction(STORES, 'readwrite');
        STORES.forEach(function (st) {
          var s = t.objectStore(st);
          s.clear();
          (data[st] || []).forEach(function (v) { s.put(clone(v)); });
        });
        t.oncomplete = function () { resolve(); };
        t.onerror = function () { reject(t.error); };
        t.onabort = function () { reject(t.error || new Error('Importación cancelada')); };
      });
    }
  };
})();
