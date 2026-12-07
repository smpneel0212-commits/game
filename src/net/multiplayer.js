(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  class MultiplayerManager {
    constructor() {
      this.transport = null; // 'broadcast' | 'peerjs' | 'manual_rtc' | null
      this.role = null; // 'host' | 'guest'
      this.connected = false;
      this.roomCode = '';
      this.bc = null;
      this.peer = null;
      this.conn = null;
      this.pc = null;
      this.dc = null;
      this.handlers = {
        onStatus: () => {},
        onMessage: () => {},
        onConnected: () => {},
        onDisconnected: () => {}
      };
    }

    setHandlers(h) {
      this.handlers = { ...this.handlers, ...h };
    }

    disconnect() {
      this.connected = false;
      if (this.bc) {
        try { this.bc.close(); } catch (e) {}
        this.bc = null;
      }
      if (this.conn) {
        try { this.conn.close(); } catch (e) {}
        this.conn = null;
      }
      if (this.peer) {
        try { this.peer.destroy(); } catch (e) {}
        this.peer = null;
      }
      if (this.dc) {
        try { this.dc.close(); } catch (e) {}
        this.dc = null;
      }
      if (this.pc) {
        try { this.pc.close(); } catch (e) {}
        this.pc = null;
      }
      this.transport = null;
      this.role = null;
    }

    send(payload) {
      if (!this.connected) return false;
      const packet = { ...payload, _senderRole: this.role, _ts: Date.now() };
      try {
        if (this.transport === 'broadcast' && this.bc) {
          this.bc.postMessage(packet);
          return true;
        }
        if (this.transport === 'peerjs' && this.conn && this.conn.open) {
          this.conn.send(packet);
          return true;
        }
        if (this.transport === 'manual_rtc' && this.dc && this.dc.readyState === 'open') {
          this.dc.send(JSON.stringify(packet));
          return true;
        }
      } catch (e) {
        return false;
      }
      return false;
    }

    // 1. Cross-Tab Local Live Mode (Zero-config across browser tabs)
    startCrossTab(role, code) {
      this.disconnect();
      if (typeof BroadcastChannel === 'undefined') {
        this.handlers.onStatus('BroadcastChannel not supported in this browser mode; use HTTP localhost or WebRTC.');
        return;
      }
      this.transport = 'broadcast';
      this.role = role;
      this.roomCode = (code || 'AIGLE1805').toUpperCase().trim();
      this.bc = new BroadcastChannel('empereur_room_' + this.roomCode);

      this.bc.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || msg._senderRole === this.role) return;
        if (msg.type === 'hello') {
          this.connected = true;
          this.handlers.onStatus(`Connected via Cross-Tab Room "${this.roomCode}"`);
          this.handlers.onConnected();
          if (this.role === 'host') {
            this.bc.postMessage({ type: 'hello_ack', _senderRole: 'host' });
          }
          return;
        }
        if (msg.type === 'hello_ack') {
          this.connected = true;
          this.handlers.onStatus(`Connected to Host in Cross-Tab Room "${this.roomCode}"`);
          this.handlers.onConnected();
          return;
        }
        this.handlers.onMessage(msg);
      };

      if (role === 'host') {
        this.handlers.onStatus(`Hosting Cross-Tab Room "${this.roomCode}". Open a second browser tab & join this code!`);
      } else {
        this.handlers.onStatus(`Searching Cross-Tab Room "${this.roomCode}"...`);
        this.bc.postMessage({ type: 'hello', _senderRole: 'guest' });
      }
    }

    // 2. Online Internet Room via PeerJS WebRTC Signaling (dynamically loaded on demand)
    _loadPeerJS() {
      if (global.Peer) return Promise.resolve(global.Peer);
      return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
        script.async = true;
        script.onload = () => (global.Peer ? resolve(global.Peer) : reject(new Error('PeerJS failed to initialize')));
        script.onerror = () => reject(new Error('Could not reach PeerJS signaling CDN. Use Manual WebRTC Token mode instead!'));
        document.head.appendChild(script);
      });
    }

    async startOnlinePeer(role, rawCode) {
      this.disconnect();
      this.transport = 'peerjs';
      this.role = role;
      const cleanCode = (rawCode || 'AIGLE1805').replace(/[^A-Za-z0-9_-]/g, '').toUpperCase();
      this.roomCode = cleanCode;
      const peerId = role === 'host' ? `empereur_host_${cleanCode}` : undefined;

      this.handlers.onStatus('Loading WebRTC signaling module...');
      try {
        const PeerCtor = await this._loadPeerJS();
        this.peer = peerId ? new PeerCtor(peerId) : new PeerCtor();

        this.peer.on('open', (id) => {
          if (role === 'host') {
            this.handlers.onStatus(`Online Room LIVE! Share Room Code "${cleanCode}" with your opponent.`);
          } else {
            this.handlers.onStatus(`Connecting to Host "${cleanCode}"...`);
            const conn = this.peer.connect(`empereur_host_${cleanCode}`, { reliable: true });
            this._wirePeerConn(conn);
          }
        });

        if (role === 'host') {
          this.peer.on('connection', (conn) => {
            this._wirePeerConn(conn);
          });
        }

        this.peer.on('error', (err) => {
          this.handlers.onStatus(`Online signaling notice: ${err.message || err.type}. You can use Manual WebRTC Invite Token below!`);
        });
      } catch (e) {
        this.handlers.onStatus(e.message);
      }
    }

    _wirePeerConn(conn) {
      this.conn = conn;
      conn.on('open', () => {
        this.connected = true;
        this.handlers.onStatus(`Connected via WebRTC to opponent in Room "${this.roomCode}"!`);
        this.handlers.onConnected();
      });
      conn.on('data', (data) => {
        if (data && data._senderRole !== this.role) {
          this.handlers.onMessage(data);
        }
      });
      conn.on('close', () => {
        this.connected = false;
        this.handlers.onStatus('Opponent disconnected.');
        this.handlers.onDisconnected();
      });
    }

    // 3. Pure Serverless Manual WebRTC (Copy/Paste Offer & Answer Tokens — zero servers needed!)
    async createManualOffer() {
      this.disconnect();
      this.transport = 'manual_rtc';
      this.role = 'host';
      this.pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      this.dc = this.pc.createDataChannel('empereur', { ordered: true });
      this._wireDataChannel(this.dc);

      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      await this._waitIceComplete(this.pc);
      return btoa(unescape(encodeURIComponent(JSON.stringify(this.pc.localDescription))));
    }

    async acceptManualOffer(offerToken) {
      this.disconnect();
      this.transport = 'manual_rtc';
      this.role = 'guest';
      this.pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      this.pc.ondatachannel = (ev) => {
        this.dc = ev.channel;
        this._wireDataChannel(this.dc);
      };
      const desc = JSON.parse(decodeURIComponent(escape(atob(offerToken.trim()))));
      await this.pc.setRemoteDescription(desc);
      const ans = await this.pc.createAnswer();
      await this.pc.setLocalDescription(ans);
      await this._waitIceComplete(this.pc);
      return btoa(unescape(encodeURIComponent(JSON.stringify(this.pc.localDescription))));
    }

    async finalizeManualAnswer(answerToken) {
      if (!this.pc) throw new Error('No active offer session.');
      const desc = JSON.parse(decodeURIComponent(escape(atob(answerToken.trim()))));
      await this.pc.setRemoteDescription(desc);
    }

    _waitIceComplete(pc) {
      return new Promise((resolve) => {
        if (pc.iceGatheringState === 'complete') {
          resolve();
          return;
        }
        const timer = setTimeout(resolve, 2500);
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') {
            clearTimeout(timer);
            resolve();
          }
        };
      });
    }

    _wireDataChannel(dc) {
      dc.onopen = () => {
        this.connected = true;
        this.handlers.onStatus('Direct Serverless WebRTC link established!');
        this.handlers.onConnected();
      };
      dc.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg && msg._senderRole !== this.role) this.handlers.onMessage(msg);
        } catch (e) {}
      };
      dc.onclose = () => {
        this.connected = false;
        this.handlers.onDisconnected();
      };
    }
  }

  NG.multiplayer = new MultiplayerManager();
})(window);
