import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  ArrowRight, Check, Lock, Music2, Palette, Play, Shirt, ShoppingBag, Square, User, Volume2, Wrench,
} from 'lucide-react';
import type { CreatedPro, Loadout, Profile } from '../types';
import {
  COLOUR_SWATCHES, EQUIP_GROUPS, KITS, WALK_ON_THEMES,
  getEquipmentMods, getPart, getWalkOnTheme, isItemOwned, kitColours,
  type EquipPart, type EquipType,
} from '../data/equipment';
import {
  HAIR_COLOURS, SHIRT_COLOURS, SKIN_TONES, TRIM_COLOURS, buildCustomPlayer,
} from '../data/players';
import { levelInfo } from '../game/storage';
import { audio } from '../game/audio';
import { Avatar } from '../components/Avatar';
import { DartPreview, NationBadge } from '../components/Graphics';

type CSSVars = CSSProperties & Record<string, string | number>;
type CustomizeTab = 'darts' | 'kit' | 'entrance' | 'identity';
type EquipTypeKey = 'barrel' | 'shaft' | 'flight' | 'point';
type ColourKey = 'primary' | 'secondary' | 'shaft';

interface CustomizeScreenProps {
  profile: Profile;
  onChange: (loadout: Loadout) => void;
  onGoStore: () => void;
}

const TABS: Array<{ id: CustomizeTab; title: string; desc: string; icon: typeof Wrench }> = [
  { id: 'darts', title: 'Dart Lab', desc: 'Barrels · shafts · flights · points · colours', icon: Wrench },
  { id: 'kit', title: 'Player Apparel', desc: 'Shirts, trims and stage kits', icon: Shirt },
  { id: 'entrance', title: 'Walk-On & Entrance', desc: 'Music, mood and stage arrival', icon: Music2 },
  { id: 'identity', title: 'Player Identity', desc: 'Profile, records and career pro', icon: User },
];

const PART_LABELS: Record<EquipTypeKey, string> = {
  barrel: 'BARRELS', shaft: 'SHAFTS / STEMS', flight: 'FLIGHTS', point: 'POINTS',
};

const COLOUR_FIELDS: Record<ColourKey, { key: 'colPrimary' | 'colSecondary' | 'colShaft'; label: string }> = {
  primary: { key: 'colPrimary', label: 'PRIMARY' },
  secondary: { key: 'colSecondary', label: 'SECONDARY' },
  shaft: { key: 'colShaft', label: 'SHAFT' },
};

function partEffect(p: EquipPart): string {
  const bits: string[] = [];
  if (p.stability) bits.push(`Sway ${p.stability > 0 ? '−' : '+'}${Math.abs(Math.round(p.stability * 100))}%`);
  if (p.window) bits.push(`Window ${p.window > 0 ? '+' : ''}${p.window.toFixed(3)}`);
  if (p.tempo) bits.push(`Tempo ${p.tempo > 0 ? '+' : ''}${Math.round(p.tempo * 100)}%`);
  return bits.length ? bits.join(' · ') : 'Balanced';
}

function stabilityLabel(v: number): string {
  if (v > 0.001) return `−${Math.round(v * 100)}% sway`;
  if (v < -0.001) return `+${Math.round(-v * 100)}% sway`;
  return 'neutral sway';
}

function windowLabel(v: number): string {
  if (Math.abs(v) < 0.0005) return 'standard';
  return `${v > 0 ? '+' : ''}${v.toFixed(3)} window`;
}

function tempoLabel(v: number): string {
  if (Math.abs(v) < 0.0005) return 'standard speed';
  return `${v > 0 ? '+' : ''}${Math.round(v * 100)}% ring speed`;
}

export function CustomizeScreen({ profile, onChange, onGoStore }: CustomizeScreenProps) {
  const [tab, setTab] = useState<CustomizeTab>('darts');
  const [lockedNotice, setLockedNotice] = useState<{ name: string; price: number } | null>(null);
  const [previewTheme, setPreviewTheme] = useState<string | null>(null);
  const previewTimer = useRef(0);

  const loadout = profile.loadout;
  const eq = loadout.equipment;
  const mods = getEquipmentMods(eq);
  const barrel = getPart('barrel', eq.barrel);

  const stopPreview = () => {
    if (previewTimer.current) {
      window.clearTimeout(previewTimer.current);
      previewTimer.current = 0;
    }
    audio.stopWalkOn();
    setPreviewTheme(null);
  };

  useEffect(() => () => {
    if (previewTimer.current) window.clearTimeout(previewTimer.current);
    audio.stopWalkOn();
  }, []);

  const selectTab = (next: CustomizeTab) => {
    if (next === tab) return;
    stopPreview();
    setLockedNotice(null);
    setTab(next);
    audio.click();
  };

  const equipPart = (type: EquipTypeKey, id: string) => {
    const part = getPart(type, id);
    if (!isItemOwned(profile.owned, type, id)) {
      setLockedNotice({ name: part.name, price: part.price });
      return;
    }
    setLockedNotice(null);
    onChange({ ...loadout, equipment: { ...eq, [type]: id } });
    audio.click();
  };

  const equipColour = (field: ColourKey, colour: string) => {
    onChange({ ...loadout, equipment: { ...eq, [COLOUR_FIELDS[field].key]: colour } });
    audio.click();
  };

  const equipKit = (id: Loadout['kit'], name: string, price: number) => {
    if (!isItemOwned(profile.owned, 'kit', id)) {
      setLockedNotice({ name, price });
      return;
    }
    setLockedNotice(null);
    onChange({ ...loadout, kit: id });
    audio.click();
  };

  const equipTheme = (id: string, name: string, price: number) => {
    if (!isItemOwned(profile.owned, 'walkon', id)) {
      setLockedNotice({ name, price });
      return;
    }
    setLockedNotice(null);
    onChange({ ...loadout, walkOnTheme: id as Loadout['walkOnTheme'] });
    audio.click();
  };

  const playPreview = (mood: Parameters<typeof audio.startWalkOn>[0], id: string) => {
    if (previewTheme === id) {
      stopPreview();
      return;
    }
    if (previewTimer.current) window.clearTimeout(previewTimer.current);
    audio.init();
    audio.resume();
    audio.startWalkOn(mood);
    setPreviewTheme(id);
    previewTimer.current = window.setTimeout(() => {
      previewTimer.current = 0;
      audio.stopWalkOn();
      setPreviewTheme(null);
    }, 2800);
  };

  // ---------------- identity / apparel helpers ----------------
  const career = profile.career;
  const basePro: CreatedPro = career.pro ?? {
    name: profile.name === 'Rookie' ? 'Your Challenger' : profile.name,
    nickname: 'The Prospect',
    nation: 'ENG',
    archetype: 'sharpshooter',
    skin: SKIN_TONES[1],
    hair: HAIR_COLOURS[1],
    hairStyle: 'short',
    beard: 'stubble',
    shirt: SHIRT_COLOURS[0],
    shirtTrim: TRIM_COLOURS[0],
  };
  const myKitColours = kitColours(basePro, loadout.kit);
  const myPro = buildCustomPlayer(basePro, career.wins, myKitColours);
  const currentKit = KITS.find((k) => k.id === loadout.kit) ?? KITS[0];
  const currentTheme = getWalkOnTheme(loadout.walkOnTheme);

  // identity stats
  const lvl = levelInfo(profile.xp);
  const winPct = profile.stats.matches ? Math.round((profile.stats.wins / profile.stats.matches) * 100) : 0;
  const playerAvg = profile.stats.darts ? ((profile.stats.totalScored / profile.stats.darts) * 3).toFixed(2) : '—';

  return (
    <div className="customize-page" style={{ '--accent': myKitColours.trim } as CSSVars}>
      <div className="page-backdrop" style={{ backgroundImage: 'url(images/dart-lab.webp)' }} />
      <div className="page-backdrop-shade" />
      <div className="container page-inner">
        <header className="page-head">
          <div>
            <div className="eyebrow">CUSTOMIZE HUB <ArrowRight size={12} /> ACTIVE SETUP · {myKitColours.trim ? 'CUSTOM BUILD #1' : 'BUILD'}</div>
            <h1>YOUR GAME. <em>YOUR KIT.</em></h1>
            <p>Build a dart that suits your throw, pick your stage colours and choose the entrance that gets the Palace on its feet. Every change saves instantly.</p>
          </div>
          <div className="cz-loadout-chips">
            <span><Wrench size={13} /> {barrel.name}</span>
            <span><Shirt size={13} /> {currentKit.name}</span>
            <span><Music2 size={13} /> {currentTheme.name}</span>
          </div>
        </header>

        <div className="customize-layout">
          <nav className="customize-nav" aria-label="Customize sections">
            <div className="cz-nav-title">CUSTOMIZE HUB</div>
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button key={t.id} type="button" className={`cz-nav-item ${tab === t.id ? 'is-active' : ''}`} onClick={() => selectTab(t.id)}>
                  <div className="czn-icon"><Icon size={18} /></div>
                  <div>
                    <b>{t.title}</b>
                    <span>{t.desc}</span>
                  </div>
                  {tab === t.id && <i className="czn-dot" />}
                </button>
              );
            })}
            <div className="cz-nav-foot">
              <span>NEED MORE GEAR?</span>
              <button type="button" className="btn btn-dark btn-sm btn-block" onClick={() => { stopPreview(); onGoStore(); }}>
                <ShoppingBag size={14} /> VISIT THE STORE
              </button>
            </div>
          </nav>

          <section className="customize-content">
            {lockedNotice && (
              <div className="locked-notice">
                <Lock size={16} />
                <span><b>{lockedNotice.name}</b> is locked. Unlock it in the Store for {lockedNotice.price.toLocaleString()} coins.</span>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => { stopPreview(); setLockedNotice(null); onGoStore(); }}>GO TO STORE</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setLockedNotice(null)}>DISMISS</button>
              </div>
            )}

            {/* ---------------- DART LAB ---------------- */}
            {tab === 'darts' && (
              <div className="cz-tab-body">
                <div className="cz-tab-head">
                  <div className="eyebrow">CUSTOMIZE HUB · DARTS LAB</div>
                  <h2>BUILD YOUR <em>MATCH DART</em></h2>
                </div>
                <div className="dartlab-grid">
                  <div className="dartlab-preview">
                    <div className="dlp-stage">
                      <DartPreview equipment={eq} />
                      <div className="dlp-brand">AP27 · CUSTOM BUILD</div>
                    </div>
                    <div className="dlp-name">
                      <b>{barrel.name}</b>
                      <span>{barrel.tagline}</span>
                    </div>
                    <div className="dlp-specs">
                      <div><span>WEIGHT</span><b>{mods.weight} g</b></div>
                      <div><span>{barrel.statLabel}</span><b>{barrel.statValue}</b></div>
                      <div><span>SHAFT</span><b>{getPart('shaft', eq.shaft).statValue}</b></div>
                      <div><span>FLIGHT</span><b>{getPart('flight', eq.flight).statValue}</b></div>
                      <div><span>POINT</span><b>{getPart('point', eq.point).statValue}</b></div>
                    </div>
                    <div className="dlp-effects">
                      <div className="sc-title">SETUP EFFECTS <span>LIVE</span></div>
                      <div className="dlp-effect-row">
                        <span>RETICLE SWAY</span>
                        <b className={mods.stability > 0 ? 'is-good' : mods.stability < 0 ? 'is-bad' : ''}>{stabilityLabel(mods.stability)}</b>
                      </div>
                      <div className="dlp-effect-row">
                        <span>TIMING WINDOW</span>
                        <b className={mods.window > 0 ? 'is-good' : mods.window < 0 ? 'is-bad' : ''}>{windowLabel(mods.window)}</b>
                      </div>
                      <div className="dlp-effect-row">
                        <span>RING SPEED</span>
                        <b className={mods.tempo < 0 ? 'is-good' : mods.tempo > 0 ? 'is-bad' : ''}>{tempoLabel(mods.tempo)}</b>
                      </div>
                      <p className="dlp-note">More stability calms the reticle under pressure. A bigger window is more forgiving on release. A slower ring gives you longer to time the click — faster rings reward brave timing.</p>
                    </div>
                    <div className="dlp-colours">
                      <div className="sc-title">DART COLOURS</div>
                      {(['primary', 'secondary', 'shaft'] as ColourKey[]).map((field) => (
                        <div className="dlp-colour-row" key={field}>
                          <span>{COLOUR_FIELDS[field].label}</span>
                          <div className="swatch-row">
                            {COLOUR_SWATCHES[field].map((c) => (
                              <button key={c} type="button" className={`swatch ${eq[COLOUR_FIELDS[field].key] === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => equipColour(field, c)} aria-label={`${COLOUR_FIELDS[field].label} colour ${c}`} />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="dartlab-parts">
                    {(Object.keys(PART_LABELS) as EquipTypeKey[]).map((type) => (
                      <div className="part-group" key={type}>
                        <div className="sc-title">{PART_LABELS[type]} <span>{EQUIP_GROUPS[type as EquipType].length} OPTIONS</span></div>
                        <div className="part-options">
                          {EQUIP_GROUPS[type as EquipType].map((part) => {
                            const owned = isItemOwned(profile.owned, type, part.id);
                            const active = eq[type] === part.id;
                            return (
                              <button key={part.id} type="button" className={`part-card ${active ? 'is-active' : ''} ${!owned ? 'is-locked' : ''}`} onClick={() => equipPart(type, part.id)}>
                                <div className="part-top">
                                  <b>{part.name}</b>
                                  {active ? (
                                    <i className="part-eq"><Check size={11} strokeWidth={3} /> EQUIPPED</i>
                                  ) : owned ? (
                                    <i className="part-owned">OWNED</i>
                                  ) : (
                                    <i className="part-lock"><Lock size={11} /> {part.price.toLocaleString()}</i>
                                  )}
                                </div>
                                <span className="part-tag">{part.tagline}</span>
                                <div className="part-mods">{partEffect(part)}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                    <p className="cz-save-note"><Palette size={14} /> Kit, colours and equipment apply to every match instantly. Locked gear can be unlocked with coins in the Store.</p>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- PLAYER APPAREL ---------------- */}
            {tab === 'kit' && (
              <div className="cz-tab-body">
                <div className="cz-tab-head">
                  <div className="eyebrow">CUSTOMIZE HUB · PLAYER APPAREL</div>
                  <h2>DRESS FOR THE <em>BIG STAGE</em></h2>
                </div>
                <div className="kit-grid">
                  <div className="kit-preview" style={{ '--kit-trim': myKitColours.trim } as CSSVars}>
                    <div className="kp-art"><Avatar appearance={myPro.appearance} accent={myKitColours.trim} alt="Your pro in the selected kit" /></div>
                    <div className="kp-glow" />
                    <div className="kp-name">
                      <span>YOUR PRO · {currentKit.name.toUpperCase()}</span>
                      <b>{basePro.name}</b>
                      <small>“{basePro.nickname}”</small>
                      <div className="kp-tags">
                        <NationBadge nation={basePro.nation} />
                        <em>Kit colours preview</em>
                      </div>
                    </div>
                  </div>
                  <div className="kit-options">
                    <div className="sc-title">STAGE KITS <span>{KITS.length} OPTIONS</span></div>
                    {KITS.map((kit) => {
                      const owned = isItemOwned(profile.owned, 'kit', kit.id);
                      const active = loadout.kit === kit.id;
                      const swatches = kit.id === 'home' ? [basePro.shirt, basePro.shirtTrim] : kit.swatches;
                      return (
                        <button key={kit.id} type="button" className={`kit-card ${active ? 'is-active' : ''} ${!owned ? 'is-locked' : ''}`} onClick={() => equipKit(kit.id, kit.name, kit.price)}>
                          <div className="kit-swatch">
                            <i style={{ background: swatches[0] }} /><i style={{ background: swatches[1] }} />
                          </div>
                          <div className="kit-info">
                            <b>{kit.name}</b>
                            <span>{kit.desc}</span>
                          </div>
                          <div className="kit-state">
                            {active ? <i className="part-eq"><Check size={11} strokeWidth={3} /> EQUIPPED</i> : owned ? <i className="part-owned">OWNED</i> : <i className="part-lock"><Lock size={11} /> {kit.price.toLocaleString()}</i>}
                          </div>
                        </button>
                      );
                    })}
                    <div className="cz-info-card">
                      <Shirt size={18} />
                      <div>
                        <b>HOW KITS WORK</b>
                        <p>Your kit is used for your career pro, walk-on and player card. Exhibition matches use the real pros’ own colours. {career.pro ? 'Name, nation and look are set in Career → Create a Challenger.' : 'Create a challenger in Career to set your pro’s name, look and base colours.'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- WALK-ON ---------------- */}
            {tab === 'entrance' && (
              <div className="cz-tab-body">
                <div className="cz-tab-head">
                  <div className="eyebrow">CUSTOMIZE HUB · WALK-ON &amp; ENTRANCE</div>
                  <h2>OWN THE <em>WALK-ON</em></h2>
                </div>
                <div className="entrance-grid">
                  <div className="entrance-preview" style={{ '--theme-colour': currentTheme.color } as CSSVars}>
                    <div className="ep-bg" style={{ backgroundImage: 'url(images/match-crowd.webp)' }} />
                    <div className="ep-shade" />
                    <div className="ep-content">
                      <div className="ep-icon">{currentTheme.icon}</div>
                      <div className="ep-kicker">ACTIVE WALK-ON · ORIGINAL SYNTH MIX</div>
                      <h3>{currentTheme.name}</h3>
                      <p>{currentTheme.desc}</p>
                      <div className="ep-meta">
                        <span>{currentTheme.bpm} BPM</span>
                        <span>{currentTheme.mood.toUpperCase()}</span>
                        <span>{(profile.settings.walkOns ?? true) ? 'WALK-ONS ON' : 'WALK-ONS SKIPPED'}</span>
                      </div>
                      <button type="button" className="btn btn-primary btn-lg" onClick={() => playPreview(currentTheme.mood, currentTheme.id)}>
                        {previewTheme === currentTheme.id ? <><Square size={15} fill="currentColor" /> STOP PREVIEW</> : <><Play size={16} fill="currentColor" /> PREVIEW ENTRANCE</>}
                      </button>
                      <small className="ep-note"><Volume2 size={13} /> Three-second synth preview. Original music only — no real walk-on tracks.</small>
                    </div>
                  </div>
                  <div className="entrance-options">
                    <div className="sc-title">WALK-ON THEMES <span>{WALK_ON_THEMES.length} OPTIONS</span></div>
                    {WALK_ON_THEMES.map((theme) => {
                      const owned = isItemOwned(profile.owned, 'walkon', theme.id);
                      const active = loadout.walkOnTheme === theme.id;
                      return (
                        <div key={theme.id} className={`theme-card ${active ? 'is-active' : ''} ${!owned ? 'is-locked' : ''}`} style={{ '--theme-colour': theme.color } as CSSVars}>
                          <button type="button" className="theme-main" onClick={() => equipTheme(theme.id, theme.name, theme.price)}>
                            <span className="theme-emoji">{theme.icon}</span>
                            <div className="theme-info">
                              <b>{theme.name} <small>{theme.bpm} BPM</small></b>
                              <span>{theme.desc}</span>
                            </div>
                            <div className="theme-state">
                              {active ? <i className="part-eq"><Check size={11} strokeWidth={3} /> EQUIPPED</i> : owned ? <i className="part-owned">OWNED</i> : <i className="part-lock"><Lock size={11} /> {theme.price.toLocaleString()}</i>}
                            </div>
                          </button>
                          <button type="button" className="theme-play" onClick={() => playPreview(theme.mood, theme.id)} aria-label={`Preview ${theme.name}`}>
                            {previewTheme === theme.id ? <Square size={13} fill="currentColor" /> : <Play size={14} fill="currentColor" />}
                          </button>
                        </div>
                      );
                    })}
                    <p className="cz-save-note"><Music2 size={14} /> Your walk-on theme plays before every career and exhibition match. Real pros keep their own signature walk-on songs.</p>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- PLAYER IDENTITY ---------------- */}
            {tab === 'identity' && (
              <div className="cz-tab-body">
                <div className="cz-tab-head">
                  <div className="eyebrow">CUSTOMIZE HUB · PLAYER IDENTITY</div>
                  <h2>WHO YOU <em>ARE</em></h2>
                </div>
                <div className="identity-grid">
                  <div className="identity-card" style={{ '--kit-trim': myKitColours.trim } as CSSVars}>
                    <div className="ic-art"><Avatar appearance={myPro.appearance} accent={myKitColours.trim} alt="Your player card" /></div>
                    <div className="ic-glow" />
                    <div className="ic-body">
                      <div className="pd-kicker"><NationBadge nation={basePro.nation} /><span>{career.pro ? `CAREER PRO · ${career.pro.archetype.toUpperCase()}` : 'NO CAREER PRO YET'}</span></div>
                      <h3>{basePro.name}</h3>
                      <div className="pd-nick">“{basePro.nickname}”</div>
                      <div className="ic-ovr"><b>{myPro.overall}</b><span>OVR · GAME RATING</span></div>
                      <div className="pd-stats">
                        <div><b>{myPro.avg.toFixed(2)}</b><span>AVG</span></div>
                        <div><b>{myPro.checkout.toFixed(1)}%</b><span>CHECKOUT</span></div>
                        <div><b>{myPro.t20.toFixed(1)}%</b><span>T20 RATE</span></div>
                      </div>
                      <p className="ic-note">
                        {career.pro
                          ? `Career record: ${career.wins} win${career.wins === 1 ? '' : 's'} · £${career.prize.toLocaleString()} prize money. Name, look and base colours are set when you create a challenger.`
                          : 'Create a challenger in Career → Road to Ally Pally to set your pro’s name, nickname, nation, look and base colours.'}
                      </p>
                    </div>
                  </div>
                  <div className="identity-stats">
                    <div className="sc-title">PLAYER CARD <span>SAVED ON THIS DEVICE</span></div>
                    <div className="identity-rows">
                      <div><span>PROFILE</span><b>{profile.name}</b></div>
                      <div><span>LEVEL</span><b>{lvl.level} · {lvl.into} / {lvl.need} XP</b></div>
                      <div><span>COINS</span><b>{profile.coins.toLocaleString()}</b></div>
                      <div><span>MATCHES PLAYED</span><b>{profile.stats.matches}</b></div>
                      <div><span>MATCHES WON</span><b>{profile.stats.wins} ({winPct}%)</b></div>
                      <div><span>3-DART AVERAGE</span><b>{playerAvg}</b></div>
                      <div><span>180s HIT</span><b>{profile.stats.count180}</b></div>
                      <div><span>BEST CHECKOUT</span><b>{profile.stats.bestCheckout || '—'}</b></div>
                      <div><span>NINE-DARTERS</span><b>{profile.stats.nineDarters}</b></div>
                      <div><span>BEST MATCH AVG</span><b>{profile.stats.bestAverage ? profile.stats.bestAverage.toFixed(2) : '—'}</b></div>
                    </div>
                    <div className="cz-info-card">
                      <User size={18} />
                      <div>
                        <b>ABOUT YOUR IDENTITY</b>
                        <p>Your profile, level, records and created pro are stored locally in this browser. Clearing site data resets everything — no account is needed.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
