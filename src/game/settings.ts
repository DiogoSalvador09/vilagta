// Player settings (the pause screen's DEFINIÇÕES tab): one list of options, kept between visits (localStorage).
// Every option here moves something real in the game; "restart" ones are read once at boot.
export type Tab = 'som' | 'graficos' | 'controlos' | 'ecra' | 'mundo' | 'teclas';
export const TABS: { id: Tab; label: string }[] = [
  { id: 'som', label: 'Som' }, { id: 'graficos', label: 'Gráficos' }, { id: 'controlos', label: 'Controlos' },
  { id: 'ecra', label: 'Ecrã' }, { id: 'mundo', label: 'Mundo' }, { id: 'teclas', label: 'Teclas' },
];
/** The weather setting's values: 0 automatic, then world/weather.ts LEVELS in order. */
export const TEMPO_NAMES = ['Automático', 'Céu limpo', 'Nublado', 'Chuvisco', 'Chuva', 'Chuva forte', 'Tempestade'];

export interface Setting {
  id: string; tab: Tab; label: string; desc: string;
  kind: 'range' | 'toggle';
  min?: number; max?: number; step?: number; def: number;
  /** Shown value ("45 %", "1,2x"). */
  fmt?: (v: number) => string;
  /** Takes effect on the next start. */
  restart?: boolean;
}

const pct = (v: number) => `${Math.round(v)} %`;
export const SETTINGS: Setting[] = [
  { id: 'master', tab: 'som', label: 'Volume geral', desc: 'Todo o som do jogo de uma vez: rádio, motores, cidade e efeitos.', kind: 'range', min: 0, max: 100, step: 5, def: 100, fmt: pct },
  { id: 'radio', tab: 'som', label: 'Rádio', desc: 'As estações de rádio dentro dos veículos. Também muda com - e + a conduzir.', kind: 'range', min: 0, max: 100, step: 5, def: 20, fmt: pct },
  { id: 'vehicles', tab: 'som', label: 'Veículos', desc: 'O motor dos carros e das motas: rotação, mudanças, escape.', kind: 'range', min: 0, max: 100, step: 5, def: 100, fmt: pct },
  { id: 'ambient', tab: 'som', label: 'Ambiente', desc: 'O som à tua volta: a brisa, gaivotas, grilos, vento, chuva e trovoada.', kind: 'range', min: 0, max: 100, step: 5, def: 100, fmt: pct },
  { id: 'effects', tab: 'som', label: 'Efeitos', desc: 'Tiros, impactos e o resto dos efeitos sonoros.', kind: 'range', min: 0, max: 100, step: 5, def: 100, fmt: pct },

  { id: 'res', tab: 'graficos', label: 'Resolução', desc: 'A resolução a que o jogo é desenhado. Menos é mais rápido, mais é mais nítido (pede uma placa gráfica forte).', kind: 'range', min: 50, max: 150, step: 10, def: 100, fmt: pct, restart: true },
  { id: 'shadows', tab: 'graficos', label: 'Sombras', desc: 'Sombras do sol, dos prédios e das árvores. Desligar dá mais FPS.', kind: 'toggle', def: 1, restart: true },
  { id: 'bloom', tab: 'graficos', label: 'Brilho das luzes', desc: 'O halo suave à volta das luzes fortes: candeeiros, faróis, sol.', kind: 'toggle', def: 1 },

  { id: 'sens', tab: 'controlos', label: 'Sensibilidade do rato', desc: 'A velocidade com que a câmara roda quando mexes o rato.', kind: 'range', min: 0.25, max: 2.5, step: 0.05, def: 1, fmt: (v) => `${v.toFixed(2).replace('.', ',')}x` },
  { id: 'invertY', tab: 'controlos', label: 'Inverter vertical', desc: 'Rato para cima olha para baixo, como num avião.', kind: 'toggle', def: 0 },

  { id: 'minimap', tab: 'ecra', label: 'Minimapa', desc: 'O mapa redondo no canto e as indicações do GPS.', kind: 'toggle', def: 1 },
  { id: 'fov', tab: 'ecra', label: 'Campo de visão', desc: 'Quanto se vê para os lados. Mais largo mostra mais rua, mais estreito aproxima.', kind: 'range', min: 50, max: 85, step: 1, def: 62, fmt: (v) => `${Math.round(v)}°` },
  { id: 'hints', tab: 'ecra', label: 'Ajuda de teclas', desc: 'A lista de teclas no canto do ecrã ao começar.', kind: 'toggle', def: 1 },

  { id: 'tempo', tab: 'mundo', label: 'Tempo', desc: 'Automático: o tempo muda sozinho, do céu limpo à tempestade, igual para todos. Ou escolhe um e fica sempre assim (também na consola: tempo limpo).', kind: 'range', min: 0, max: 6, step: 1, def: 0, fmt: (v) => TEMPO_NAMES[Math.round(v)] ?? '' },
];

/** The TECLAS tab: what each key does (read only). */
export const KEYS: [string, string][] = [
  ['W A S D', 'Andar / conduzir'], ['Rato', 'Olhar à volta'], ['Shift', 'Correr'], ['Ctrl', 'Baixar'], ['Espaço', 'Saltar / travão de mão'],
  ['F', 'Entrar e sair de veículos'], ['E', 'Interagir (portas, lojas)'], ['Tab', 'Armas e itens'], ['Botão direito', 'Apontar'],
  ['Botão esquerdo', 'Disparar / comer'], ['R', 'Recarregar'], ['X', 'Silenciador'], ['Q', 'Rádio no veículo / abrigar a pé'],
  ['- / +', 'Volume do rádio'], ['V', 'Câmara'], ['C', 'Olhar para trás'], ['T', 'Hora do dia'], ['Y', 'Mudar o tempo'], ['B', 'Endireitar o carro'],
  ['N', 'Próxima missão'], ['M / Esc', 'Mapa e definições'], ['T (no mapa)', 'Viajar para o cursor'], ['\\ (ao lado do 1)', 'Consola de comandos'],
];

const KEY = 'vila.settings';
const vals: Record<string, number> = {};
try { Object.assign(vals, JSON.parse(localStorage.getItem(KEY) ?? '{}')); } catch { /* fresh */ }
const ext = new Map<string, { get(): number; set(v: number): void }>();
const subs: ((id: string) => void)[] = [];

export function setting(id: string): number {
  const e = ext.get(id); if (e) return e.get();
  const s = SETTINGS.find((x) => x.id === id);
  const v = vals[id];
  return typeof v === 'number' && isFinite(v) ? v : (s?.def ?? 0);
}
export function setSetting(id: string, v: number) {
  const s = SETTINGS.find((x) => x.id === id);
  if (s?.kind === 'range') v = Math.min(s.max!, Math.max(s.min!, Math.round(v / s.step!) * s.step!));
  if (s?.kind === 'toggle') v = v ? 1 : 0;
  const e = ext.get(id);
  if (e) e.set(v); else { vals[id] = v; localStorage.setItem(KEY, JSON.stringify(vals)); }
  for (const f of subs) f(id);
}
/** An option whose value lives elsewhere (the radio keeps its own). */
export function bindSetting(id: string, get: () => number, set: (v: number) => void) { ext.set(id, { get, set }); }
export function onSetting(f: (id: string) => void) { subs.push(f); }
export function resetSettings(tab?: Tab) { for (const s of SETTINGS) if (!tab || s.tab === tab) setSetting(s.id, s.def); }

/** Volume (0..1) of a sound channel, with the master in it. */
export function channelGain(ch: 'vehicles' | 'ambient' | 'effects' | 'radio'): number { return (setting('master') / 100) * (ch === 'radio' ? 1 : setting(ch) / 100); }

/** A gain node in front of ctx.destination for a channel, kept in step with the settings (one per context). */
const buses = new Map<string, GainNode>();
const ids = new WeakMap<AudioContext, number>(); let nid = 0;
export function channelBus(ctx: AudioContext, ch: 'vehicles' | 'ambient' | 'effects'): AudioNode {
  let id = ids.get(ctx); if (id === undefined) { id = nid++; ids.set(ctx, id); }
  const k = `${id}:${ch}`;
  let g = buses.get(k);
  if (!g) {
    const bus = ctx.createGain(); g = bus;
    bus.gain.value = channelGain(ch); bus.connect(ctx.destination); buses.set(k, bus);
    onSetting((sid) => { if (sid === ch || sid === 'master') bus.gain.setTargetAtTime(channelGain(ch), ctx.currentTime, 0.03); });
  }
  return g;
}
