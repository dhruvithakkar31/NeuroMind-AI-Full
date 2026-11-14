import React, { useEffect, useRef, useCallback } from 'react';
import Plotly from 'plotly.js/dist/plotly';

// ─── Standard 10-20 EEG Electrode Positions (unit-sphere Cartesian) ──────────
const EEG_ELECTRODES: { name: string; x: number; y: number; z: number }[] = [
  { name: 'Fp1', x: -0.31, y: 0.95,  z: 0.0  },
  { name: 'Fp2', x:  0.31, y: 0.95,  z: 0.0  },
  { name: 'F7',  x: -0.72, y: 0.69,  z: 0.0  },
  { name: 'F3',  x: -0.55, y: 0.69,  z: 0.46 },
  { name: 'Fz',  x:  0.0,  y: 0.69,  z: 0.72 },
  { name: 'F4',  x:  0.55, y: 0.69,  z: 0.46 },
  { name: 'F8',  x:  0.72, y: 0.69,  z: 0.0  },
  { name: 'T3',  x: -1.0,  y: 0.0,   z: 0.0  },
  { name: 'C3',  x: -0.72, y: 0.0,   z: 0.69 },
  { name: 'Cz',  x:  0.0,  y: 0.0,   z: 1.0  },
  { name: 'C4',  x:  0.72, y: 0.0,   z: 0.69 },
  { name: 'T4',  x:  1.0,  y: 0.0,   z: 0.0  },
  { name: 'T5',  x: -0.72, y: -0.5,  z: 0.0  },
  { name: 'P3',  x: -0.55, y: -0.5,  z: 0.46 },
  { name: 'Pz',  x:  0.0,  y: -0.5,  z: 0.72 },
  { name: 'P4',  x:  0.55, y: -0.5,  z: 0.46 },
  { name: 'T6',  x:  0.72, y: -0.5,  z: 0.0  },
  { name: 'O1',  x: -0.31, y: -0.95, z: 0.0  },
  { name: 'O2',  x:  0.31, y: -0.95, z: 0.0  },
];

// ─── UV Sphere geometry (hardcoded, ~50 vertices) ────────────────────────────
// Generated via parametric approach: theta in [0,π], phi in [0,2π]
// 6 latitude rings × 8 longitude segments + 2 poles = 50 vertices
const SPHERE_SCALE = 1.08; // slightly larger than electrode sphere

function buildUVSphere(): {
  x: number[]; y: number[]; z: number[];
  i: number[]; j: number[]; k: number[];
} {
  const nLat = 7;   // latitude divisions (rings between poles)
  const nLon = 10;  // longitude divisions
  const vx: number[] = [];
  const vy: number[] = [];
  const vz: number[] = [];

  // Top pole
  vx.push(0); vy.push(SPHERE_SCALE); vz.push(0);

  // Rings
  for (let la = 1; la < nLat; la++) {
    const theta = (Math.PI * la) / nLat; // 0 → π
    for (let lo = 0; lo < nLon; lo++) {
      const phi = (2 * Math.PI * lo) / nLon;
      vx.push(SPHERE_SCALE * Math.sin(theta) * Math.cos(phi));
      vy.push(SPHERE_SCALE * Math.cos(theta));
      vz.push(SPHERE_SCALE * Math.sin(theta) * Math.sin(phi));
    }
  }

  // Bottom pole
  vx.push(0); vy.push(-SPHERE_SCALE); vz.push(0);

  const fi: number[] = [];
  const fj: number[] = [];
  const fk: number[] = [];

  const poleTop = 0;
  const poleBot = vx.length - 1;

  // Top cap — connect pole to first ring
  for (let lo = 0; lo < nLon; lo++) {
    const a = 1 + lo;
    const b = 1 + (lo + 1) % nLon;
    fi.push(poleTop); fj.push(a); fk.push(b);
  }

  // Middle quads → two triangles each
  for (let la = 0; la < nLat - 2; la++) {
    const rowStart = 1 + la * nLon;
    const nextRowStart = rowStart + nLon;
    for (let lo = 0; lo < nLon; lo++) {
      const a = rowStart + lo;
      const b = rowStart + (lo + 1) % nLon;
      const c = nextRowStart + lo;
      const d = nextRowStart + (lo + 1) % nLon;
      fi.push(a); fj.push(b); fk.push(c);
      fi.push(b); fj.push(d); fk.push(c);
    }
  }

  // Bottom cap — connect last ring to bottom pole
  const lastRingStart = 1 + (nLat - 2) * nLon;
  for (let lo = 0; lo < nLon; lo++) {
    const a = lastRingStart + lo;
    const b = lastRingStart + (lo + 1) % nLon;
    fi.push(a); fj.push(poleBot); fk.push(b);
  }

  return { x: vx, y: vy, z: vz, i: fi, j: fj, k: fk };
}

const SPHERE_GEOMETRY = buildUVSphere();

// ─── Default camera ───────────────────────────────────────────────────────────
const DEFAULT_CAMERA = {
  eye:    { x: 1.6, y: 1.0, z: 0.8 },
  center: { x: 0,   y: 0,   z: 0   },
  up:     { x: 0,   y: 1,   z: 0   },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────
function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

/** Map a 0-1 value to a cool→warm color string */
function alphaToColor(norm: number): string {
  // cool: rgb(50, 130, 220)  →  warm: rgb(240, 60, 30)
  const r = Math.round(lerp(50,  240, norm));
  const g = Math.round(lerp(130,  60, norm));
  const b = Math.round(lerp(220,  30, norm));
  return `rgb(${r},${g},${b})`;
}

// ─── Props ────────────────────────────────────────────────────────────────────
export interface Brain3DViewerProps {
  /** electrode name → alpha-band (8–13 Hz) power */
  bandPowers?: Record<string, number>;
  /** channel names to highlight with a ring */
  highlightChannels?: string[];
  /** estimated equivalent current dipole centroid coordinates {x, y, z} */
  dipoleCenter?: { x: number; y: number; z: number } | null;
  /** plot title */
  title?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
const Brain3DViewer: React.FC<Brain3DViewerProps> = ({
  bandPowers,
  highlightChannels = [],
  dipoleCenter,
  title = '3D Brain Activity Viewer',
}) => {
  const divRef = useRef<HTMLDivElement>(null);
  const initializedRef = useRef(false);

  // ── Build Plotly traces ────────────────────────────────────────────────────
  const buildTraces = useCallback((): Plotly.Data[] => {
    // 1. Scalp surface
    const scalpTrace: Plotly.Data = {
      type: 'mesh3d' as const,
      x: SPHERE_GEOMETRY.x,
      y: SPHERE_GEOMETRY.y,
      z: SPHERE_GEOMETRY.z,
      i: SPHERE_GEOMETRY.i,
      j: SPHERE_GEOMETRY.j,
      k: SPHERE_GEOMETRY.k,
      color: '#1e3a5f',
      opacity: 0.18,
      flatshading: false,
      lighting: {
        ambient:    0.7,
        diffuse:    0.6,
        specular:   0.3,
        roughness:  0.5,
        fresnel:    0.4,
      },
      lightposition: { x: 100, y: 200, z: 150 },
      showscale: false,
      hoverinfo: 'skip' as const,
      name: 'Scalp',
    } as Plotly.Data;

    // 2. Determine normalisation range for band powers
    let minPow = Infinity;
    let maxPow = -Infinity;
    if (bandPowers) {
      for (const v of Object.values(bandPowers)) {
        if (v < minPow) minPow = v;
        if (v > maxPow) maxPow = v;
      }
    }
    const range = maxPow - minPow || 1;

    // 3. Electrode markers
    const ex: number[] = [];
    const ey: number[] = [];
    const ez: number[] = [];
    const eColors: string[] = [];
    const eText: string[] = [];
    const eSizes: number[] = [];

    for (const el of EEG_ELECTRODES) {
      ex.push(el.x * 1.01); // sit just outside scalp
      ey.push(el.y * 1.01);
      ez.push(el.z * 1.01);

      const power = bandPowers?.[el.name];
      if (power !== undefined) {
        const norm = (power - minPow) / range;
        eColors.push(alphaToColor(norm));
        eText.push(`${el.name}<br>α power: ${power.toFixed(2)} µV²/Hz`);
      } else {
        eColors.push('#4a5568'); // neutral slate
        eText.push(`${el.name}<br>No data`);
      }

      const isHighlighted = highlightChannels.includes(el.name);
      eSizes.push(isHighlighted ? 14 : 10);
    }

    const electrodeTrace: Plotly.Data = {
      type: 'scatter3d' as const,
      mode: 'markers+text' as const,
      x: ex,
      y: ey,
      z: ez,
      text: EEG_ELECTRODES.map((e) => e.name),
      textposition: 'top center' as const,
      textfont: { size: 9, color: '#cbd5e0' },
      hovertext: eText,
      hoverinfo: 'text' as const,
      marker: {
        size: eSizes,
        color: eColors,
        symbol: 'circle' as const,
        line: {
          color: highlightChannels.length
            ? EEG_ELECTRODES.map((e) =>
                highlightChannels.includes(e.name) ? '#f6e05e' : 'rgba(0,0,0,0)'
              )
            : 'rgba(0,0,0,0)',
          width: 2,
        },
        opacity: 0.95,
      },
      name: 'Electrodes',
    } as Plotly.Data;

    // 4. Estimated Equivalent Current Dipole (ECD) Source Trace
    const traces: Plotly.Data[] = [scalpTrace, electrodeTrace];
    if (dipoleCenter) {
      const dipoleTrace: Plotly.Data = {
        type: 'scatter3d' as const,
        mode: 'markers+text' as const,
        x: [dipoleCenter.x],
        y: [dipoleCenter.y],
        z: [dipoleCenter.z],
        text: ['Dipole Center (ECD)'],
        textposition: 'bottom center' as const,
        textfont: { size: 10, color: '#f59e0b', family: 'sans-serif' },
        marker: {
          size: 16,
          color: '#f59e0b',
          symbol: 'diamond' as const,
          line: { color: '#ffffff', width: 2 },
          opacity: 0.95,
        },
        hoverinfo: 'text' as const,
        hovertext: [`ECD Source Centroid<br>X: ${dipoleCenter.x}, Y: ${dipoleCenter.y}, Z: ${dipoleCenter.z}`],
        name: 'Dipole Source',
      } as Plotly.Data;
      traces.push(dipoleTrace);
    }

    // 5. Color-scale legend trace (invisible scatter carrying colorscale)
    const legendTrace: Plotly.Data = {
      type: 'scatter3d' as const,
      mode: 'markers' as const,
      x: [null as unknown as number],
      y: [null as unknown as number],
      z: [null as unknown as number],
      marker: {
        size: 0,
        color: [0],
        colorscale: [
          [0,   'rgb(50,130,220)'],
          [0.5, 'rgb(145,95,125)'],
          [1,   'rgb(240,60,30)'],
        ],
        cmin: minPow === Infinity ? 0 : minPow,
        cmax: maxPow === -Infinity ? 1 : maxPow,
        colorbar: {
          title: {
            text: 'α Power<br>(µV²/Hz)',
            font: { color: '#a0aec0', size: 11 },
          },
          thickness: 14,
          len: 0.5,
          x: 1.02,
          y: 0.5,
          tickfont: { color: '#a0aec0', size: 10 },
          outlinecolor: 'rgba(0,0,0,0)',
          bgcolor: 'rgba(0,0,0,0)',
        },
        showscale: true,
        opacity: 0,
      },
      hoverinfo: 'skip' as const,
      showlegend: false,
      name: '_colorbar',
    } as Plotly.Data;

    traces.push(legendTrace);
    return traces;
  }, [bandPowers, highlightChannels]);

  // ── Layout ─────────────────────────────────────────────────────────────────
  const buildLayout = useCallback(
    (camera?: Plotly.LayoutAxis): Partial<Plotly.Layout> => ({
      title: {
        text: title,
        font: { color: '#e2e8f0', size: 15, family: 'Inter, sans-serif' },
        x: 0.5,
        xanchor: 'center',
      },
      paper_bgcolor: 'transparent',
      plot_bgcolor:  'transparent',
      scene: {
        camera: (camera as Plotly.LayoutAxis) ?? (DEFAULT_CAMERA as unknown as Plotly.LayoutAxis),
        bgcolor: 'rgba(10,14,26,0)',
        xaxis: {
          visible: false,
          showgrid: false,
          zeroline: false,
          showspikes: false,
          range: [-1.3, 1.3],
        } as Partial<Plotly.SceneAxis>,
        yaxis: {
          visible: false,
          showgrid: false,
          zeroline: false,
          showspikes: false,
          range: [-1.3, 1.3],
        } as Partial<Plotly.SceneAxis>,
        zaxis: {
          visible: false,
          showgrid: false,
          zeroline: false,
          showspikes: false,
          range: [-1.3, 1.3],
        } as Partial<Plotly.SceneAxis>,
        aspectmode: 'cube' as const,
      },
      margin: { l: 0, r: 60, t: 40, b: 0 },
      legend: { font: { color: '#a0aec0' } },
      hoverlabel: {
        bgcolor: '#1a202c',
        bordercolor: '#4a5568',
        font: { color: '#e2e8f0', size: 12 },
      },
    }),
    [title]
  );

  // ── Init plot ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!divRef.current) return;

    const config: Partial<Plotly.Config> = {
      displayModeBar: true,
      modeBarButtonsToRemove: ['toImage', 'sendDataToCloud'] as Plotly.ModeBarDefaultButtons[],
      displaylogo: false,
      responsive: true,
    };

    if (!initializedRef.current) {
      Plotly.newPlot(divRef.current, buildTraces(), buildLayout(), config);
      initializedRef.current = true;
    } else {
      // Preserve current camera when re-rendering on prop changes
      const currentLayout = (divRef.current as HTMLDivElement & { layout?: Partial<Plotly.Layout> }).layout;
      const currentCamera = currentLayout?.scene?.camera;
      Plotly.react(
        divRef.current,
        buildTraces(),
        buildLayout(currentCamera as Plotly.LayoutAxis | undefined),
        config
      );
    }
  }, [buildTraces, buildLayout]);

  // ── Cleanup on unmount ─────────────────────────────────────────────────────
  useEffect(() => {
    const el = divRef.current;
    return () => {
      if (el) {
        Plotly.purge(el);
        initializedRef.current = false;
      }
    };
  }, []);

  // ── Reset camera ───────────────────────────────────────────────────────────
  const handleResetView = useCallback(() => {
    if (!divRef.current) return;
    Plotly.relayout(divRef.current, {
      'scene.camera': DEFAULT_CAMERA as unknown as Plotly.LayoutAxis,
    });
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        background: '#0a0e1a',
        borderRadius: '12px',
        overflow: 'hidden',
      }}
    >
      {/* Reset View button */}
      <button
        onClick={handleResetView}
        style={{
          position: 'absolute',
          top: 10,
          right: 10,
          zIndex: 10,
          padding: '5px 12px',
          background: 'rgba(255,255,255,0.08)',
          border: '1px solid rgba(255,255,255,0.18)',
          borderRadius: '6px',
          color: '#e2e8f0',
          fontSize: '12px',
          cursor: 'pointer',
          backdropFilter: 'blur(4px)',
          transition: 'background 0.2s',
        }}
        onMouseEnter={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background =
            'rgba(255,255,255,0.18)';
        }}
        onMouseLeave={(e) => {
          (e.currentTarget as HTMLButtonElement).style.background =
            'rgba(255,255,255,0.08)';
        }}
      >
        ↺ Reset View
      </button>

      {/* Plotly container */}
      <div
        ref={divRef}
        style={{ width: '100%', height: '100%', minHeight: '400px' }}
      />

      {/* Legend hint */}
      <div
        style={{
          position: 'absolute',
          bottom: 10,
          left: 14,
          color: '#718096',
          fontSize: '11px',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        Drag to rotate · Scroll to zoom · Alpha (8–13 Hz) band power
      </div>
    </div>
  );
};

export default Brain3DViewer;
