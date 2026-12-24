import "./style.css";
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import $ from "jquery";
import type { NeatConfig } from "@firecms/neat";
import { NeatGradient } from "@firecms/neat";

declare global {
  interface Window {
    neat: NeatGradient; // hoặc kiểu cụ thể nếu có
  }
}

// Define your config
const config: NeatConfig = {
  colors: [
    {
      color: "#FF5772",
      enabled: true,
    },
    {
      color: "#4CB4BB",
      enabled: true,
    },
    {
      color: "#FFC600",
      enabled: true,
    },
    {
      color: "#8B6AE6",
      enabled: true,
    },
    {
      color: "#2E0EC7",
      enabled: true,
    },
  ],
  speed: 2,
  horizontalPressure: 3,
  verticalPressure: 4,
  waveFrequencyX: 3,
  waveFrequencyY: 3,
  waveAmplitude: 8,
  shadows: 0,
  highlights: 3,
  colorBrightness: 0.8,
  colorSaturation: 5,
  wireframe: false,
  colorBlending: 8,
  backgroundColor: "#07070f",
  backgroundAlpha: 1,
  grainScale: 3,
  grainIntensity: 0.2,
  grainSpeed: 1,
  resolution: 1,
};

// define an element with id="gradient" in your html
export function initNeatGradient() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.documentElement.classList.add("nd-static-bg");
    return;
  }
  const canvas = document.getElementById("gradient");
  if (canvas instanceof HTMLCanvasElement) {
    const neat = new NeatGradient({
      ref: canvas,
      ...config,
    });

    window.neat = neat;
  }
}

export function testViteLibrary() {
  console.log("Vite library successfully imported!");
}

export { $ };

