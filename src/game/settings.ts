// Player settings (the pause screen's DEFINIÇÕES page): one list of options, kept between visits (localStorage).
// Every option here moves something real in the game; "restart" ones are read once at boot. The Cheats page holds
// the cheats: switches and values like the rest, and buttons (`action`, run by main.ts's bindAction).
export type Tab = 'som' | 'graficos' | 'controlos' | 'ecra' | 'teclas' | 'cheats';
export const TABS: { id: Tab; label: string }[] = [
  { id: 'som', label: 'Som' }, { id: 'graficos', label: 'Gráficos' }, { id: 'controlos', label: 'Controlos' },
  { id: 'ecra', label: 'Ecrã' }, { id: 'teclas', label: 'Teclas' }, { id: 'cheats', label: 'Cheats' },
];
/** The weather setting's values: 0 automatic, then world/weather.ts LEVELS in order. */
export const TEMPO_NAMES = ['Automático', 'Céu limpo', 'Nublado', 'Chuvisco', 'Chuva', 'Chuva forte', 'Tempestade'];
/** Gráficos › Limite de FPS, value by value: 0 the pacer's own choice, N about N a second, -1 every refresh. */
export const FPS_CAPS = [0, 30, 60, 120, -1];

export interface Setting {
  id: string; label: string; desc: string;
  /** The page it's on and the heading it sits under. */
  tab?: Tab; group?: string;
  /** range: a bar; toggle: on / off; choice: one of `opts` (the value is its index; ← → go round); action: a button
   *  (Enter or a click runs it, `btn` says what it gives) */
  kind: 'range' | 'toggle' | 'choice' | 'action';
  btn?: string;
  /** The value is the game's own right now (the hour): no default to go back to, R leaves it. */
  live?: boolean;
  min?: number; max?: number; step?: number; def: number;
  /** Shown value ("45 %", "1,2x"). */
  fmt?: (v: number) => string;
  /** A choice's values, in order. */
  opts?: string[];
  /** What each value does (a toggle: [off, on]), under the description. */
  says?: string[];
  /** Takes effect on the next start. */
  restart?: boolean;
}

const pct = (v: number) => `${Math.round(v)} %`;
export const SETTINGS: Setting[] = [
  { id: 'master', tab: 'som', group: 'Volume', label: 'Volume geral', desc: 'Todo o som do jogo de uma vez: rádio, motores, cidade e efeitos.', kind: 'range', min: 0, max: 100, step: 5, def: 100, fmt: pct },
  { id: 'radio', tab: 'som', group: 'Volume', label: 'Rádio', desc: 'As estações de rádio dentro dos veículos. Também muda com - e + a conduzir.', kind: 'range', min: 0, max: 100, step: 5, def: 20, fmt: pct },
  { id: 'vehicles', tab: 'som', group: 'Volume', label: 'Veículos', desc: 'O motor dos carros e das motas: rotação, mudanças, escape.', kind: 'range', min: 0, max: 100, step: 5, def: 100, fmt: pct },
  { id: 'ambient', tab: 'som', group: 'Volume', label: 'Ambiente', desc: 'O som à tua volta: a brisa, gaivotas, grilos, vento, chuva e trovoada.', kind: 'range', min: 0, max: 100, step: 5, def: 100, fmt: pct },
  { id: 'effects', tab: 'som', group: 'Volume', label: 'Efeitos', desc: 'Tiros, impactos e o resto dos efeitos sonoros.', kind: 'range', min: 0, max: 100, step: 5, def: 100, fmt: pct },
  { id: 'bgMute', tab: 'som', group: 'Janela', label: 'Silenciar em segundo plano', desc: 'O som do jogo quando passas para outra janela ou outro separador.', kind: 'toggle', def: 0,
    says: ['O rádio e a cidade continuam a tocar por trás das outras janelas.', 'Tudo se cala quando sais do jogo e volta quando regressas.'] },

  { id: 'perfPreset', tab: 'graficos', group: 'Imagem', label: 'Modo desempenho (PC fraco)', desc: 'Desce a resolução para 70 %, desliga AO, brilho e feixes e usa SMAA para ganhar muito FPS em PCs mais fracos.', kind: 'action', btn: 'Ativar', def: 0 },
  { id: 'res', tab: 'graficos', group: 'Imagem', label: 'Resolução', desc: 'A resolução a que o jogo é desenhado, em relação ao ecrã. Menos é mais rápido, mais é mais nítido (pede uma placa gráfica forte).', kind: 'range', min: 50, max: 150, step: 10, def: 100, fmt: pct },
  { id: 'fpsCap', tab: 'graficos', group: 'Imagem', label: 'Limite de FPS', desc: 'Quantas imagens por segundo o jogo desenha, no máximo.', kind: 'choice', opts: ['Automático', '30', '60', '120', 'Máximo'], def: 0,
    says: ['O ritmo mais alto que o PC aguenta sem falhar imagens, para o movimento sair sempre igual.', 'Metade do trabalho da placa gráfica: para portáteis e PCs fracos.', 'Até 60 por segundo. Num ecrã rápido, poupa a placa gráfica e o ventilador.', 'Até 120 por segundo, para ecrãs de 120 Hz ou mais.', 'Uma imagem a cada atualização do ecrã, mesmo quando algumas chegam tarde.'] },
  { id: 'aa', tab: 'graficos', group: 'Imagem', label: 'Anti-serrilhado', desc: 'Como se alisam as bordas em escada dos prédios, dos fios e das grades.', kind: 'choice', opts: ['Temporal (TAA)', 'SMAA'], def: 0,
    says: ['Junta várias imagens seguidas: bordas lisas, sem cintilar nas linhas finas. Precisa da oclusão de ambiente ligada.', 'Alisa cada imagem sozinha: um pouco mais nítido, mas os fios e as grades cintilam.'] },
  { id: 'shadows', tab: 'graficos', group: 'Luz e sombra', label: 'Sombras', desc: 'Sombras do sol, dos prédios e das árvores. Desligar dá mais FPS.', kind: 'toggle', def: 1, restart: true },
  { id: 'ao', tab: 'graficos', group: 'Luz e sombra', label: 'Oclusão de ambiente', desc: 'A sombra suave nos cantos, debaixo dos carros e entre as casas, que assenta tudo no chão.', kind: 'toggle', def: 1,
    says: ['Mais FPS, mas tudo parece pousado no chão. O anti-serrilhado passa a SMAA.', 'Os cantos e as frestas escurecem como na vida real.'] },
  { id: 'bloom', tab: 'graficos', group: 'Luz e sombra', label: 'Brilho das luzes', desc: 'O halo suave à volta das luzes fortes: candeeiros, faróis, sol.', kind: 'toggle', def: 1 },
  { id: 'feixes', tab: 'graficos', group: 'Luz e sombra', label: 'Feixes dos faróis', desc: 'Os feixes de luz dos faróis à noite, na chuva e no nevoeiro.', kind: 'toggle', def: 1 },

  { id: 'sens', tab: 'controlos', group: 'Rato', label: 'Sensibilidade do rato', desc: 'A velocidade com que a câmara roda quando mexes o rato.', kind: 'range', min: 0.25, max: 2.5, step: 0.05, def: 1, fmt: (v) => `${v.toFixed(2).replace('.', ',')}x` },
  { id: 'sensAim', tab: 'controlos', group: 'Rato', label: 'Sensibilidade a apontar', desc: 'A velocidade da câmara com o botão direito carregado (a apontar), em relação à do rato. Mais baixa para mirar com calma.', kind: 'range', min: 25, max: 200, step: 5, def: 100, fmt: pct },
  { id: 'invertY', tab: 'controlos', group: 'Rato', label: 'Inverter vertical', desc: 'Rato para cima olha para baixo, como num avião.', kind: 'toggle', def: 0 },

  { id: 'brilho', tab: 'ecra', group: 'Imagem', label: 'Brilho', desc: 'A luz da imagem toda, de dia e de noite. Sobe num ecrã escuro ou com sol na sala, desce numa sala às escuras.', kind: 'range', min: 50, max: 150, step: 5, def: 100, fmt: pct },
  { id: 'fov', tab: 'ecra', group: 'Imagem', label: 'Campo de visão', desc: 'Quanto se vê para os lados com a câmara por fora. Mais largo mostra mais rua, mais estreito aproxima.', kind: 'range', min: 50, max: 85, step: 1, def: 62, fmt: (v) => `${Math.round(v)}°` },
  { id: 'fovFp', tab: 'ecra', group: 'Imagem', label: 'Campo de visão (1.ª pessoa)', desc: 'O mesmo de dentro do carro e do capacete, na mota (Z). Mais largo mostra mais do habitáculo e da mota, mais estreito aproxima a estrada.', kind: 'range', min: 60, max: 78, step: 1, def: 68, fmt: (v) => `${Math.round(v)}°` },
  { id: 'minimap', tab: 'ecra', group: 'Interface', label: 'Minimapa', desc: 'O mapa no canto e as indicações do GPS.', kind: 'toggle', def: 1 },
  { id: 'hints', tab: 'ecra', group: 'Interface', label: 'Ajuda de teclas', desc: 'A lista de teclas no canto do ecrã ao começar.', kind: 'toggle', def: 1 },
  { id: 'fpsMeter', tab: 'ecra', group: 'Interface', label: 'Mostrar FPS', desc: 'Um contador no canto: imagens por segundo, a pior imagem dos últimos 2 segundos e o gráfico de cada imagem.', kind: 'toggle', def: 0 },

  { id: 'deus', tab: 'cheats', group: 'Jogador', label: 'Modo deus', desc: 'Não perdes vida: nem com tiros, quedas ou atropelamentos, nem com fome ou sede.', kind: 'toggle', def: 1,
    says: ['Levas dano como toda a gente, e a fome e a sede contam.', 'A vida fica sempre cheia.'] },
  { id: 'dinheiro', tab: 'cheats', group: 'Jogador', label: 'Dinheiro', desc: 'Mais €10.000 na carteira, para o stand e para as compras.', kind: 'action', btn: '+€10.000', def: 0 },
  { id: 'procurado', tab: 'cheats', group: 'Polícia', label: 'Tirar a polícia', desc: 'As estrelas vão a zero e a polícia deixa de te procurar.', kind: 'action', btn: 'Limpar', def: 0 },
  { id: 'estrela', tab: 'cheats', group: 'Polícia', label: 'Mais uma estrela', desc: 'A polícia procura-te com mais força: uma estrela de cada vez, até cinco.', kind: 'action', btn: '+1 estrela', def: 0 },
  { id: 'tempo', tab: 'cheats', group: 'Mundo', label: 'Tempo', desc: 'O tempo na vila. Fica guardado; Y também o muda, pela mesma ordem.', kind: 'choice', opts: TEMPO_NAMES, def: 0,
    says: ['Muda sozinho, devagar, ao longo do dia.', 'Sol, sem nuvens nem chuva.', 'Nuvens a tapar o céu, sem chuva.', 'Uma chuva miudinha que molha as ruas.', 'Chuva a sério, com poças no chão.', 'Chuva grossa, vento e alguns trovões ao longe.', 'Chuva, vento forte, relâmpagos e trovões.'] },
  { id: 'hora', tab: 'cheats', group: 'Mundo', label: 'Hora do dia', desc: 'Põe o relógio nesta hora: o sol, as sombras e as luzes da vila acompanham. T salta para a parte seguinte do dia.', kind: 'range', min: 0, max: 23.5, step: 0.5, def: 12, fmt: (v) => `${String(Math.floor(v)).padStart(2, '0')}:${v % 1 ? '30' : '00'}`, live: true },
  { id: 'relogio', tab: 'cheats', group: 'Mundo', label: 'Parar o relógio', desc: 'A hora fica onde está: o dia não passa.', kind: 'toggle', def: 0,
    says: ['O dia passa como sempre.', 'A hora fica parada até voltares a pôr o relógio a andar.'] },
  { id: 'lento', tab: 'cheats', group: 'Mundo', label: 'Câmara lenta', desc: 'O mundo todo a um terço da velocidade: carros, pessoas, chuva e tiros.', kind: 'toggle', def: 0 },
];

/** The TECLAS page: what each key does (read only), under headings. In `keys`, 'LMB' / 'RMB' / 'MMB' / 'MOUSE' are
 *  drawn as the mouse, and '/' and '+' as plain text between the keys. */
export interface KeyRow { group: string; keys: string[]; what: string; desc: string }
export const KEYS: KeyRow[] = [
  { group: 'A pé', keys: ['W', 'A', 'S', 'D'], what: 'Andar', desc: 'Para a frente, para trás e para os lados, para onde a câmara olha.' },
  { group: 'A pé', keys: ['MOUSE'], what: 'Olhar à volta', desc: 'A câmara segue o rato. A velocidade está em Controlos.' },
  { group: 'A pé', keys: ['Shift'], what: 'Correr', desc: 'Enquanto carregas. Num campo ou num court, corres como um jogador.' },
  { group: 'A pé', keys: ['Alt', '/', 'Caps Lock'], what: 'Andar devagar', desc: 'Um passo calmo, enquanto carregas.' },
  { group: 'A pé', keys: ['Ctrl'], what: 'Baixar-se', desc: 'Agachado enquanto carregas.' },
  { group: 'A pé', keys: ['Espaço'], what: 'Saltar / esquivar', desc: 'Numa luta de punhos esquivas-te em vez de saltar (com A ou D, para o lado).' },
  { group: 'A pé', keys: ['E'], what: 'Interagir', desc: 'Abrir e fechar portas, entrar no stand, pedir ao balcão.' },
  { group: 'A pé', keys: ['Q'], what: 'Abrigar-se', desc: 'Encosta-te à parede mais perto; Q outra vez para sair do abrigo.' },
  { group: 'A pé', keys: ['F'], what: 'Entrar / sair do veículo', desc: 'O carro ou a mota mais perto. Levar o carro de alguém dá uma estrela.' },

  { group: 'Armas', keys: ['Tab'], what: 'Armas e itens', desc: 'Carrega para abrir a roda (o mundo abranda); a roda do rato passa para os itens. Um toque volta à última arma.' },
  { group: 'Armas', keys: ['1', '/', '2'], what: 'Punhos / pistola', desc: 'Escolhe logo, sem abrir a roda.' },
  { group: 'Armas', keys: ['RMB'], what: 'Apontar', desc: 'Por cima do ombro: a bala vai para o ponto no meio do ecrã.' },
  { group: 'Armas', keys: ['LMB'], what: 'Disparar / murro', desc: 'Com a pistola dispara (da anca, se não estiveres a apontar). Com os punhos dá um murro; com comida na mão, come.' },
  { group: 'Armas', keys: ['R'], what: 'Recarregar', desc: 'Um carregador novo na pistola.' },
  { group: 'Armas', keys: ['X'], what: 'Silenciador', desc: 'Tira ou põe o silenciador da pistola.' },

  { group: 'Veículos', keys: ['W', '/', 'S'], what: 'Acelerar / travar', desc: 'S trava e, parado, faz marcha-atrás.' },
  { group: 'Veículos', keys: ['A', '/', 'D'], what: 'Virar', desc: 'Na mota também inclina.' },
  { group: 'Veículos', keys: ['Espaço'], what: 'Travão de mão', desc: 'Para derrapar nas curvas apertadas.' },
  { group: 'Veículos', keys: ['Shift', '+', 'W', '/', 'S'], what: 'Cavalinho / stoppie', desc: 'Na mota: Shift + W levanta a roda da frente, Shift + S a de trás.' },
  { group: 'Veículos', keys: ['Q'], what: 'Rádio', desc: 'Carrega para abrir as estações e escolhe com o rato ou com A / D.' },
  { group: 'Veículos', keys: ['-', '/', '+'], what: 'Volume do rádio', desc: 'De 5 em 5 %. Também em Som › Rádio.' },
  { group: 'Veículos', keys: ['V'], what: 'Câmara', desc: 'Muda a distância da câmara.' },
  { group: 'Veículos', keys: ['C'], what: 'Olhar para trás', desc: 'Enquanto carregas.' },
  { group: 'Veículos', keys: ['B'], what: 'Endireitar o carro', desc: 'Põe o carro outra vez nas rodas depois de capotar.' },

  { group: 'Mundo', keys: ['T'], what: 'Hora do dia', desc: 'Salta para a parte seguinte do dia: manhã, tarde, pôr do sol, noite.' },
  { group: 'Mundo', keys: ['Y'], what: 'Mudar o tempo', desc: 'Automático, céu limpo, nublado, chuvisco, chuva, chuva forte, tempestade e de novo automático. Fica guardado (também em Cheats › Tempo).' },
  { group: 'Mundo', keys: ['N'], what: 'Próxima missão', desc: 'Começa a missão seguinte.' },
  { group: 'Mundo', keys: ['G'], what: 'Voo livre', desc: 'Uma câmara livre para ver a vila do alto: W A S D e o rato, Espaço e C sobem e descem, Shift vai mais depressa. G outra vez para sair.' },

  { group: 'Mapa e menus', keys: ['M', '/', 'Esc'], what: 'Mapa', desc: 'Abre e fecha o mapa da vila; o jogo fica em pausa.' },
  { group: 'Mapa e menus', keys: ['O'], what: 'Definições', desc: 'No mapa, abre esta página. Esc volta ao mapa.' },
  { group: 'Mapa e menus', keys: ['LMB'], what: 'Marcar destino', desc: 'No mapa: um clique põe o GPS a caminho dali; outro clique no mesmo sítio tira-o. Arrastar mexe o mapa.' },
  { group: 'Mapa e menus', keys: ['MMB'], what: 'Aproximar / afastar', desc: 'No mapa, à volta do cursor.' },
  { group: 'Mapa e menus', keys: ['T'], what: 'Viajar para o cursor', desc: 'No mapa: vais para a rua mais perto do cursor, a pé ou no veículo em que estás.' },
  { group: 'Mapa e menus', keys: ['Espaço'], what: 'Centrar o mapa', desc: 'No mapa: volta a ti.' },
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
  if (s?.kind === 'choice') { const n = s.opts!.length; v = ((Math.round(v) % n) + n) % n; }
  const e = ext.get(id);
  if (e) e.set(v); else { vals[id] = v; localStorage.setItem(KEY, JSON.stringify(vals)); }
  for (const f of subs) f(id);
}
/** An option whose value lives elsewhere (the radio keeps its own). */
export function bindSetting(id: string, get: () => number, set: (v: number) => void) { ext.set(id, { get, set }); }
export function onSetting(f: (id: string) => void) { subs.push(f); }
/** Every option on a page back to its default (or one option: `only`); buttons and live values have none. */
export function resetSettings(tab: Tab, only?: string) { for (const s of SETTINGS) if (s.tab === tab && s.kind !== 'action' && !s.live && (!only || s.id === only)) setSetting(s.id, s.def); }
/** What a Cheats button does (main.ts binds them by id). */
const acts = new Map<string, () => void>();
export function bindAction(id: string, f: () => void) { acts.set(id, f); }
export function runAction(id: string) { acts.get(id)?.(); }

// Som › Silenciar em segundo plano: with another window or tab in front, every channel goes quiet (each follows the
// master: the buses below and the radio in main.ts listen for it)
let away = false;
const checkAway = () => {
  const a = !!setting('bgMute') && (document.hidden || !document.hasFocus());
  if (a === away) return;
  away = a;
  for (const f of subs) f('master');
};
if (typeof document !== 'undefined') {
  addEventListener('blur', checkAway); addEventListener('focus', checkAway); document.addEventListener('visibilitychange', checkAway);
  onSetting((id) => { if (id === 'bgMute') checkAway(); });
}

/** Volume (0..1) of a sound channel, with the master in it. */
export function channelGain(ch: 'vehicles' | 'ambient' | 'effects' | 'radio'): number { return away ? 0 : (setting('master') / 100) * (ch === 'radio' ? 1 : setting(ch) / 100); }

/** A gain node in front of ctx.destination for a channel, kept in step with the settings (one per context). */
const buses = new Map<string, GainNode>();
const ids = new WeakMap<AudioContext, number>(); let nid = 0;
// The game runs behind the loading screen for its last seconds (warm-up), so it would be heard over the loading
// music: main.ts holds every game channel at 0 until you press Enter, then fades them in.
let held = false;
const busGain = (ch: 'vehicles' | 'ambient' | 'effects') => (held ? 0 : channelGain(ch));
export function holdGameAudio() { held = true; for (const [, b] of buses) b.gain.value = 0; }
export function releaseGameAudio() {
  if (!held) return; held = false;
  for (const [k, b] of buses) b.gain.setTargetAtTime(busGain(k.split(':')[1] as 'vehicles' | 'ambient' | 'effects'), b.context.currentTime, 0.15);
}
export function channelBus(ctx: AudioContext, ch: 'vehicles' | 'ambient' | 'effects'): AudioNode {
  let id = ids.get(ctx); if (id === undefined) { id = nid++; ids.set(ctx, id); }
  const k = `${id}:${ch}`;
  let g = buses.get(k);
  if (!g) {
    const bus = ctx.createGain(); g = bus;
    bus.gain.value = busGain(ch); bus.connect(ctx.destination); buses.set(k, bus);
    onSetting((sid) => { if (sid === ch || sid === 'master') bus.gain.setTargetAtTime(busGain(ch), ctx.currentTime, 0.03); });
  }
  return g;
}
