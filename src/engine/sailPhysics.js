export const SAIL_POINT = Object.freeze({
  CALM: 'calm',
  IN_IRONS: 'in_irons',
  CLOSE_HAULED: 'close_hauled',
  BEAM_REACH: 'beam_reach',
  BROAD_REACH: 'broad_reach',
  RUNNING: 'running'
});

export const TRIM_MODE = Object.freeze({
  AUTO: 'auto',
  MANUAL: 'manual'
});

const DEG = Math.PI / 180;
const IN_IRONS_RAD = 35 * DEG;
const CLOSE_HAULED_RAD = 65 * DEG;
const BEAM_REACH_RAD = 115 * DEG;
const BROAD_REACH_RAD = 155 * DEG;

const EFF_IN_IRONS = 0.28;
const EFF_CLOSE_HAULED = 0.78;
const EFF_BEAM_REACH = 1.12;
const EFF_BROAD_REACH = 1.04;
const EFF_RUNNING = 0.88;

const BASE_SAIL_SPEED = 14.0;
const MOTOR_BASE_SPEED = 12.5;
const MIN_SAIL_COND = 0.35;
const MAX_HEEL_RAD = 0.22;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Clasifica la amura respecto al ángulo desde proa al viento (0 = proa al viento, PI = empopada).
function classifyPoint(angleFromHead) {
  if (angleFromHead < IN_IRONS_RAD) {
    return SAIL_POINT.IN_IRONS;
  }
  if (angleFromHead < CLOSE_HAULED_RAD) {
    return SAIL_POINT.CLOSE_HAULED;
  }
  if (angleFromHead < BEAM_REACH_RAD) {
    return SAIL_POINT.BEAM_REACH;
  }
  if (angleFromHead < BROAD_REACH_RAD) {
    return SAIL_POINT.BROAD_REACH;
  }
  return SAIL_POINT.RUNNING;
}

// Eficiencia aerodinámica base según amura (penalización suave en zona muerta).
function baseEfficiency(point) {
  switch (point) {
    case SAIL_POINT.IN_IRONS:
      return EFF_IN_IRONS;
    case SAIL_POINT.CLOSE_HAULED:
      return EFF_CLOSE_HAULED;
    case SAIL_POINT.BEAM_REACH:
      return EFF_BEAM_REACH;
    case SAIL_POINT.BROAD_REACH:
      return EFF_BROAD_REACH;
    case SAIL_POINT.RUNNING:
      return EFF_RUNNING;
    default:
      return 0.28;
  }
}

/**
 * Calcula estado de navegación a vela y motor a partir del rumbo y vector de viento.
 * Convención: heading=0 avanza hacia -Z; (windX, windZ) indica hacia dónde sopla el viento.
 */
export function computeSailState({
  heading = 0,
  windX = 0,
  windZ = 0,
  windForce = 1,
  sailCond = 100,
  motorActive = false,
  trimMode = TRIM_MODE.AUTO,
  manualTrim = 0
}) {
  const condFactor = clamp(sailCond / 100, MIN_SAIL_COND, 1);
  const windMag = Math.hypot(windX, windZ);

  if (windForce <= 0 || windMag < 0.001) {
    const speed = motorActive ? MOTOR_BASE_SPEED : BASE_SAIL_SPEED * 0.28 * condFactor;
    return {
      point: SAIL_POINT.CALM,
      efficiency: 0.28,
      maxSpeed: speed,
      heelAngle: 0,
      sailYaw: 0,
      peneloYaw: 0,
      luffing: false,
      windAngleFromHead: Math.PI
    };
  }

  const wx = windX / windMag;
  const wz = windZ / windMag;
  const fwdX = -Math.sin(heading);
  const fwdZ = -Math.cos(heading);

  const dot = clamp(fwdX * wx + fwdZ * wz, -1, 1);
  const cross = fwdX * wz - fwdZ * wx;
  const angleFromHead = Math.acos(clamp(-dot, -1, 1));
  const point = classifyPoint(angleFromHead);

  // Ángulo óptimo de la vela (orientación local Y) según lado y ángulo del viento.
  const windSide = cross >= 0 ? 1 : -1;
  const openRatio = clamp((angleFromHead - IN_IRONS_RAD) / (Math.PI - IN_IRONS_RAD), 0, 1);
  const optimalYaw = windSide * (0.14 + openRatio * 0.78);
  const sailYaw = trimMode === TRIM_MODE.MANUAL ? clamp(manualTrim, -0.95, 0.95) : optimalYaw;

  const trimDiff = Math.abs(sailYaw - optimalYaw);
  const trimMult = trimMode === TRIM_MODE.MANUAL ? clamp(1.06 - trimDiff * 0.25, 0.78, 1.06) : 1.0;

  const eff = baseEfficiency(point) * trimMult;
  const windScale = 0.58 + windForce * 0.22;
  const sailSpeed = BASE_SAIL_SPEED * windScale * condFactor * eff;
  const maxSpeed = motorActive ? Math.max(MOTOR_BASE_SPEED, sailSpeed + 3.5) : sailSpeed;

  // Signo negativo: viento hacia +X (estribor) inclina el mástil a sotavento (rotation.z < 0).
  const heelAngle = clamp(-cross * windForce * 0.055 * (point === SAIL_POINT.IN_IRONS ? 0.35 : 1), -MAX_HEEL_RAD, MAX_HEEL_RAD);

  // Dirección local del Penelo (veleta) apuntando hacia donde fluye el viento.
  const peneloYaw = Math.atan2(wx, wz) - heading;

  return {
    point,
    efficiency: eff,
    maxSpeed,
    heelAngle,
    sailYaw,
    peneloYaw,
    luffing: point === SAIL_POINT.IN_IRONS && !motorActive,
    windAngleFromHead: angleFromHead
  };
}
