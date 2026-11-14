import React from "react";

interface LogoProps {
  size?: number;
  withText?: boolean;
  textClass?: string;
  showBadge?: boolean;
  subtitle?: string;
  theme?: "dark" | "light" | "white";
  iconVariant?: "squircle" | "isolated";
}

export function Logo({
  size = 42,
  withText = true,
  textClass = "",
  showBadge = true,
  subtitle = "Decoding the Brain with Precision AI",
  theme = "dark",
  iconVariant = "squircle"
}: LogoProps) {
  const isLight = theme === "light";

  return (
    <div className="flex items-center gap-3 select-none group cursor-pointer">
      {/* Brand Icon Mark */}
      <div
        className="relative flex items-center justify-center shrink-0 transition-transform duration-500 group-hover:scale-105"
        style={{ width: size, height: size }}
      >
        {/* Subtle Ambient Radial Glow */}
        <div
          className="absolute inset-0 rounded-2xl blur-lg opacity-40 group-hover:opacity-80 transition-opacity duration-500 pointer-events-none"
          style={{
            background: "radial-gradient(circle, rgba(0, 240, 255, 0.4) 0%, rgba(124, 58, 237, 0.3) 60%, transparent 80%)"
          }}
        />

        <img
          src={iconVariant === "isolated" ? "/brand/neuromind-icon-transparent.png" : "/brand/neuromind-app-icon-squircle.png"}
          alt="NeuroMind AI"
          width={size}
          height={size}
          className={`relative z-10 w-full h-full object-contain ${
            iconVariant === "isolated"
              ? "filter drop-shadow-[0_0_10px_rgba(0,240,255,0.4)]"
              : "rounded-2xl border border-white/10 shadow-lg shadow-cyan-950/40"
          }`}
        />
      </div>

      {/* Typography: NEUROMIND AI */}
      {withText && (
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span
              className={
                "text-xl font-extrabold tracking-tight flex items-center " +
                (isLight ? "text-slate-900 " : "text-white ") +
                textClass
              }
            >
              <span className="font-black tracking-[0.04em]">NEURO</span>
              <span className="font-extrabold bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-400 bg-clip-text text-transparent">
                MIND
              </span>
            </span>

            {showBadge && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-black tracking-widest uppercase bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-sm shadow-cyan-950/40">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                AI
              </span>
            )}
          </div>

          {subtitle && (
            <span className="text-[9px] tracking-[0.16em] uppercase text-slate-400 font-semibold -mt-0.5 hidden sm:block">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function LogoMark({
  size = 64,
  variant = "squircle",
  className = ""
}: {
  size?: number;
  variant?: "squircle" | "isolated";
  className?: string;
  theme?: string;
}) {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 group ${className}`}
      style={{ width: size, height: size }}
    >
      {/* Ambient Neural Backlight */}
      <div
        className="absolute inset-0 rounded-2xl blur-xl opacity-50 group-hover:opacity-90 transition-opacity duration-700 pointer-events-none"
        style={{
          background: "radial-gradient(circle, rgba(0, 240, 255, 0.45) 0%, rgba(124, 58, 237, 0.35) 60%, transparent 80%)"
        }}
      />

      <img
        src={variant === "isolated" ? "/brand/neuromind-icon-transparent.png" : "/brand/neuromind-app-icon-squircle.png"}
        alt="NeuroMind AI"
        width={size}
        height={size}
        className={`relative z-10 w-full h-full object-contain transition-transform duration-500 group-hover:scale-105 ${
          variant === "isolated"
            ? "filter drop-shadow-[0_0_14px_rgba(0,240,255,0.45)]"
            : "rounded-2xl border border-white/10 shadow-2xl shadow-cyan-950/50"
        }`}
      />
    </div>
  );
}

export default Logo;
