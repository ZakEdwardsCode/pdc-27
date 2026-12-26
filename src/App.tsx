import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Coins, Gamepad2, Menu, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import type {
  Appearance, CreatedPro, Equipment, Loadout, MatchConfig, MatchOutcome, Profile,
} from './types';
import { CAREER_ROUNDS, DATA_SNAPSHOT, buildCareerConfig } from './data/players';
import { isItemOwned, kitColours, type StoreItem } from './data/equipment';
import type { PartyGameId } from './data/party';
import { levelInfo, loadProfile, saveProfile } from './game/storage';
import { resolveMatchPlayers } from './game/setup';
import { audio } from './game/audio';
import { resetXboxFocus, toggleXboxMode, useXbox } from './game/xbox';
import { ControllerBar } from './components/ControllerBar';
import { Avatar } from './components/Avatar';
import { BrandMark } from './components/Graphics';
import { HomeScreen } from './screens/HomeScreen';
import { ExhibitionScreen } from './screens/ExhibitionScreen';
import { WalkOnScreen } from './screens/WalkOnScreen';
import { MatchScreen } from './screens/MatchScreen';
import { CareerScreen } from './screens/CareerScreen';
import { PartyScreen } from './screens/PartyScreen';
import { PartyGameScreen } from './screens/PartyGameScreen';
import { PracticeScreen } from './screens/PracticeScreen';
import { CustomizeScreen } from './screens/CustomizeScreen';
import { StoreScreen } from './screens/StoreScreen';

type Screen =
  | 'home' | 'exhibition' | 'career' | 'party' | 'practice' | 'customize' | 'store'
  | 'party-game' | 'walkon' | 'match';

interface Toast {
  id: number;
  text: string;
  kind: 'info' | 'win' | 'gold';
}

const NAV: Array<{ label: string; screen: Screen }> = [
  { label: 'HOME', screen: 'home' },
  { label: 'PLAY', screen: 'exhibition' },
  { label: 'CAREER', screen: 'career' },
  { label: 'PARTY', screen: 'party' },
  { label: 'PRACTICE', screen: 'practice' },
  { label: 'CUSTOMIZE', screen: 'customize' },
  { label: 'STORE', screen: 'store' },
];

const DEFAULT_APPEARANCE: Appearance = {
  skin: '#e5ae88', hair: '#3a2618', hairStyle: 'short', beard: 'stubble',
  shirt: '#0c1b48', shirtTrim: '#d6ff3f',
};

function equipInLoadout(loadout: Loadout, item: StoreItem): Loadout {
  if (item.type === 'kit') return { ...loadout, kit: item.id as Loadout['kit'] };
  if (item.type === 'walkon') return { ...loadout, walkOnTheme: item.id as Loadout['walkOnTheme'] };
  return {
    ...loadout,
    equipment: { ...loadout.equipment, [item.type]: item.id } as Equipment,
  };
}

interface MatchUpdate {
  next: Profile;
  toast: string;
  gold?: string;
}

/** Pure profile update for a finished match: stats, rewards, form and career progression. */
function applyMatchToProfile(prev: Profile, outcome: MatchOutcome): MatchUpdate {
  const { config, won, p1, p1Sets, p2Sets } = outcome;
  const nine = outcome.nineDarterByP1 ? 1 : 0;

  let coins = won ? 160 : 40;
  coins += p1.count180 * 25;
  if (nine) coins += 500;

  let xp = won ? 70 : 25;
  xp += p1.count180 * 8;
  if (nine) xp += 40;

  const stats = {
    ...prev.stats,
    matches: prev.stats.matches + 1,
    wins: prev.stats.wins + (won ? 1 : 0),
    darts: prev.stats.darts + p1.dartsThrown,
    totalScored: prev.stats.totalScored + p1.totalScored,
    count180: prev.stats.count180 + p1.count180,
    bestAverage: Math.max(prev.stats.bestAverage, p1.avg),
    bestCheckout: Math.max(prev.stats.bestCheckout, p1.highestCheckout),
    nineDarters: prev.stats.nineDarters + nine,
  };

  let career = prev.career;
  let toast = `${won ? 'Win' : 'Defeat'} recorded · +${coins} coins · +${xp} XP`;

  if (config.mode === 'career' && career.active && career.pro) {
    const idx = Math.min(career.roundIndex, CAREER_ROUNDS.length - 1);
    const round = CAREER_ROUNDS[idx];
    const historyEntry = {
      round: config.roundName,
      opponentId: config.p2Id,
      opponentName: outcome.p2Name,
      won,
      score: `${p1Sets}-${p2Sets}`,
      avg: p1.avg,
    };
    const history = [...career.history, historyEntry];
    if (won) {
      const isFinal = idx >= CAREER_ROUNDS.length - 1;
      const prize = config.prize ?? round.prize;
      const bonus = 120 + 80 * (idx + 1);
      coins += bonus;
      xp += 50 + idx * 20;
      career = {
        ...career,
        active: !isFinal,
        completed: isFinal,
        eliminated: false,
        roundIndex: isFinal ? idx : idx + 1,
        wins: career.wins + 1,
        prize: career.prize + prize,
        history,
      };
      toast = isFinal
        ? `WORLD CHAMPION! Five wins at the Palace · +${coins} coins`
        : `Through to the ${CAREER_ROUNDS[idx + 1]?.name ?? 'next round'} · +${coins} coins`;
    } else {
      career = { ...career, active: false, completed: false, eliminated: true, history };
      toast = `Knocked out at the ${config.roundName} · +${coins} coins`;
    }
  }

  return {
    next: { ...prev, coins: prev.coins + coins, xp: prev.xp + xp, stats, career },
    toast,
    gold: nine
      ? 'NINE-DARTER · +500 coin bonus'
      : p1.count180 >= 2
        ? `${p1.count180} × 180 · +${p1.count180 * 25} coins`
        : undefined,
  };
}

export default function App() {
  const [profile, setProfileState] = useState<Profile>(() => loadProfile());
  const xbox = useXbox();
  const profileRef = useRef(profile);
  const updateProfile = (next: Profile) => {
    profileRef.current = next;
    setProfileState(next);
  };
  const [screen, setScreen] = useState<Screen>('home');
  const [menuOpen, setMenuOpen] = useState(false);
  const [matchConfig, setMatchConfig] = useState<MatchConfig | null>(null);
  const [matchSeq, setMatchSeq] = useState(0);
  const [partyGame, setPartyGame] = useState<PartyGameId>('clock');
  const [exhibitionP1, setExhibitionP1] = useState<string | undefined>(undefined);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastSeq = useRef(0);

  const pushToast = (text: string, kind: Toast['kind'] = 'info') => {
    toastSeq.current += 1;
    const id = toastSeq.current;
    setToasts((prev) => [...prev, { id, text, kind }].slice(-4));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4400);
  };

  // Persist on every change.
  useEffect(() => {
    saveProfile(profile);
  }, [profile]);

  // Audio: respect the saved sound setting.
  useEffect(() => {
    audio.setEnabled(profile.settings.sound);
  }, [profile.settings.sound]);

  // Audio can only start after a user gesture on most browsers.
  useEffect(() => {
    const wake = () => {
      audio.init();
      audio.resume();
    };
    window.addEventListener('pointerdown', wake, { once: true });
    window.addEventListener('keydown', wake, { once: true });
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
    };
  }, []);

  // Background crowd ambience per screen.
  useEffect(() => {
    if (screen === 'match' || screen === 'walkon') {
      audio.setCrowd(0.04, matchConfig?.venueId === 'crown' ? 'pub' : 'arena');
    } else if (screen === 'party-game' || screen === 'party') {
      audio.setCrowd(0.032, 'pub');
    } else if (screen === 'home' || screen === 'exhibition' || screen === 'career' || screen === 'practice') {
      audio.setCrowd(0.018, 'arena');
    } else {
      audio.setCrowd(0, 'none');
    }
  }, [screen, matchConfig]);

  const go = (next: Screen) => {
    setMenuOpen(false);
    setScreen(next);
    window.scrollTo(0, 0);
    audio.click();
  };

  const handleNav = (next: Screen) => {
    if (next === 'exhibition') setExhibitionP1(undefined);
    go(next);
  };

  // Xbox / TV mode: highlight the best control on each screen, and let B go back.
  useEffect(() => {
    if (xbox.mode) resetXboxFocus();
  }, [screen, xbox.mode]);

  useEffect(() => {
    const onBack = () => {
      const immersiveNow = Boolean(matchConfig && (screen === 'walkon' || screen === 'match')) || screen === 'party-game';
      if (immersiveNow) return;
      if (menuOpen) {
        setMenuOpen(false);
        return;
      }
      if (screen !== 'home') {
        setExhibitionP1(undefined);
        go('home');
      }
    };
    window.addEventListener('xbox-back', onBack);
    return () => window.removeEventListener('xbox-back', onBack);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, menuOpen, matchConfig]);

  const handleXboxToggle = () => {
    const on = toggleXboxMode();
    audio.init();
    audio.resume();
    pushToast(
      on
        ? 'Xbox mode on: stick or D-pad moves, A selects, B goes back.'
        : 'Xbox mode off: phone and mouse layout restored.',
      'info',
    );
  };

  const startMatch = (config: MatchConfig) => {
    setMenuOpen(false);
    setExhibitionP1(undefined);
    setMatchConfig(config);
    setMatchSeq((n) => n + 1);
    setScreen(profileRef.current.settings.walkOns ? 'walkon' : 'match');
    window.scrollTo(0, 0);
  };

  const quickMatch = () => {
    startMatch({
      mode: 'exhibition',
      p1Id: 'littler',
      p2Id: 'van-veen',
      setsToWin: 2,
      legsToWin: 3,
      startScore: 501,
      venueId: 'ally-pally',
      eventName: 'World Darts Championship',
      roundName: '2026 Final Rematch',
      difficulty: profileRef.current.settings.difficulty,
      prize: 0,
    });
  };

  const handlePlayCareer = () => {
    const cur = profileRef.current;
    if (cur.career.active && cur.career.pro) {
      const cfg = buildCareerConfig(cur);
      if (cfg) {
        startMatch(cfg);
        return;
      }
    }
    go('career');
  };

  const handleFeaturePlayer = (id: string) => {
    setExhibitionP1(id);
    go('exhibition');
  };

  // ---------------- career ----------------
  const handleCareerCreate = (pro: CreatedPro) => {
    const cur = profileRef.current;
    updateProfile({
      ...cur,
      career: {
        active: true, completed: false, eliminated: false,
        roundIndex: 0, wins: 0, prize: 0, pro, history: [],
      },
    });
    pushToast('Road to Ally Pally started — five wins to the trophy.', 'win');
    audio.cheer(0.9);
  };

  const handleCareerPlay = () => {
    const cfg = buildCareerConfig(profileRef.current);
    if (cfg) startMatch(cfg);
    else pushToast('Create your challenger before you walk to the oche.', 'info');
  };

  const resetCareer = () => {
    const cur = profileRef.current;
    updateProfile({
      ...cur,
      career: {
        active: false, completed: false, eliminated: false,
        roundIndex: 0, wins: 0, prize: 0, pro: null, history: [],
      },
    });
  };

  const handleCareerRetire = () => {
    resetCareer();
    pushToast('Career retired. You can build a new challenger from scratch.', 'info');
  };

  const handleCareerNew = () => {
    resetCareer();
    pushToast('Back to Q-School — build your next challenger.', 'info');
  };

  // ---------------- match result ----------------
  const recordMatch = (outcome: MatchOutcome) => {
    const update = applyMatchToProfile(profileRef.current, outcome);
    updateProfile(update.next);
    pushToast(update.toast, outcome.won ? 'win' : 'info');
    if (update.gold) pushToast(update.gold, 'gold');
  };

  const handleMatchExit = (to: 'home' | 'exhibition' | 'career') => {
    setMatchConfig(null);
    go(to);
  };

  // ---------------- party / practice ----------------
  const handlePartyRecord = (game: PartyGameId, score: number) => {
    const cur = profileRef.current;
    const best = { ...cur.best };
    let changed = false;
    if (game === 'clock') {
      if (best.clock === null || score < best.clock) { best.clock = score; changed = true; }
    } else if (game === 'bobs27') {
      if (score > best.bobs27) { best.bobs27 = score; changed = true; }
    } else if (score > best.hunt) {
      best.hunt = score; changed = true;
    }
    if (changed) updateProfile({ ...cur, best });
  };

  const handlePracticeRecord = (key: 'labAvg' | 'checkoutDrill', value: number) => {
    const cur = profileRef.current;
    const best = { ...cur.best };
    if (key === 'labAvg') {
      if (value > best.labAvg) { best.labAvg = value; updateProfile({ ...cur, best }); }
    } else if (value > best.checkoutDrill) {
      best.checkoutDrill = value;
      updateProfile({ ...cur, best });
    }
  };

  // ---------------- customize / store ----------------
  const handleLoadoutChange = (loadout: Loadout) => {
    updateProfile({ ...profileRef.current, loadout });
  };

  const equipStoreItem = (item: StoreItem) => {
    const cur = profileRef.current;
    if (!isItemOwned(cur.owned, item.type, item.id)) {
      pushToast(`${item.name} is still locked — buy it first.`, 'info');
      return;
    }
    updateProfile({ ...cur, loadout: equipInLoadout(cur.loadout, item) });
    pushToast(`Equipped: ${item.name}`, 'info');
    audio.click();
  };

  const buyStoreItem = (item: StoreItem) => {
    const cur = profileRef.current;
    if (isItemOwned(cur.owned, item.type, item.id)) {
      equipStoreItem(item);
      return;
    }
    if (cur.coins < item.price) {
      pushToast(`Not enough coins — you need ${(item.price - cur.coins).toLocaleString()} more.`, 'info');
      audio.bust();
      return;
    }
    updateProfile({
      ...cur,
      coins: cur.coins - item.price,
      owned: [...cur.owned, item.key],
      loadout: equipInLoadout(cur.loadout, item),
    });
    pushToast(`Unlocked and equipped: ${item.name} · −${item.price.toLocaleString()} coins`, 'gold');
    audio.cheer(0.85);
  };

  const toggleSound = () => {
    const cur = profileRef.current;
    const sound = !cur.settings.sound;
    updateProfile({ ...cur, settings: { ...cur.settings, sound } });
    audio.init();
    audio.setEnabled(sound);
    if (sound) {
      audio.resume();
      audio.click();
      pushToast('Sound on', 'info');
    } else {
      pushToast('Sound off', 'info');
    }
  };

  // ---------------- immersive screens ----------------
  let immersive: ReactNode = null;
  if (matchConfig && (screen === 'walkon' || screen === 'match')) {
    if (screen === 'walkon') {
      const { p1, p2 } = resolveMatchPlayers(matchConfig, profile);
      immersive = (
        <WalkOnScreen
          key={`walkon-${matchSeq}`}
          config={matchConfig}
          p1={p1}
          p2={p2}
          profile={profile}
          onEnter={() => setScreen('match')}
        />
      );
    } else {
      immersive = (
        <MatchScreen
          key={`match-${matchSeq}`}
          config={matchConfig}
          profile={profile}
          onRecord={recordMatch}
          onExit={handleMatchExit}
        />
      );
    }
  } else if (screen === 'party-game') {
    immersive = (
      <PartyGameScreen
        key={`party-${partyGame}`}
        game={partyGame}
        profile={profile}
        onRecord={handlePartyRecord}
        onExit={() => go('party')}
      />
    );
  }

  const toastStack = (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.kind}`}>
          {t.kind === 'gold' ? <Sparkles size={15} /> : <Coins size={15} />}
          <span>{t.text}</span>
        </div>
      ))}
    </div>
  );

  if (immersive) {
    return (
      <>
        {immersive}
        {toastStack}
        <ControllerBar />
      </>
    );
  }

  // ---------------- normal shell ----------------
  const lvl = levelInfo(profile.xp);
  const careerPro = profile.career.pro;
  const topKit = careerPro ? kitColours(careerPro, profile.loadout.kit) : null;
  const topAppearance: Appearance = careerPro && topKit ? {
    skin: careerPro.skin, hair: careerPro.hair, hairStyle: careerPro.hairStyle,
    beard: careerPro.beard, shirt: topKit.shirt, shirtTrim: topKit.trim,
  } : DEFAULT_APPEARANCE;
  const topAccent = topKit?.trim ?? '#d6ff3f';

  let content: ReactNode;
  switch (screen) {
    case 'exhibition':
      content = (
        <ExhibitionScreen
          profile={profile}
          initialP1Id={exhibitionP1}
          onStart={startMatch}
          onBackToHome={() => go('home')}
          onGoCustomize={() => go('customize')}
        />
      );
      break;
    case 'career':
      content = (
        <CareerScreen
          profile={profile}
          onCreate={handleCareerCreate}
          onPlay={handleCareerPlay}
          onRetire={handleCareerRetire}
          onNewCareer={handleCareerNew}
        />
      );
      break;
    case 'party':
      content = (
        <PartyScreen
          profile={profile}
          onPlay={(game) => { setPartyGame(game); go('party-game'); }}
        />
      );
      break;
    case 'practice':
      content = <PracticeScreen profile={profile} onRecord={handlePracticeRecord} />;
      break;
    case 'customize':
      content = (
        <CustomizeScreen
          profile={profile}
          onChange={handleLoadoutChange}
          onGoStore={() => go('store')}
        />
      );
      break;
    case 'store':
      content = <StoreScreen profile={profile} onBuy={buyStoreItem} onEquip={equipStoreItem} />;
      break;
    case 'home':
    default:
      content = (
        <HomeScreen
          profile={profile}
          onQuickMatch={quickMatch}
          onPlayCareer={handlePlayCareer}
          onOpenExhibition={() => { setExhibitionP1(undefined); go('exhibition'); }}
          onNavigate={(s) => { if (s === 'exhibition') setExhibitionP1(undefined); go(s); }}
          onFeaturePlayer={handleFeaturePlayer}
        />
      );
      break;
  }

  return (
    <div className="app-root">
      <header className="topbar">
        <div className="container topbar-inner">
          <button type="button" className="brand" onClick={() => go('home')} aria-label="Alley Pally 27 home">
            <BrandMark />
            <span className="brand-text">
              <b>ALLEY PALLY <em>27</em></b>
              <small>UNOFFICIAL DARTS GAME</small>
            </span>
          </button>

          <nav className={`main-nav ${menuOpen ? 'is-open' : ''}`} aria-label="Main navigation">
            {NAV.map((n) => (
              <button
                key={n.screen}
                type="button"
                className={`nav-link ${screen === n.screen ? 'is-active' : ''}`}
                onClick={() => handleNav(n.screen)}
              >
                {n.label}
              </button>
            ))}
          </nav>

          <div className="topbar-right">
            <button type="button" className="tb-user" onClick={() => go('career')} title="Your player card">
              <span className="tb-avatar"><Avatar appearance={topAppearance} accent={topAccent} alt="" /></span>
              <span className="tb-user-info">
                <span>LVL {lvl.level} · {profile.name}</span>
                <span className="tb-xp"><i style={{ width: `${lvl.pct}%` }} /></span>
                <small>{lvl.into}/{lvl.need} XP</small>
              </span>
            </button>
            <div className="tb-coins" title="Coins earned from matches, 180s and nine-darters">
              <Coins size={15} /> <b>{profile.coins.toLocaleString()}</b>
            </div>
            <button
              type="button"
              className={`tb-icon tb-xbox-toggle ${xbox.mode ? 'is-on' : ''}`}
              onClick={handleXboxToggle}
              aria-label={xbox.mode ? 'Turn Xbox mode off' : 'Turn Xbox mode on'}
              aria-pressed={xbox.mode}
              title={xbox.mode ? 'Xbox mode on' : 'Xbox / TV mode'}
            >
              <Gamepad2 size={18} />
            </button>
            <button
              type="button"
              className={`tb-icon ${profile.settings.sound ? 'is-on' : ''}`}
              onClick={toggleSound}
              aria-label={profile.settings.sound ? 'Mute sound' : 'Turn sound on'}
              title={profile.settings.sound ? 'Sound on' : 'Sound off'}
            >
              {profile.settings.sound ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </button>
            <button
              type="button"
              className="tb-burger"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main className="app-main">{content}</main>

      {screen !== 'home' && (
        <footer className="site-footer">
          <div className="container site-footer-inner">
            <BrandMark />
            <p>
              <b>ALLEY PALLY 27</b> is an unofficial fan-made darts game. Not affiliated with, endorsed by or connected to the
              PDC, the World Darts Championship, EA Sports, any broadcaster, manufacturer or player. Player names and
              statistics are used for identification and commentary. Data snapshot: {DATA_SNAPSHOT} (LiveDarts, OcheData, PDC).
              All illustrations, avatars, walk-on themes and synth audio are original. Saves live in this browser.
            </p>
            <a
              className="footer-download"
              href="download/Alley-Pally-27-Offline.html"
              download="Alley-Pally-27-Offline.html"
            >
              DOWNLOAD THE GAME · 1 FILE
            </a>
          </div>
        </footer>
      )}

      {toastStack}
      <ControllerBar />
    </div>
  );
}
