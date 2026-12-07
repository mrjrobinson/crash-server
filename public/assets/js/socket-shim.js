// Minimal stand-in for the Socket.io client, talking to the Crash Worker over a plain WebSocket.
// Supports what crash.js uses: io(url), socket.on/once/off/emit, socket.id, socket.connected,
// socket.disconnect(), plus automatic reconnection and queuing of messages sent while offline.
(function () {
  'use strict';
  var PING_EVERY = 25000;
  var live = {}; // url -> sockets created by io(url)

  function wsUrl(url) {
    var u = new URL(url || location.origin, location.href);
    u.protocol = u.protocol === 'https:' ? 'wss:' : 'ws:';
    u.pathname = '/ws';
    u.search = '';
    return u.toString();
  }

  function Socket(url) {
    this.url = url;
    this.id = undefined;
    this.connected = false;
    this._handlers = {};
    this._queue = [];
    this._closedByUser = false;
    this._attempts = 0;
    this._open();
  }

  Socket.prototype._open = function () {
    var self = this;
    var ws;
    try { ws = new WebSocket(this.url); } catch (e) { this._retry(); return; }
    this._ws = ws;
    ws.onmessage = function (ev) {
      if (ev.data === 'pong') return;
      var msg;
      try { msg = JSON.parse(ev.data); } catch (e) { return; }
      if (!Array.isArray(msg)) return;
      if (msg[0] === '__connected') {
        self.id = msg[1].id;
        self.connected = true;
        self._attempts = 0;
        self._fire('connect');
        var q = self._queue; self._queue = [];
        q.forEach(function (m) { ws.send(m); });
        return;
      }
      self._fire(msg[0], msg[1]);
    };
    ws.onclose = function () {
      clearInterval(self._ping);
      if (self._ws !== ws) return;
      var wasConnected = self.connected;
      self.connected = false;
      if (wasConnected) self._fire('disconnect', self._closedByUser ? 'io client disconnect' : 'transport close');
      if (!self._closedByUser) self._retry();
    };
    ws.onerror = function () { /* onclose follows */ };
    this._ping = setInterval(function () {
      if (ws.readyState === 1) ws.send('ping');
    }, PING_EVERY);
  };

  Socket.prototype._retry = function () {
    var self = this;
    var delay = Math.min(5000, 500 * Math.pow(2, this._attempts++));
    clearTimeout(this._retryTimer);
    this._retryTimer = setTimeout(function () {
      if (!self._closedByUser) self._open();
    }, delay);
  };

  Socket.prototype._fire = function (event, data) {
    var list = (this._handlers[event] || []).slice();
    for (var i = 0; i < list.length; i++) {
      try { list[i].call(this, data); } catch (e) { console.error('[socket] ' + event + ' handler failed', e); }
    }
  };

  Socket.prototype.on = function (event, fn) {
    (this._handlers[event] = this._handlers[event] || []).push(fn);
    return this;
  };

  Socket.prototype.once = function (event, fn) {
    var self = this;
    function wrapper(data) { self.off(event, wrapper); fn.call(self, data); }
    wrapper._orig = fn;
    return this.on(event, wrapper);
  };

  Socket.prototype.off = function (event, fn) {
    if (!event) { this._handlers = {}; return this; }
    if (!fn) { delete this._handlers[event]; return this; }
    this._handlers[event] = (this._handlers[event] || []).filter(function (h) {
      return h !== fn && h._orig !== fn;
    });
    return this;
  };

  Socket.prototype.emit = function (event, data) {
    var msg = JSON.stringify([event, data === undefined ? null : data]);
    if (this.connected && this._ws && this._ws.readyState === 1) this._ws.send(msg);
    else if (!this._closedByUser) this._queue.push(msg);
    return this;
  };

  Socket.prototype.disconnect = function () {
    this._closedByUser = true;
    clearTimeout(this._retryTimer);
    if (this._ws) try { this._ws.close(1000); } catch (e) {}
    if (!this.connected) return this;
    this.connected = false;
    this._fire('disconnect', 'io client disconnect');
    return this;
  };
  Socket.prototype.close = Socket.prototype.disconnect;

  window.io = function (url) {
    var key = wsUrl(url);
    // A new socket replaces any earlier one for this server that is still trying to reconnect,
    // so a page never ends up with two connections handling the same events.
    (live[key] || []).forEach(function (s) {
      if (!s.connected && !s._closedByUser) {
        s._closedByUser = true;
        clearTimeout(s._retryTimer);
        if (s._ws) try { s._ws.close(1000); } catch (e) {}
      }
    });
    live[key] = (live[key] || []).filter(function (s) { return !s._closedByUser; });
    var sock = new Socket(key);
    live[key].push(sock);
    return sock;
  };
})();
