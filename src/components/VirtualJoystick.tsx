import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronsDown, ChevronsUp } from "lucide-react";
import type { VirtualFlightInput } from "../engine/cosmicEngine.ts";

interface VirtualJoystickProps {
  onInput: (patch: Partial<VirtualFlightInput>) => void;
  size?: number;
  label?: string;
}

/**
 * 360-degree 2-Axis Analog Touch Flight Joystick (Left Thumb):
 * Uses pointer capture for simultaneous multi-touch steering + firing/altitude.
 * Up/Down -> forward [-1..1], Left/Right -> turn [+1..-1].
 */
export function VirtualJoystick({
  onInput,
  size = 112,
  label = "Flight joystick",
}: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const activePointerRef = useRef<number | null>(null);
  const onInputRef = useRef(onInput);
  onInputRef.current = onInput;

  const [knob, setKnob] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  const maxRadius = Math.round(size * 0.32);
  const knobSize = Math.round(size * 0.4);

  const resetStick = useCallback(() => {
    activePointerRef.current = null;
    setKnob({ x: 0, y: 0, active: false });
    onInputRef.current({ forward: 0, turn: 0 });
  }, []);

  useEffect(() => {
    return () => {
      onInputRef.current({ forward: 0, turn: 0 });
    };
  }, []);

  const updateFromClientPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > maxRadius && dist > 0.0001) {
        const ratio = maxRadius / dist;
        dx *= ratio;
        dy *= ratio;
      }

      setKnob({ x: dx, y: dy, active: true });

      const normX = dx / maxRadius; // -1 (left) .. +1 (right)
      const normY = dy / maxRadius; // -1 (up)   .. +1 (down)
      const deadzone = 0.08;
      const mag = Math.hypot(normX, normY);

      if (mag < deadzone) {
        onInputRef.current({ forward: 0, turn: 0 });
        return;
      }

      // Smooth response curve outside deadzone
      const rescale = (mag - deadzone) / (1 - deadzone);
      const curved = rescale * (0.45 + 0.55 * rescale);
      const unitX = normX / mag;
      const unitY = normY / mag;

      const forward = Number(Math.max(-1, Math.min(1, -unitY * curved)).toFixed(3));
      const turn = Number(Math.max(-1, Math.min(1, -unitX * curved)).toFixed(3));
      onInputRef.current({ forward, turn });
    },
    [maxRadius]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    activePointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  return (
    <div
      ref={baseRef}
      role="slider"
      aria-label={label}
      aria-valuetext={`forward ${Math.round((-knob.y / maxRadius) * 100)}%, turn ${Math.round((-knob.x / maxRadius) * 100)}%`}
      tabIndex={-1}
      data-sfx="none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onLostPointerCapture={resetStick}
      style={{ width: size, height: size, touchAction: "none" }}
      className={`relative rounded-full select-none touch-none pointer-events-auto flex items-center justify-center transition-shadow ${
        knob.active
          ? "glass-panel-strong border-2 border-cyan-400/80 shadow-[0_0_26px_rgba(34,211,238,0.42)]"
          : "glass-panel border border-slate-400/35 dark:border-white/20 shadow-lg"
      }`}
    >
      {/* Inner telemetry ring & crosshair */}
      <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-cyan-400/30" />
      <div className="pointer-events-none absolute w-full h-px bg-cyan-400/15" />
      <div className="pointer-events-none absolute h-full w-px bg-cyan-400/15" />

      {/* Cardinal direction ticks */}
      <span className="pointer-events-none absolute top-1.5 text-[8px] font-mono tracking-widest text-cyan-500/75 dark:text-cyan-300/75">
        THR
      </span>
      <span className="pointer-events-none absolute bottom-1.5 text-[8px] font-mono tracking-widest text-slate-400/70">
        REV
      </span>
      <span className="pointer-events-none absolute left-2 text-[8px] font-mono text-slate-400/70">
        L
      </span>
      <span className="pointer-events-none absolute right-2 text-[8px] font-mono text-slate-400/70">
        R
      </span>

      {/* Movable analog thumb puck */}
      <div
        style={{
          width: knobSize,
          height: knobSize,
          transform: `translate3d(${knob.x.toFixed(1)}px, ${knob.y.toFixed(1)}px, 0)`,
          transition: knob.active ? "none" : "transform 140ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`pointer-events-none rounded-full flex items-center justify-center border ${
          knob.active
            ? "bg-gradient-to-br from-cyan-300 via-cyan-400 to-sky-500 border-white/80 shadow-[0_0_20px_rgba(34,211,238,0.85)]"
            : "bg-gradient-to-br from-cyan-400/80 to-sky-600/80 border-white/50 shadow-[0_4px_14px_rgba(0,0,0,0.4)]"
        }`}
      >
        <div className="w-3.5 h-3.5 rounded-full bg-white/80 shadow-inner" />
      </div>
    </div>
  );
}

interface AltitudeJoystickProps {
  onInput: (patch: Partial<VirtualFlightInput>) => void;
  height?: number;
  width?: number;
  label?: string;
}

/**
 * 1-Axis Spring-Centered Vertical Altitude Throttle Stick (Right Thumb):
 * Slide Up -> Ascend (+1), Slide Down -> Descend (-1).
 */
export function AltitudeJoystick({
  onInput,
  height = 112,
  width = 48,
  label = "Altitude joystick",
}: AltitudeJoystickProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const activePointerRef = useRef<number | null>(null);
  const onInputRef = useRef(onInput);
  onInputRef.current = onInput;

  const [offsetY, setOffsetY] = useState(0);
  const [active, setActive] = useState(false);

  const maxTravel = Math.round(height * 0.3);
  const puckSize = Math.round(width * 0.76);

  const resetStick = useCallback(() => {
    activePointerRef.current = null;
    setOffsetY(0);
    setActive(false);
    onInputRef.current({ vertical: 0 });
  }, []);

  useEffect(() => {
    return () => {
      onInputRef.current({ vertical: 0 });
    };
  }, []);

  const updateFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cy = rect.top + rect.height * 0.5;
      const dy = Math.max(-maxTravel, Math.min(maxTravel, clientY - cy));
      setOffsetY(dy);
      setActive(true);

      const norm = -dy / maxTravel; // +1 up, -1 down
      const deadzone = 0.08;
      if (Math.abs(norm) < deadzone) {
        onInputRef.current({ vertical: 0 });
        return;
      }
      const sign = Math.sign(norm);
      const val = ((Math.abs(norm) - deadzone) / (1 - deadzone)) * sign;
      onInputRef.current({ vertical: Number(Math.max(-1, Math.min(1, val)).toFixed(3)) });
    },
    [maxTravel]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    activePointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClientY(e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    updateFromClientY(e.clientY);
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetStick();
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      aria-label={label}
      aria-valuenow={Math.round((-offsetY / maxTravel) * 100)}
      aria-valuemin={-100}
      aria-valuemax={100}
      tabIndex={-1}
      data-sfx="none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onLostPointerCapture={resetStick}
      style={{ width, height, touchAction: "none" }}
      className={`relative rounded-full select-none touch-none pointer-events-auto flex flex-col items-center justify-between py-2 transition-shadow ${
        active
          ? "glass-panel-strong border-2 border-violet-400/80 shadow-[0_0_24px_rgba(167,139,250,0.45)]"
          : "glass-panel border border-slate-400/35 dark:border-white/20 shadow-lg"
      }`}
    >
      <ChevronsUp className="pointer-events-none w-3.5 h-3.5 text-violet-400/80" />
      <div className="pointer-events-none absolute inset-y-6 w-0.5 rounded-full bg-violet-400/25" />
      <div className="pointer-events-none absolute w-5 h-px bg-violet-400/35 top-1/2" />
      <ChevronsDown className="pointer-events-none w-3.5 h-3.5 text-violet-400/80" />

      {/* Spring-centered vertical altitude puck */}
      <div
        style={{
          width: puckSize,
          height: puckSize,
          transform: `translate3d(0, ${offsetY.toFixed(1)}px, 0)`,
          transition: active ? "none" : "transform 140ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`pointer-events-none absolute top-1/2 -mt-[18px] rounded-full flex items-center justify-center border ${
          active
            ? "bg-gradient-to-br from-violet-300 via-violet-400 to-fuchsia-500 border-white/80 shadow-[0_0_18px_rgba(167,139,250,0.85)]"
            : "bg-gradient-to-br from-violet-400/80 to-indigo-500/80 border-white/50 shadow-md"
        }`}
      >
        <span className="text-[7px] font-mono font-bold text-white tracking-tighter">
          ALT
        </span>
      </div>
    </div>
  );
}
