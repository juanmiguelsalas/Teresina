import { SEASONS, ERAS, ZONES, WEATHER_DECK, HERALDRY_COLORS, HERALDRY_GEOM, HERALDRY_EMBLEMS } from '../data/gameData.js';
import { getHI } from '../engine/gameState.js';

export class UIController {
  constructor(engine, world) {
    this.engine = engine;
    this.world = world;
    this.modalOverlay = document.getElementById('modal-overlay');
    this.modalBox = document.getElementById('modal-box');
    this.logBox = document.getElementById('log-box');
    this.bindHUDButtons();
  }

  bindHUDButtons() {
    document.getElementById('btn-cam').onclick = () => {
      document.getElementById('btn-cam').textContent = `Cámara: ${this.world.toggleCameraMode()}`;
    };
    document.getElementById('btn-reset').onclick = () => {
      if (confirm('¿Reiniciar la campaña desde 1948?')) this.engine.resetCampaign();
    };
    document.getElementById('btn-factions').onclick = () => this.renderFactionsModal();

    document.getElementById('btn-left').onmousedown = () => this.world.setKey('a', true);
    document.getElementById('btn-left').onmouseup = () => this.world.setKey('a', false);
    document.getElementById('btn-right').onmousedown = () => this.world.setKey('d', true);
    document.getElementById('btn-right').onmouseup = () => this.world.setKey('d', false);
    document.getElementById('btn-fwd').onmousedown = () => this.world.setKey('w', true);
    document.getElementById('btn-fwd').onmouseup = () => this.world.setKey('w', false);

    document.getElementById('btn-autopilot').onclick = () => {
      const target = this.engine.getActiveTarget();
      const G = this.engine.state;
      const blocksNav = G.ship.hasMotor && G.dayState.fuelBought > 0 ? 1 : target.blocks;
      if (G.ship.hasMotor && G.dayState.fuelBought > 0) G.dayState.fuelBought--;
      this.engine.advanceBlocks(blocksNav);
      this.world.setAutopilot(target);
      this.addLog(`Rumbo automático hacia ${target.name} (+${blocksNav} blq).`);
      this.updateHUD();
    };

    document.getElementById('btn-cast').onclick = () => {
      const res = this.engine.performCast();
      this.updateHUD();
      if (res.status === 'criba') this.renderCribaModal(res.juveniles, res.zoneId);
      else if (res.status === 'storm') this.renderStormModal();
    };

    document.getElementById('btn-return').onclick = () => this.engine.finishSeaDay();
  }

  addLog(msg) {
    const G = this.engine.state;
    const p = document.createElement('p');
    p.textContent = `[${G.year} ${SEASONS[G.seasonIdx].name} D${G.day}] ${msg}`;
    this.logBox.prepend(p);
    while (this.logBox.children.length > 35) this.logBox.removeChild(this.logBox.lastChild);
  }

  showModal(html) {
    this.modalBox.innerHTML = html;
    this.modalOverlay.classList.remove('hidden');
    this.updateHUD();
  }

  hideModal() {
    this.modalOverlay.classList.add('hidden');
    this.updateHUD();
  }

  updateHUD() {
    const G = this.engine.state;
    const era = ERAS[G.eraIdx];
    document.getElementById('ui-era').textContent = era.name;
    document.getElementById('ui-patron').textContent = era.patron;
    document.getElementById('ui-date').textContent = `${SEASONS[G.seasonIdx].name} ${G.year} · Día ${G.day}/${SEASONS[G.seasonIdx].days}`;
    document.getElementById('ui-clock').textContent = `${String(4 + G.block * 2).padStart(2,'0')}:00 (Bloque ${Math.min(8, G.block+1)}/8)`;
    document.getElementById('ui-money').textContent = Math.round(G.money);
    document.getElementById('ui-debt').textContent = G.bills.length > 0 ? `${G.bills.length} (${G.bills.reduce((a,b)=>a+b.amount,0)} m.)` : 'Saldada';
    document.getElementById('ui-moral').textContent = Math.round(G.moral);

    const hi = getHI(G);
    const hiBadge = document.getElementById('ui-hi');
    hiBadge.textContent = `HI ${hi}%`;
    hiBadge.className = `badge ${hi >= 75 ? 'ok' : hi >= 50 ? 'warn' : 'bad'}`;

    const parts = [['Casco',G.ship.casco],['Jarcia',G.ship.jarcia],['Velas',G.ship.velas],['Pintura',G.ship.pintura],['Aparejos',G.ship.aparejos]];
    if (G.ship.hasMotor) parts.push(['Motor Ansaldo', G.ship.motor]);
    document.getElementById('ui-bars').innerHTML = parts.map(([label, val]) => {
      const cls = val >= 70 ? '' : val >= 40 ? 'mid' : 'low';
      return `<div class="bar-row"><div class="bar-label"><span>${label}</span><span>${Math.round(val)}%</span></div>
        <div class="bar-bg"><div class="bar-fill ${cls}" style="width:${Math.max(0,val)}%"></div></div></div>`;
    }).join('');

    document.getElementById('ui-scars').textContent = G.ship.scars.length;
    document.getElementById('ui-recog').textContent = G.ship.recognition;
    document.getElementById('ui-hold').innerHTML = G.dayState.hold.length === 0 ? 'Vacía'
      : G.dayState.hold.map(h => `<div>• ${h.qty}× ${h.name} (${h.size}) — ~${Math.round(h.qty * h.unitValue)} m.</div>`).join('');

    document.getElementById('sea-controls').style.display = G.phase === 'mar' ? 'flex' : 'none';
    document.getElementById('ui-sea-status').style.display = G.phase === 'mar' ? 'block' : 'none';
  }

  updateSeaHUD(boatPhys) {
    const G = this.engine.state;
    const target = this.engine.getActiveTarget();
    const dist = Math.hypot(target.x - boatPhys.x, target.z - boatPhys.z);
    const distPort = Math.hypot(boatPhys.x, 6 - boatPhys.z);
    const w = G.dayState.activeWeather || WEATHER_DECK[0];
    document.getElementById('btn-cast').disabled = dist >= 24 || G.block >= 8;
    document.getElementById('ui-sea-info').innerHTML = `
      <div>Clima: <strong>${w.name}</strong></div>
      <div>Destino: <strong>${target.name}</strong> (${Math.round(dist)} m)</div>
      <div>Dist. Puerto: <strong>${Math.round(distPort)} m</strong></div>
      <div>Tensión: <strong>${G.dayState.tension}/10</strong></div>
    `;
  }

  renderPhase(phase, payload) {
    if (phase === 'prologue') return this.renderPrologue();
    if (phase === 'alba') return this.renderAlba();
    if (phase === 'mar') { this.world.resetBoatToPort(); this.hideModal(); return; }
    if (phase === 'lonja') return this.renderLonja();
    if (phase === 'tierra') return this.renderTierra(payload || '');
    if (phase === 'settlement') return this.renderSettlement(payload.notes);
    if (phase === 'interlude') return this.renderInterlude(payload);
    if (phase === 'epilogue') return this.renderEpilogue();
    if (phase === 'defeat') return this.renderDefeat();
  }

  renderPrologue() {
    this.showModal(`
      <h1>Teresina — Murano, Abril de 1948</h1>
      <div class="quote">"Este barco recordará cada golpe de mar y cada mano que lo gobierne. Trátalo con respeto, Bepi." — Mastro Anzolo</div>
      <div class="grid-2">
        <div class="subcard"><h3>El Bragozzo</h3><p>9,80 m, roble del Alpago, alerce del Cadore y moneda de 10 liras de 1947 bajo la varenga.</p></div>
        <div class="subcard"><h3>Campaña (1948–1992)</h3><p>Caja inicial: 25 monedas · Deuda: 6 letras de 24 monedas.</p></div>
      </div>
      <div class="row-actions"><button class="primary" id="btn-start">Soltar Amarras</button></div>
    `);
    document.getElementById('btn-start').onclick = () => this.engine.startAlba();
  }

  renderAlba() {
    const G = this.engine.state;
    this.showModal(`
      <h2>Alba — 04:00 · ${SEASONS[G.seasonIdx].name} ${G.year} (Día ${G.day}/${SEASONS[G.seasonIdx].days})</h2>
      <p>Patrón <strong>${ERAS[G.eraIdx].patron}</strong> · Señal flotilla: <strong>${Math.round(G.dayState.flotillaRatio * 100)}%</strong>.</p>
      <div class="grid-3">
        ${G.dayState.forecast.map((c, idx) => `<div class="weather-card"><strong>Carta ${idx+1}: ${c.name}</strong><p>${c.desc}</p><small>F${c.force} · Tensión +${c.bonus}</small></div>`).join('')}
      </div>
      <div class="row-actions">
        <button class="primary" id="btn-prep">Salir a Faenar</button>
        <button id="btn-stay">Quedarse en Tierra (–2 mon.)</button>
      </div>
    `);
    document.getElementById('btn-prep').onclick = () => {
      if (G.ship.aparejos <= 0) return alert('Aparejos al 0%. Repáralos en Tierra.');
      this.renderPrep();
    };
    document.getElementById('btn-stay').onclick = () => {
      G.phase = 'tierra'; G.dayState.tierraActionsLeft = 3; this.renderTierra();
    };
  }

  renderPrep() {
    const G = this.engine.state;
    const isEra4 = G.eraIdx === 3;
    const zoneOptions = isEra4
      ? G.clamBanks.map(b => `<option value="${b.id}" ${b.closed?'disabled':''}>${b.name} (${Math.round(b.biomass)}/${b.cap})</option>`).join('')
      : Object.values(ZONES).map(z => `<option value="${z.id}">${z.name} — Banco ${Math.round(G.fishBankHealth[z.id])}%</option>`).join('');

    this.showModal(`
      <h2>Preparativos</h2>
      <div class="grid-2">
        <div class="subcard">
          <label><strong>Caladero / Banco:</strong></label>
          <select id="prep-zone" style="width:100%; margin-top:6px;">${zoneOptions}</select>
          ${isEra4 ? `<select id="prep-criba" style="width:100%; margin-top:8px;"><option value="strict">Criba Estricta (75%)</option><option value="loose">Criba Suelta (100%, drena ×1,5)</option></select>` : ''}
        </div>
        <div class="subcard">
          <label><strong>Raciones:</strong></label>
          <select id="prep-rations" style="width:100%; margin-top:6px;"><option value="standard">Estándar (2 mon.)</option><option value="scarce">Escasas (0 mon.)</option></select>
          ${G.eraIdx === 0 ? `<label style="display:block; margin-top:8px;"><input type="checkbox" id="prep-paranza" ${G.dayState.paranzaDaysUsed>=2?'disabled':''}> Paranza con Assunta</label>` : ''}
          ${G.ship.hasMotor ? `<div style="margin-top:8px;">Combustible: <input type="number" id="prep-fuel" min="0" max="8" value="3" style="width:65px;"></div>` : ''}
        </div>
      </div>
      <div class="row-actions"><button class="primary" id="btn-sail">Zarpar (3D)</button><button id="btn-back">Volver</button></div>
    `);
    document.getElementById('btn-back').onclick = () => this.renderAlba();
    document.getElementById('btn-sail').onclick = () => {
      const par = document.getElementById('prep-paranza');
      const criba = document.getElementById('prep-criba');
      const fuel = document.getElementById('prep-fuel');
      this.engine.prepareDeparture({
        zoneId: document.getElementById('prep-zone').value,
        rations: document.getElementById('prep-rations').value,
        paranza: !!(par && par.checked),
        cribaMode: criba ? criba.value : null,
        fuelReq: fuel ? parseInt(fuel.value) || 0 : 0
      });
    };
  }

  renderCribaModal(juveniles, zoneId) {
    this.showModal(`
      <h3>Criba en Cubierta</h3>
      <p>Han subido <strong>${juveniles}</strong> lotes de talla pequeña. ¿Soltar menudos para proteger el caladero?</p>
      <div class="row-actions">
        <button class="primary" id="btn-rel">Devolver al mar (+Flotilla)</button>
        <button id="btn-keep">Conservar todo</button>
      </div>
    `);
    const next = (rel) => {
      const st = this.engine.resolveCriba(rel, juveniles, zoneId);
      if (st === 'storm') this.renderStormModal(); else this.hideModal();
    };
    document.getElementById('btn-rel').onclick = () => next(true);
    document.getElementById('btn-keep').onclick = () => next(false);
  }

  renderStormModal() {
    const info = this.engine.prepareStorm();
    if (info.fatal) return this.renderDefeat();
    this.showModal(`
      <h2 style="color:var(--bad);">¡TEMPORAL! (${info.weather.name})</h2>
      <p>Daño estimado: <strong>${Math.round(info.baseDmg)} pts</strong> ${info.hasEscort ? '<span class="badge ok">Escolta Flotilla (-50%)</span>' : ''}</p>
      <div class="row-actions">
        <button class="primary" id="btn-light">Aligerar Bodega (-50% daño)</button>
        <button class="danger" id="btn-cap">Capear Temporal</button>
      </div>
    `);
    const go = (lighten) => {
      if (this.engine.applyStormDamage(info.baseDmg, lighten, info.weather.wind)) this.hideModal();
    };
    document.getElementById('btn-light').onclick = () => go(true);
    document.getElementById('btn-cap').onclick = () => go(false);
  }

  renderLonja() {
    const G = this.engine.state;
    let raw = G.dayState.hold.reduce((s, h) => s + h.qty * h.unitValue * (h.freshness / 100), 0);
    if (G.dayState.paranza) raw *= 0.5;
    const vL = Math.round(raw * (0.9 + G.factions.Pescheria / 250));
    const vT = Math.round(raw * (G.factions.Pueblo >= 60 ? 1.15 : 1.0));
    const vH = Math.round(raw * (G.eraIdx >= 2 && G.dayState.hotelContract ? 1.35 : 0.95));
    this.showModal(`
      <h2>Lonja (Pescheria)</h2>
      <div class="grid-3">
        <div class="subcard"><strong>Lonja</strong><p>${vL} mon.</p><button class="primary" id="s-l">Vender</button></div>
        <div class="subcard"><strong>Trattoria</strong><p>${vT} mon.</p><button class="primary" id="s-t">Vender</button></div>
        <div class="subcard"><strong>Hoteles</strong><p>${vH} mon.</p><button class="primary" id="s-h" ${G.eraIdx<2?'disabled':''}>Entregar</button></div>
      </div>
    `);
    document.getElementById('s-l').onclick = () => this.engine.sellCatch(vL, 'Pescheria', 'Lonja');
    document.getElementById('s-t').onclick = () => this.engine.sellCatch(vT, 'Pueblo', 'Trattoria');
    document.getElementById('s-h').onclick = () => this.engine.sellCatch(vH, 'Hoteleros', 'Hoteles');
  }

  renderTierra(notice = '') {
    const G = this.engine.state;
    if (G.dayState.tierraActionsLeft <= 0) return this.engine.endDay();
    this.showModal(`
      <h2>En Tierra (${G.dayState.tierraActionsLeft}/3)</h2>
      ${notice ? `<p class="badge warn">${notice}</p>` : ''}
      <div class="grid-3">
        <div class="subcard"><strong>Casa Scarpa</strong><p>+6 Moral</p><button id="a-c">Descansar</button></div>
        <div class="subcard"><strong>Muelle</strong><p>+15% aparejos</p><button id="a-m">Remendar</button></div>
        <div class="subcard"><strong>Pueblo</strong><p>+4 Pueblo</p><button id="a-p">Visitar</button></div>
        <div class="subcard"><strong>Squero</strong><p>Reparar, Heráldica 3D</p><button class="gold" id="a-s">Entrar</button></div>
        <div class="subcard"><strong>Trattoria</strong><p>8 mon. (+5 Flotilla)</p><button id="a-t" ${G.money<8?'disabled':''}>Invitar</button></div>
        <div class="subcard"><strong>Hoteles</strong><p>Era III+ (+12 mon.)</p><button id="a-h" ${G.eraIdx<2?'disabled':''}>Turismo</button></div>
      </div>
      <div class="row-actions"><button class="primary" id="a-sl">Dormir y Cerrar Día</button></div>
    `);
    const doAct = (fn) => { fn(); G.dayState.tierraActionsLeft--; this.engine.save(); this.renderTierra(); };
    document.getElementById('a-c').onclick = () => doAct(() => { G.moral = Math.min(100, G.moral + 6); });
    document.getElementById('a-m').onclick = () => doAct(() => { G.ship.aparejos = Math.min(100, G.ship.aparejos + 15); });
    document.getElementById('a-p').onclick = () => doAct(() => { G.factions.Pueblo = Math.min(100, G.factions.Pueblo + 4); });
    document.getElementById('a-t').onclick = () => doAct(() => { G.money -= 8; G.factions.Flotilla = Math.min(100, G.factions.Flotilla + 5); });
    document.getElementById('a-h').onclick = () => doAct(() => { G.dayState.hotelContract = true; G.money += 12; });
    document.getElementById('a-s').onclick = () => this.renderSquero();
    document.getElementById('a-sl').onclick = () => this.engine.endDay();
  }

  renderSquero() {
    const G = this.engine.state;
    const h = G.ship.heraldry;
    this.showModal(`
      <h2>Squero (HI: ${getHI(G)}%)</h2>
      <div class="grid-2">
        <div class="subcard">
          <button id="sq-t" ${G.money<18?'disabled':''}>Reparación Tradicional (18 mon.)</button><br><br>
          <button id="sq-f" ${G.money<9?'disabled':''}>Parche Rápido (9 mon.)</button><br><br>
          ${G.eraIdx >= 1 && !G.ship.hasMotor ? `<button class="gold" id="sq-m">Motor Ansaldo (180 m. / pagaré)</button>` : ''}
        </div>
        <div class="subcard">
          <h3>Heráldica 3D (6 mon.)</h3>
          <select id="hb">${HERALDRY_COLORS.map(c=>`<option value="${c.id}" ${h.base===c.id?'selected':''}>${c.name}</option>`).join('')}</select>
          <select id="ha">${HERALDRY_COLORS.map(c=>`<option value="${c.id}" ${h.accent===c.id?'selected':''}>${c.name}</option>`).join('')}</select><br><br>
          <select id="hg">${HERALDRY_GEOM.map(g=>`<option value="${g}" ${h.geom===g?'selected':''}>${g}</option>`).join('')}</select>
          <select id="he">${HERALDRY_EMBLEMS.map(e=>`<option value="${e}" ${h.emblem===e?'selected':''}>${e}</option>`).join('')}</select><br><br>
          <button class="primary" id="sq-p" ${G.money<6?'disabled':''}>Repintar Velas 3D</button>
        </div>
      </div>
      <div class="row-actions"><button id="sq-b">Volver</button></div>
    `);
    document.getElementById('sq-t').onclick = () => { G.money -= 18; ['casco','jarcia','velas','pintura'].forEach(k => G.ship[k] = Math.min(100, G.ship[k]+25)); G.dayState.tierraActionsLeft--; this.renderTierra(); };
    document.getElementById('sq-f').onclick = () => { G.money -= 9; G.ship.casco = Math.min(100, G.ship.casco+20); G.ship.pintura = Math.max(0, G.ship.pintura-4); G.dayState.tierraActionsLeft--; this.renderTierra(); };
    const bm = document.getElementById('sq-m');
    if (bm) bm.onclick = () => {
      if (G.money >= 180) G.money -= 180;
      else for (let i = 0; i < 8; i++) G.bills.push({ amount: 26, due: 'Ansaldo', orig: false });
      G.ship.hasMotor = true; G.ship.motor = 100; this.renderTierra();
    };
    document.getElementById('sq-p').onclick = () => {
      G.money -= 6;
      G.ship.heraldry = { base: document.getElementById('hb').value, accent: document.getElementById('ha').value, geom: document.getElementById('hg').value, emblem: document.getElementById('he').value };
      G.ship.pintura = 100;
      this.world.syncVisuals();
      this.renderSquero();
    };
    document.getElementById('sq-b').onclick = () => this.renderTierra();
  }

  renderSettlement(notes) {
    const G = this.engine.state;
    this.showModal(`<h2>Liquidación Estacional</h2><ul>${notes.map(n=>`<li>${n}</li>`).join('')}</ul>
      <div class="row-actions"><button class="primary" id="btn-ns">Comenzar ${SEASONS[G.seasonIdx].name} ${G.year}</button></div>`);
    document.getElementById('btn-ns').onclick = () => {
      if (G.stats.bankrupt) return this.renderDefeat();
      this.engine.startAlba();
    };
  }

  renderInterlude({ notes, skipped, net, eraChanged }) {
    const G = this.engine.state;
    this.showModal(`
      <h2>${eraChanged ? `Traspaso: ${ERAS[G.eraIdx].name}` : `Interludio hasta ${G.year}`}</h2>
      <p><strong>Patrón:</strong> ${ERAS[G.eraIdx].patron}</p>
      <ul>${notes.map(n=>`<li>${n}</li>`).join('')}
      ${skipped>0?`<li>Auto-simulados ${skipped} años: balance ${net>=0?'+':''}${net} mon.</li>`:''}</ul>
      <div class="row-actions"><button class="primary" id="btn-ey">Zarpar en ${G.year}</button></div>
    `);
    document.getElementById('btn-ey').onclick = () => this.engine.startAlba();
  }

  renderEpilogue() {
    const G = this.engine.state;
    this.showModal(`
      <h1>Epílogo — 1990+: Museo de la Laguna</h1>
      <div class="subcard"><ul>
        <li>HI Final: <strong>${getHI(G)}%</strong></li>
        <li>Cicatrices: <strong>${G.ship.scars.length}</strong></li>
        <li>Deudas restantes: <strong>${G.bills.length}</strong></li>
      </ul></div>
      <div class="row-actions"><button class="primary" id="btn-nd">Nueva Dinastía (1948)</button></div>
    `);
    document.getElementById('btn-nd').onclick = () => this.engine.resetCampaign();
  }

  renderDefeat() {
    const G = this.engine.state;
    this.showModal(`
      <h1 style="color:var(--bad);">Fin de la Travesía (${G.year})</h1>
      <p>${G.stats.sunk ? 'La Teresina se hundió en el temporal.' : 'Embargo judicial: aparejos a 0.'}</p>
      <div class="row-actions"><button class="danger" id="btn-rt">Reiniciar (1948)</button></div>
    `);
    document.getElementById('btn-rt').onclick = () => this.engine.resetCampaign();
  }

  renderFactionsModal() {
    const G = this.engine.state;
    const prev = G.phase;
    this.showModal(`
      <h2>Facciones, Reliquias y Cicatrices</h2>
      <div class="grid-2">
        <div class="subcard">${Object.entries(G.factions).map(([k,v])=>`<div><strong>${k}:</strong> ${v}/100</div>`).join('')}</div>
        <div class="subcard"><strong>Reliquias:</strong> ${G.heirlooms.join(', ')}<br><br><strong>Cicatrices:</strong> ${G.ship.scars.length}</div>
      </div>
      <div class="row-actions"><button class="primary" id="btn-cf">Cerrar</button></div>
    `);
    document.getElementById('btn-cf').onclick = () => {
      if (prev === 'mar') this.hideModal(); else this.renderPhase(prev);
    };
  }
}