const WAVE_WORDS = [
  "Monsoon", "Littoral", "Harbor", "Tidal", "Monsoon", "Saltwater",
  "Estuarine", "Beach", "Lagoon", "Coconut", "Sandbar", "Pelagic",
  "Sunrise", "Mudflat", "Conch", "Coralline", "Chalcid", "Ghat",
  "Summit", "Mangrove", "Dhol", "Cashew", "Feni", "Konkan",
  "Backwater", "Riverine", "Terracotta", "Cyclonic", "Felice", "Varca",
];

const NERD_WORDS = [
  "Compiler", "Daemon", "Kernel", "Proxy", "Snapshot", "Pipeline",
  "Overclock", "Monolith", "Rebase", "Thread", "Daemon", "Signal",
  "Boilerplate", "Singleton", "Queryset", "Runtime", "Protocol",
  "Latency", "Bytecode", "Lambda", "Sentry", "Vaporframe", "Crypt",
  "Relay", "Bootstrap", "Stencil", "Handshake", "Constructor",
];

const TIERS = ["I", "II", "III"];

function hashString(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function builderClass(name, stack) {
  const seedStr = `${String(name).trim().toLowerCase()}|${String(stack).trim().toLowerCase()}`;
  const seed = hashString(seedStr || "anonymous builder");
  const wave = WAVE_WORDS[seed % WAVE_WORDS.length];
  const nerd = NERD_WORDS[(seed >>> 5) % NERD_WORDS.length];
  const tier = TIERS[(seed >>> 11) % TIERS.length];
  return { wave, nerd, tier, label: `${wave} ${nerd}`, tierTag: `CLASS ${tier}` };
}