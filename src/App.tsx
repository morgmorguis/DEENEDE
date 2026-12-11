import { PracticeBar, usePracticeOn } from './components/Practice';
import { isPractice } from './party/practice';
import { useEffect, useRef, useState } from 'react';
import { useChar, useStore } from './store';
import { HpBar } from './components/Hp';
import { SheetTab } from './components/Sheet';
import { CombatTab } from './components/Combat';
import { AssistantTab } from './components/Assistant';
import { RulesTab } from './components/Rules';
import { SettingsTab } from './components/Settings';
import { NotesDrawer } from './components/Notes';
import { Toast } from './components/common';
import { armorClass } from './rules/calc';
import { classById } from './rules/srd';
import { InfoBubble } from './components/InfoBubble';
import { CombatReportModal, saveCombatReport, DmCombatTab, DmLogin, EncounterInvite, MiniLog, PartyTab, PlayerCombatTab, TurnBanner, TvView, isDmEntry } from './components/Party';
import { DmRosterTab } from './components/DmRoster';
import { TreasureTab } from './components/Treasure';
import { DmGroupTab } from './components/DmGroup';
import { DmCampaignTab, RecapNotifier } from './components/Campaign';
import { RollPrompt } from './components/Rolls';
import { ImageNotifier } from './components/Images';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TransitionFx, useFx } from './components/Transition';
import { CombatFxFeed } from './components/CombatFx';
import { BattleFeed, BattleSceneFx } from './components/BattleScenes';
import { LevelUpFx } from './components/LevelUpFx';
import { ConfirmHost } from './components/Confirm';
import { AvatarTab } from './components/Avatar';
import { useAvatarEditor } from './features';
import { resumeParty, useParty } from './party/client';
import { L, T, setLang } from './i18n';
import { applyScene, setDmIcon } from './scenes';
import { installAudioUnlock } from './sound';

type Tab = 'sheet' | 'avatar' | 'combat' | 'party' | 'dmcombat' | 'group' | 'campaign' | 'roster' | 'treasure' | 'assistant' | 'rules' | 'settings';

export default function App() {
  const c = useChar();
  const lang = useStore((s) => s.settings.lang);
  const theme = useStore((s) => s.settings.theme);
  const design = useStore((s) => s.settings.design ?? 'classic');
  const avatarOn = useAvatarEditor();
  // El idioma vive en un módulo: lo fijamos antes de pintar los hijos
  setLang(lang);
  // Al abrir un enlace de la partida (?join= / ?dm=) se va directo a «Partida»
  const [tab, setTab] = useState<Tab>(() => (/[?&](join|dm|view)=/.test(window.location.search) ? 'party' : 'sheet'));
  useEffect(() => { resumeParty(); }, []);
  // Los navegadores no dejan sonar nada hasta el primer toque
  useEffect(() => installAudioUnlock(), []);
  // Otras pantallas pueden pedir cambiar de pestaña (p. ej. «Ir a la pestaña Combate»)
  useEffect(() => {
    const go = (ev: Event) => setTab((ev as CustomEvent<Tab>).detail);
    window.addEventListener('dnd-tab', go);
    return () => window.removeEventListener('dnd-tab', go);
  }, []);
  const partyOnline = useParty((s) => s.status === 'online');
  // Combate lanzado (la preparación del DM aún no cuenta: los jugadores no la ven)
  const sharedCombat = useParty((s) => !!s.view?.encounter.active && s.view.encounter.phase !== 'prep');
  const preparing = useParty((s) => !!s.view?.encounter.active && s.view.encounter.phase === 'prep');
  const sharedPhase = useParty((s) => s.view?.encounter.phase);
  const view = useParty((s) => s.view);
  // Jugador con el combate lanzado que aún no ha aceptado el aviso
  const needAccept = !!view && view.you.role === 'player' && sharedCombat
    && view.encounter.order.some((x) => x.kind === 'pc' && x.ownerId === view.you.id)
    && !view.encounter.accepted.includes(view.you.id) && !view.encounter.ready.includes(view.you.id);
  const [endReport, setEndReport] = useState(false);
  const partyCode = useParty((s) => s.view?.code);
  const joinedAt = useParty((s) => s.joinedAt);
  const role = useParty((s) => s.role);
  const practiceOn = usePracticeOn((s) => s.on);
  // Conexión discreta: al unirte fuera de combate vuelves a tu ficha; la app solo te interrumpe si el DM hace algo
  useEffect(() => {
    // En el 🧪 modo prueba no hace falta (se entra y se cambia de papel a menudo)
    if (!joinedAt || role !== 'player' || sharedCombat || isPractice(useParty.getState().conn?.url)) return;
    const t = window.setTimeout(() => {
      setTab((cur) => (cur === 'party' ? 'sheet' : cur));
      useStore.getState().showToast(T('🟢 Conectado a la partida', '🟢 Connected to the game'), [
        T('Sigue usando la app con normalidad. Te avisaré si el DM empieza un combate, te da algo o comparte una imagen.', 'Keep using the app as usual. I’ll let you know if the DM starts a combat, gives you something or shares an image.'),
        T('La pestaña Partida (🟢) tiene la party, las imágenes y lo que te han dado.', 'The Game tab (🟢) has the party, images and what you’ve been given.'),
      ]);
    }, 900);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [joinedAt]);
  // Conectado como DM: sin ficha de personaje, con Partida y Personajes
  const dmMode = useParty((s) => s.role === 'dm' && !!s.conn);
  // El portal del DM tiene su propio icono y título (también en la app de Windows y en el móvil)
  useEffect(() => { setDmIcon(dmMode || isDmEntry()); }, [dmMode]);
  const viewerMode = useParty((s) => !!s.conn?.viewer);
  const play = useFx((s) => s.play);

  // El DM lanza el combate: a él le lleva a su pestaña; al jugador le llega el aviso (al aceptarlo, «¡COMBATE!»).
  // «¡A LUCHAR!» cuando todos están listos. Al terminar, el jugador vuelve a su ficha con el informe del combate.
  const prev = useRef<{ active: boolean; phase?: string; dm: boolean } | null>(null);
  const hasView = !!view;
  useEffect(() => {
    // Mientras se (re)conecta no hay vista: no es que el combate haya terminado
    if (!hasView) return;
    const before = prev.current;
    prev.current = { active: sharedCombat, phase: sharedPhase, dm: dmMode };
    if (!before) return;
    // Ha cambiado de papel (🧪 modo prueba: jugador ↔ DM): solo se le lleva a su pestaña de combate
    if (before.dm !== dmMode) { if (sharedCombat) setTab(dmMode ? 'dmcombat' : 'combat'); return; }
    if (sharedCombat && !before.active) {
      setEndReport(false);
      if (dmMode) { play('combat', undefined, T('Esperando a que los jugadores acepten', 'Waiting for the players to accept')); setTab('dmcombat'); }
    } else if (!sharedCombat && before.active && !dmMode) {
      // Fin del combate compartido: recuperar munición y recoger armas arrojadizas
      useStore.getState().recoverConsumables();
      setTab('sheet');
      setEndReport(true);
      const v = useParty.getState().view;
      if (v) saveCombatReport(v);
    } else if (sharedCombat && before.phase === 'setup' && sharedPhase === 'running' && !needAccept) {
      // La presentación con los retratos («VS») la lanza BattleFeed; con las animaciones apagadas no sale nada
      if (!dmMode) setTab('combat');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedCombat, sharedPhase, play, dmMode, hasView]);
  const accepted = () => {
    play('combat', undefined, T('Revisa tu estado y pulsa «Listo»', 'Check your status and tap “Ready”'));
    setTab('combat');
  };
  useEffect(() => {
    if (!avatarOn && tab === 'avatar') setTab('sheet');
    if (dmMode && (tab === 'sheet' || tab === 'avatar' || tab === 'combat' || tab === 'assistant')) setTab('party');
    if (!dmMode && (tab === 'roster' || tab === 'treasure' || tab === 'group' || tab === 'dmcombat' || tab === 'campaign')) setTab('party');
  }, [dmMode, tab, avatarOn]);
  // En combate, fondo de batalla: el de la partida compartida (el mismo para todos) o el del combate en solitario
  const sharedScene = useParty((s) => s.view?.encounter.scene ?? null);
  const combatScene = sharedCombat ? sharedScene : c.combat.active && !dmMode ? (c.combat.scene ?? 0) : null;
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    applyScene(theme, design, combatScene);
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg2').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#1b1512');
  }, [theme, design, combatScene]);
  const [notesOpen, setNotesOpen] = useState(false);
  const inCombat = c.combat.active;
  const endTurn = useStore((s) => s.endTurn);
  const cls = classById(c.classId);

  // Iconos pixel art de public/iconos (scripts/arte/iconos.py); el punto indica partida conectada o combate compartido
  const tabs: { id: Tab; icon: string; label: string; short?: string; dot?: string }[] = dmMode ? [
    { id: 'party', icon: 'party', label: T('Partida', 'Game') },
    { id: 'dmcombat', icon: 'combat', label: T('Combate', 'Combat'), dot: sharedCombat ? 'combat' : preparing ? 'online' : undefined },
    { id: 'group', icon: 'group', label: T('Grupo', 'Party') },
    { id: 'campaign', icon: 'sheet', label: T('Campaña', 'Campaign') },
    { id: 'roster', icon: 'roster', label: T('Personajes', 'Characters') },
    { id: 'treasure', icon: 'treasure', label: T('Tesoro', 'Treasure') },
    { id: 'rules', icon: 'rules', label: T('Reglas', 'Rules') },
    { id: 'settings', icon: 'settings', label: T('Ajustes', 'Settings') },
  ] : [
    { id: 'sheet', icon: 'sheet', label: T('Hoja', 'Sheet') },
    ...(avatarOn ? [{ id: 'avatar' as Tab, icon: 'avatar', label: T('Aspecto', 'Looks') }] : []),
    { id: 'combat', icon: 'combat', label: T('Combate', 'Combat'), dot: sharedCombat ? 'combat' : undefined },
    { id: 'party', icon: 'party', label: T('Partida', 'Game'), dot: partyOnline ? 'online' : undefined },
    { id: 'assistant', icon: 'assistant', label: T('Asistente', 'Assistant'), short: T('Chat', 'Chat') },
    { id: 'rules', icon: 'rules', label: T('Reglas', 'Rules') },
    { id: 'settings', icon: 'settings', label: T('Ajustes', 'Settings') },
  ];

  if (viewerMode) return <div className="app" key={lang}><TvView /><TransitionFx /><CombatFxFeed /><BattleFeed /><BattleSceneFx /></div>;
  // Enlace del DM (…/dm): entrada propia, sin ficha de jugador
  if (isDmEntry() && !dmMode) return <div className="app" key={lang}><DmLogin /><ConfirmHost /><Toast /></div>;

  return (
    <div className={`app ${inCombat ? 'in-combat' : ''}`} key={lang}>
      <header className={`topbar ${practiceOn ? 'with-practice' : ''}`}>
        <PracticeBar />
        {dmMode ? (
          <div className="topbar-row dm-top">
            <b><img className="ico dm-ico" src="icon-dm-192.png" alt="" /> DM</b>
            <span className="muted small grow">{T('Partida', 'Game')} {partyCode ?? '…'} · {partyOnline ? T('conectado', 'connected') : T('reconectando…', 'reconnecting…')}</span>
            {(sharedCombat || preparing) && <button className="combat-badge" onClick={() => setTab('dmcombat')}><img className="ico" src="iconos/combat.png" alt="" /> {preparing ? T('Preparando', 'Preparing') : sharedPhase === 'setup' ? T('Antesala', 'Antechamber') : T('En combate', 'In combat')}</button>}
          </div>
        ) : (<>
        <div className="topbar-row">
          {c.portrait && <img className="top-avatar" src={c.portraitThumb ?? c.portrait} alt="" onClick={() => setTab('sheet')} />}
          <button className="who" onClick={() => setTab('sheet')}>
            <b>{c.name || T('Sin nombre', 'Unnamed')}</b>
            <span className="muted small">{cls ? L(cls.name) : c.className} {c.level} · {T('CA', 'AC')} {armorClass(c).value}</span>
          </button>
          {inCombat ? (
            <button className="combat-badge" onClick={() => setTab('combat')}><img className="ico" src="iconos/combat.png" alt="" /> {T('Ronda', 'Round')} {c.combat.round}</button>
          ) : (
            <button className="btn small" onClick={() => setTab('combat')}><img className="ico" src="iconos/combat.png" alt="" /> {T('Combate', 'Combat')}</button>
          )}
        </div>
        <HpBar />
        {inCombat && tab !== 'combat' && (
          <div className="combat-strip">
            <span className={c.combat.action ? 'used' : ''}>{T('Acción', 'Action')}</span>
            <span className={c.combat.bonus ? 'used' : ''}>{T('Adicional', 'Bonus')}</span>
            <span className={c.combat.reaction ? 'used' : ''}>{T('Reacción', 'Reaction')}</span>
            <button className="link small" onClick={endTurn}>{T('Fin de turno', 'End turn')} ⏭️</button>
          </div>
        )}
        </>)}
      </header>

      <main className="content">
        <ErrorBoundary key={tab} where={tab} onBack={() => setTab(dmMode ? 'party' : 'sheet')}>
        {tab === 'sheet' && <SheetTab />}
        {avatarOn && tab === 'avatar' && <AvatarTab />}
        {tab === 'combat' && (sharedCombat && !dmMode ? <PlayerCombatTab /> : <CombatTab />)}
        {tab === 'party' && <PartyTab />}
        {tab === 'roster' && <DmRosterTab />}
        {tab === 'treasure' && <TreasureTab />}
        {tab === 'group' && <DmGroupTab />}
        {tab === 'campaign' && <DmCampaignTab />}
        {tab === 'dmcombat' && <DmCombatTab />}
        {tab === 'assistant' && <AssistantTab />}
        {tab === 'rules' && <RulesTab />}
        {tab === 'settings' && <SettingsTab />}
        </ErrorBoundary>
      </main>

      <NotesDrawer open={notesOpen} onToggle={() => setNotesOpen(!notesOpen)} />
      <Toast />
      <InfoBubble />
      <TransitionFx />
      <CombatFxFeed />
      <BattleFeed />
      <BattleSceneFx />
      <LevelUpFx />
      <ImageNotifier />
      <TurnBanner />
      <MiniLog />
      {!dmMode && <RecapNotifier />}
      {!dmMode && !needAccept && <RollPrompt />}
      {needAccept && view && (
        <div className="modal-backdrop invite-backdrop">
          <div className="modal invite-modal" role="dialog" aria-label={T('¡Comienza un encuentro!', 'An encounter begins!')}>
            <EncounterInvite view={view} onAccept={accepted} />
          </div>
        </div>
      )}
      {endReport && view && !dmMode && <CombatReportModal view={view} ended onClose={() => setEndReport(false)} />}
      <ConfirmHost />

      <nav className="bottomnav" style={{ ['--nav-cols' as string]: tabs.length }}>
        {tabs.map((t) => (
          <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
            <span className="nav-icon"><img src={`iconos/${t.icon}.png`} alt="" draggable={false} />{t.dot && <i className={`nav-dot ${t.dot}`} />}</span>
            <span className="nav-label">{t.short ? <><span className="nl-long">{t.label}</span><span className="nl-short">{t.short}</span></> : t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
