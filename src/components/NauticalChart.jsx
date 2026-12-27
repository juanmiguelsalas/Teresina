import React from 'react';
import { ZONES } from '../data/gameData.js';
import { CHART_BOX, projectToChart, getBankHealth, BANK_HEALTH } from '../engine/chartGeo.js';

const HEALTH_STROKE = Object.freeze({
  [BANK_HEALTH.GOOD]: '#2c5243',
  [BANK_HEALTH.WARN]: '#c8892b',
  [BANK_HEALTH.LOW]: '#a8472e',
  [BANK_HEALTH.CLOSED]: '#6d655b'
});

const PORT_PT = projectToChart(0, 26);

// Lista los nodos de caladeros (Eras I-III) o bancos de chirlas (Era IV).
function buildNodes(G) {
  if (G.eraIdx === 3) {
    return G.clamBanks.map((b) => {
      const ratio = b.cap > 0 ? b.biomass / b.cap : 0;
      return {
        id: b.id,
        name: b.name.replace(/^Banco\s+/i, ''),
        fullName: b.name,
        x: b.x,
        z: b.z,
        blocks: b.blocks,
        pct: Math.round(ratio * 100),
        ratio,
        closed: b.closed,
        meta: `${Math.round(b.biomass)}/${b.cap} · ${b.blocks} blq`
      };
    });
  }

  return Object.values(ZONES).map((z) => {
    const pct = Math.round(G.fishBankHealth[z.id] ?? 100);
    return {
      id: z.id,
      name: z.name.split(' (')[0],
      fullName: z.name,
      x: z.x,
      z: z.z,
      blocks: z.blocks,
      pct,
      ratio: pct / 100,
      closed: false,
      meta: `×${z.mult} · ${z.blocks} blq · T+${z.tension}`
    };
  });
}

/**
 * Carta náutica hidrográfica SVG del Adriático para elegir caladeros o seguir la derrota.
 */
export default function NauticalChart({ state: G, selectedId, onSelect, boatPos }) {
  const nodes = buildNodes(G);
  const selected = nodes.find((n) => n.id === selectedId) || null;
  const boatPt = boatPos ? projectToChart(boatPos.x, boatPos.z) : PORT_PT;
  const targetPt = selected ? projectToChart(selected.x, selected.z) : null;

  return (
    <div className="nautical-chart-wrap">
      <svg
        className="nautical-chart"
        viewBox={`0 0 ${CHART_BOX.WIDTH} ${CHART_BOX.HEIGHT}`}
        role="img"
        aria-label="Carta náutica del Adriático"
      >
        <defs>
          <pattern id="chart-grid" width="34" height="34" patternUnits="userSpaceOnUse">
            <path d="M 34 0 L 0 0 0 34" fill="none" stroke="rgba(59,46,33,0.12)" strokeWidth="0.7" />
          </pattern>
        </defs>

        <rect width={CHART_BOX.WIDTH} height={CHART_BOX.HEIGHT} fill="#e6dac1" />
        <rect width={CHART_BOX.WIDTH} height={CHART_BOX.HEIGHT} fill="url(#chart-grid)" />

        {/* Líneas de batimetría */}
        <path d="M 0 184 Q 170 166 340 188" fill="none" stroke="rgba(36,87,122,0.22)" strokeWidth="1" strokeDasharray="4 4" />
        <path d="M 0 122 Q 170 102 340 128" fill="none" stroke="rgba(36,87,122,0.2)" strokeWidth="1" strokeDasharray="3 5" />
        <path d="M 0 62 Q 170 46 340 68" fill="none" stroke="rgba(36,87,122,0.18)" strokeWidth="1" strokeDasharray="2 6" />

        {/* Costa de Bellaria (izquierda), desembocadura del río Uso con dos moli, e Igea Marina (derecha) */}
        <path
          d="M 0 210 L 154 210 L 154 176 L 161 176 L 161 248 L 0 248 Z M 179 248 L 179 176 L 186 176 L 186 210 L 340 210 L 340 248 Z"
          fill="#cbb994"
          stroke="#6b563b"
          strokeWidth="1.2"
        />
        <text x={78} y={236} textAnchor="middle" className="chart-coast-lbl">
          BELLARIA
        </text>
        <text x={262} y={236} textAnchor="middle" className="chart-coast-lbl">
          IGEA MARINA
        </text>

        {/* Rosa de los vientos discreta */}
        <g transform="translate(306, 36)" opacity="0.55">
          <circle r="14" fill="none" stroke="#59442b" strokeWidth="0.9" />
          <path d="M 0 -16 L 3 -3 L 0 -6 L -3 -3 Z" fill="#a8472e" />
          <path d="M 0 16 L 2.5 3 L -2.5 3 Z M -14 0 L -3 -2.5 L -3 2.5 Z M 14 0 L 3 -2.5 L 3 2.5 Z" fill="#59442b" />
          <text y="-18" textAnchor="middle" fontSize="7.5" fill="#59442b" fontWeight="bold">N</text>
        </g>

        {/* Derrota punteada desde la Teresina al destino */}
        {targetPt && (
          <line
            x1={boatPt.cx}
            y1={boatPt.cy}
            x2={targetPt.cx}
            y2={targetPt.cy}
            stroke="#a8472e"
            strokeWidth="1.6"
            strokeDasharray="5 4"
          />
        )}

        {/* Posición actual de la Teresina */}
        <g transform={`translate(${boatPt.cx}, ${boatPt.cy})`}>
          <circle r="4.5" fill="#24577a" stroke="#f3ead8" strokeWidth="1.4" />
        </g>

        {/* Nodos interactivos de caladeros / bancos */}
        {nodes.map((node) => {
          const { cx, cy } = projectToChart(node.x, node.z);
          const health = getBankHealth(node.ratio, node.closed);
          const stroke = HEALTH_STROKE[health];
          const isSel = node.id === selectedId;
          const r = isSel ? 13 : 10;

          return (
            <g
              key={node.id}
              transform={`translate(${cx}, ${cy})`}
              className={`chart-node ${isSel ? 'selected' : ''} ${node.closed ? 'closed' : ''} ${!onSelect ? 'readonly' : ''}`}
              onClick={() => { if (!node.closed && onSelect) { onSelect(node.id); } }}
            >
              {isSel && <circle r="18" fill="rgba(200,137,43,0.22)" stroke="#c8892b" strokeWidth="1.2" />}
              <circle r={r} fill={node.closed ? '#b8ae9c' : '#f7f0e0'} stroke={stroke} strokeWidth={isSel ? 2.6 : 2} />
              <text y="3" textAnchor="middle" className="chart-pct">
                {node.closed ? '×' : `${node.pct}%`}
              </text>
              <text y={r + 12} textAnchor="middle" className="chart-lbl">
                {node.name}
              </text>
            </g>
          );
        })}
      </svg>

      {selected && (
        <div className="chart-caption">
          <strong>{selected.fullName}</strong>
          <span>{selected.meta}</span>
        </div>
      )}
    </div>
  );
}
