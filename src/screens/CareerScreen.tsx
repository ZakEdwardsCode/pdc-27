import type { CSSProperties } from 'react';
import { useState } from 'react';
import {
  ArrowRight, Award, Check, Lock, RotateCcw, Shield, Sparkles, Trophy, Zap,
} from 'lucide-react';
import type { Archetype, BeardStyle, CreatedPro, HairStyle, NationCode, Profile } from '../types';
import {
  ARCHETYPES, CAREER_FIELD_NOTE, CAREER_ROUNDS, HAIR_COLOURS, NATION_NAMES, SHIRT_COLOURS,
  SKIN_TONES, TRIM_COLOURS, buildCustomPlayer, getCareerOpponent,
} from '../data/players';
import { Avatar } from '../components/Avatar';
import { Confetti, NationBadge, TrophyGraphic } from '../components/Graphics';
import { RatingBar } from '../components/PlayerCard';

type CSSVars = CSSProperties & Record<string, string | number>;

interface CareerScreenProps {
  profile: Profile;
  onCreate: (pro: CreatedPro) => void;
  onPlay: () => void;
  onRetire: () => void;
  onNewCareer: () => void;
}

const NATIONS: NationCode[] = ['ENG', 'NED', 'WAL', 'SCO', 'NIR', 'GER'];
const HAIR_STYLES: Array<[HairStyle, string]> = [['quiff', 'Quiff'], ['short', 'Short'], ['buzz', 'Buzz'], ['curly', 'Curly'], ['long', 'Long'], ['bald', 'Bald']];
const BEARDS: Array<[BeardStyle, string]> = [['none', 'Clean'], ['stubble', 'Stubble'], ['full', 'Full'], ['goatee', 'Goatee']];
const ARCH_ICONS: Record<Archetype, typeof Zap> = { sharpshooter: Zap, finisher: Award, iceman: Shield };

export function CareerScreen({ profile, onCreate, onPlay, onRetire, onNewCareer }: CareerScreenProps) {
  const existing = profile.career.pro;
  const [name, setName] = useState(existing?.name ?? 'Zak Edwards');
  const [nickname, setNickname] = useState(existing?.nickname ?? 'The Prospect');
  const [nation, setNation] = useState<NationCode>(existing?.nation ?? 'ENG');
  const [archetype, setArchetype] = useState<Archetype>(existing?.archetype ?? 'sharpshooter');
  const [skin, setSkin] = useState(existing?.skin ?? SKIN_TONES[1]);
  const [hair, setHair] = useState(existing?.hair ?? HAIR_COLOURS[1]);
  const [hairStyle, setHairStyle] = useState<HairStyle>(existing?.hairStyle ?? 'short');
  const [beard, setBeard] = useState<BeardStyle>(existing?.beard ?? 'stubble');
  const [shirt, setShirt] = useState(existing?.shirt ?? SHIRT_COLOURS[0]);
  const [shirtTrim, setShirtTrim] = useState(existing?.shirtTrim ?? TRIM_COLOURS[0]);
  const [error, setError] = useState('');
  const [confirmRetire, setConfirmRetire] = useState(false);

  const career = profile.career;
  const round = CAREER_ROUNDS[Math.min(career.roundIndex, CAREER_ROUNDS.length - 1)];
  const nextOpponent = getCareerOpponent(Math.min(career.roundIndex, CAREER_ROUNDS.length - 1));
  const previewPro: CreatedPro = {
    name: name.trim() || 'Your Pro',
    nickname: nickname.trim() || 'The Prospect',
    nation, archetype, skin, hair, hairStyle, beard, shirt, shirtTrim,
  };
  const preview = buildCustomPlayer(previewPro, career.active ? career.wins : 0);
  const arch = ARCHETYPES[archetype];

  const submit = () => {
    if (name.trim().length < 2) { setError('Give your pro a name (at least 2 characters).'); return; }
    if (nickname.trim().length < 2) { setError('Give your pro a nickname (at least 2 characters).'); return; }
    setError('');
    onCreate(previewPro);
  };

  // ---------------- END STATES: CHAMPION / KNOCKED OUT ----------------
  if (!career.active && (career.completed || career.eliminated) && career.pro) {
    const pro = previewPro;
    const endedPlayer = buildCustomPlayer(career.pro, career.wins);
    return (
      <div className={`career-page career-ending ${career.completed ? 'is-champion' : 'is-out'}`}>
        <div className="page-backdrop" style={{ backgroundImage: 'url(images/match-crowd.webp)' }} />
        <div className="page-backdrop-shade" />
        {career.completed && <Confetti count={70} />}
        <div className="container page-inner">
          <div className="ending-card">
            <div className="ending-art">
              {career.completed ? <TrophyGraphic /> : <div className="ending-avatar"><Avatar appearance={endedPlayer.appearance} accent={career.pro.shirtTrim} alt="" /></div>}
            </div>
            <div className="eyebrow">ROAD TO ALLY PALLY · 2026/27</div>
            <h1>{career.completed ? <>WORLD <em>CHAMPION</em></> : <>KNOCKED <em>OUT</em></>}</h1>
            <p className="ending-lead">
              {career.completed
                ? `${career.pro.name} conquered Alexandra Palace. Five matches, five wins, one trophy and £${career.prize.toLocaleString()} in prize money.`
                : `${career.pro.name}’s run ended at the ${round.name} against ${nextOpponent.name}. The Palace is brutal — go again.`}
            </p>
            <div className="ending-stats">
              <div><b>{career.wins}</b><span>WINS</span></div>
              <div><b>{career.completed ? '5 / 5' : `${career.wins} / 5`}</b><span>ROUNDS CLEARED</span></div>
              <div><b>£{career.prize.toLocaleString()}</b><span>PRIZE MONEY</span></div>
              <div><b>{endedPlayer.overall}</b><span>FINAL OVR</span></div>
            </div>
            {career.history.length > 0 && (
              <div className="ending-history">
                {career.history.map((h, i) => (
                  <div className="eh-row" key={`${h.round}-${i}`}>
                    <span className="eh-round">{h.round}</span>
                    <span className="eh-opp">vs {h.opponentName}</span>
                    <b>{h.score}</b>
                    <span className={`eh-result ${h.won ? 'is-win' : 'is-loss'}`}>{h.won ? 'WON' : 'LOST'}</span>
                  </div>
                ))}
              </div>
            )}
            <button type="button" className="btn btn-primary btn-xl" onClick={onNewCareer}>
              <RotateCcw size={17} /> {career.completed ? 'START A NEW ROAD' : 'RETURN TO Q-SCHOOL'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- ACTIVE CAREER LADDER ----------------
  if (career.active && career.pro) {
    const me = buildCustomPlayer(career.pro, career.wins);
    return (
      <div className="career-page career-active">
        <div className="page-backdrop" style={{ backgroundImage: 'url(images/match-crowd.webp)' }} />
        <div className="page-backdrop-shade" />
        <div className="container page-inner">
          <header className="page-head">
            <div>
              <div className="eyebrow">CAREER MODE <ArrowRight size={12} /> ROAD TO ALLY PALLY</div>
              <h1>THE ROAD TO <em>THE PALACE</em></h1>
              <p>{CAREER_FIELD_NOTE}</p>
            </div>
            <div className="career-head-chips">
              <div><span>WINS</span><b>{career.wins} / 5</b></div>
              <div><span>PRIZE MONEY</span><b>£{career.prize.toLocaleString()}</b></div>
            </div>
          </header>

          <div className="career-dash">
            <aside className="career-pro-card" style={{ '--accent': career.pro.shirtTrim } as CSSVars}>
              <div className="cpc-art">
                <Avatar appearance={me.appearance} accent={career.pro.shirtTrim} alt="" />
                <div className="cpc-fade" />
                <div className="cpc-ovr"><b>{me.overall}</b><span>OVR</span></div>
              </div>
              <div className="cpc-body">
                <div className="pd-kicker"><NationBadge nation={career.pro.nation} /><span>{ARCHETYPES[career.pro.archetype].name.toUpperCase()}</span></div>
                <h2>{me.name}</h2>
                <div className="pd-nick">“{me.nickname}”</div>
                <div className="cpc-stats">
                  <div><b>{me.avg.toFixed(2)}</b><span>AVG</span></div>
                  <div><b>{me.checkout.toFixed(1)}%</b><span>CHECKOUT</span></div>
                  <div><b>{me.t20.toFixed(1)}%</b><span>T20 RATE</span></div>
                </div>
                <div className="cpc-ratings">
                  <RatingBar label="Scoring" value={me.attrs.scoring} accent={career.pro.shirtTrim} />
                  <RatingBar label="Finishing" value={me.attrs.finishing} accent={career.pro.shirtTrim} />
                  <RatingBar label="Pressure" value={me.attrs.pressure} accent={career.pro.shirtTrim} />
                </div>
                <div className="next-up-box">
                  <span>NEXT UP · {round.name.toUpperCase()}</span>
                  <div className="next-up-row">
                    <div className="nu-avatar"><Avatar appearance={nextOpponent.appearance} accent={nextOpponent.accent} alt="" /></div>
                    <div>
                      <b>{nextOpponent.name}</b>
                      <small>“{nextOpponent.nickname}” · World #{nextOpponent.rank} · OVR {nextOpponent.overall}</small>
                    </div>
                  </div>
                  <div className="next-up-meta">{round.format} · First to 3 legs per set · £{round.prize.toLocaleString()} purse</div>
                  <button type="button" className="btn btn-primary btn-lg btn-block" onClick={onPlay}>
                    PLAY {round.name.toUpperCase()} <ArrowRight size={18} />
                  </button>
                </div>
                {!confirmRetire ? (
                  <button type="button" className="text-link retire-link" onClick={() => setConfirmRetire(true)}>Retire career</button>
                ) : (
                  <div className="retire-confirm">
                    <span>Retire this career? Progress will be lost.</span>
                    <div>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setConfirmRetire(false); onRetire(); }}>YES, RETIRE</button>
                      <button type="button" className="btn btn-dark btn-sm" onClick={() => setConfirmRetire(false)}>KEEP PLAYING</button>
                    </div>
                  </div>
                )}
              </div>
            </aside>

            <section className="career-ladder-wrap">
              <div className="ladder-head">
                <div>
                  <div className="eyebrow">ALEXANDRA PALACE · LONDON</div>
                  <h2 className="section-title">FIVE MATCHES FROM FOREVER</h2>
                </div>
                <div className="ladder-legend"><Sparkles size={14} /> Every win boosts your pro’s ratings</div>
              </div>
              <ol className="career-ladder">
                {CAREER_ROUNDS.map((r, i) => {
                  const opp = getCareerOpponent(i);
                  const hist = career.history[i];
                  const done = i < career.roundIndex;
                  const current = i === career.roundIndex;
                  return (
                    <li key={r.name} className={`ladder-step ${done ? 'is-done' : ''} ${current ? 'is-current' : ''} ${i > career.roundIndex ? 'is-locked' : ''}`}>
                      <div className="ls-index">{done ? <Check size={18} strokeWidth={3} /> : String(i + 1).padStart(2, '0')}</div>
                      <div className="ls-round">
                        <span>{i === 4 ? 'WORLD FINAL' : r.name.toUpperCase()}</span>
                        <small>{r.format} · £{r.prize.toLocaleString()}</small>
                      </div>
                      <div className="ls-opponent">
                        <div className="ls-avatar"><Avatar appearance={opp.appearance} accent={opp.accent} alt="" /></div>
                        <div>
                          <b>{opp.name}</b>
                          <span>“{opp.nickname}” · #{opp.rank} · OVR {opp.overall}</span>
                        </div>
                      </div>
                      <div className="ls-status">
                        {done ? (
                          <span className="ls-won"><Check size={14} /> WON {hist?.score ?? ''}</span>
                        ) : current ? (
                          <button type="button" className="btn btn-primary btn-sm" onClick={onPlay}>PLAY NOW <ArrowRight size={14} /></button>
                        ) : (
                          <span className="ls-locked"><Lock size={13} /> LOCKED</span>
                        )}
                      </div>
                      {current && <div className="ls-blurb">{r.blurb}</div>}
                    </li>
                  );
                })}
              </ol>
              {career.history.length > 0 && (
                <div className="career-history">
                  <div className="sc-title">YOUR RUN SO FAR</div>
                  {career.history.map((h, i) => (
                    <div className="ch-row" key={i}>
                      <span>{h.round}</span>
                      <span>vs {h.opponentName}</span>
                      <b>{h.score}</b>
                      <em>{h.avg.toFixed(2)} avg</em>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    );
  }

  // ---------------- CREATE A PRO ----------------
  return (
    <div className="career-page career-create">
      <div className="page-backdrop" style={{ backgroundImage: 'url(images/practice-lab.webp)' }} />
      <div className="page-backdrop-shade" />
      <div className="container page-inner">
        <header className="page-head">
          <div>
            <div className="eyebrow">CAREER MODE <ArrowRight size={12} /> ROAD TO ALLY PALLY</div>
            <h1>CREATE YOUR <em>CHALLENGER</em></h1>
            <p>Five rounds. Five real pros. One shot at the World Championship at Alexandra Palace. Build your pro, then throw every dart yourself.</p>
          </div>
        </header>

        <div className="career-create-grid">
          <aside className="career-preview-card" style={{ '--accent': shirtTrim } as CSSVars}>
            <div className="cpc-art">
              <Avatar appearance={preview.appearance} accent={shirtTrim} alt="Your created pro" />
              <div className="cpc-fade" />
              <div className="cpc-badge">YOUR PRO · ROOKIE</div>
              <div className="cpc-ovr"><b>{preview.overall}</b><span>OVR</span></div>
            </div>
            <div className="cpc-body">
              <div className="pd-kicker"><NationBadge nation={nation} /><span>{arch.name.toUpperCase()}</span></div>
              <h2>{name.trim() || 'Your Pro'}</h2>
              <div className="pd-nick">“{nickname.trim() || 'The Prospect'}”</div>
              <div className="cpc-stats">
                <div><b>{preview.avg.toFixed(2)}</b><span>3-DART AVG</span></div>
                <div><b>{preview.checkout.toFixed(1)}%</b><span>CHECKOUT</span></div>
                <div><b>{preview.t20.toFixed(1)}%</b><span>T20 RATE</span></div>
              </div>
              <div className="cpc-ratings">
                <RatingBar label="Scoring" value={preview.attrs.scoring} accent={shirtTrim} />
                <RatingBar label="Finishing" value={preview.attrs.finishing} accent={shirtTrim} />
                <RatingBar label="Pressure" value={preview.composure} accent={shirtTrim} />
                <RatingBar label="Consistency" value={preview.attrs.consistency} accent={shirtTrim} />
              </div>
              <p className="cpc-note">
                <Zap size={14} /> Your hands decide every dart. Your pro’s composure, archetype and Dart Lab setup change how steady the reticle feels under pressure.
              </p>
            </div>
          </aside>

          <section className="career-form">
            <div className="panel-title"><span>01</span> WHO ARE YOU?</div>
            <div className="form-grid-2">
              <label className="field">
                <span>PRO NAME</span>
                <input value={name} maxLength={18} onChange={(e) => setName(e.target.value)} placeholder="e.g. Zak Edwards" />
              </label>
              <label className="field">
                <span>NICKNAME</span>
                <input value={nickname} maxLength={20} onChange={(e) => setNickname(e.target.value)} placeholder="e.g. The Prospect" />
              </label>
            </div>
            <div className="field">
              <span>NATION</span>
              <div className="swatch-row nation-row">
                {NATIONS.map((n) => (
                  <button key={n} type="button" className={`nation-choice ${nation === n ? 'is-active' : ''}`} onClick={() => setNation(n)} title={NATION_NAMES[n]}>
                    <NationBadge nation={n} />
                  </button>
                ))}
              </div>
            </div>

            <div className="panel-title"><span>02</span> CHOOSE YOUR EDGE</div>
            <div className="archetype-grid">
              {(Object.keys(ARCHETYPES) as Archetype[]).map((key) => {
                const a = ARCHETYPES[key];
                const Icon = ARCH_ICONS[key];
                return (
                  <button key={key} type="button" className={`archetype-card ${archetype === key ? 'is-active' : ''}`} onClick={() => setArchetype(key)}>
                    <div className="arch-icon"><Icon size={18} /></div>
                    <b>{a.name}</b>
                    <span>{a.tagline}</span>
                    <small>{a.detail}</small>
                    {archetype === key && <i className="choice-check"><Check size={12} strokeWidth={3} /></i>}
                  </button>
                );
              })}
            </div>

            <div className="panel-title"><span>03</span> LOOK THE PART</div>
            <div className="look-grid">
              <div className="field">
                <span>SKIN TONE</span>
                <div className="swatch-row">
                  {SKIN_TONES.map((c) => (
                    <button key={c} type="button" className={`swatch ${skin === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => setSkin(c)} aria-label={`Skin tone ${c}`} />
                  ))}
                </div>
              </div>
              <div className="field">
                <span>HAIR COLOUR</span>
                <div className="swatch-row">
                  {HAIR_COLOURS.map((c) => (
                    <button key={c} type="button" className={`swatch ${hair === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => setHair(c)} aria-label={`Hair colour ${c}`} />
                  ))}
                </div>
              </div>
              <div className="field">
                <span>HAIRSTYLE</span>
                <div className="pill-row">
                  {HAIR_STYLES.map(([key, label]) => (
                    <button key={key} type="button" className={`filter-pill ${hairStyle === key ? 'is-active' : ''}`} onClick={() => setHairStyle(key)}>{label}</button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>FACIAL HAIR</span>
                <div className="pill-row">
                  {BEARDS.map(([key, label]) => (
                    <button key={key} type="button" className={`filter-pill ${beard === key ? 'is-active' : ''}`} onClick={() => setBeard(key)}>{label}</button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>SHIRT COLOUR</span>
                <div className="swatch-row">
                  {SHIRT_COLOURS.map((c) => (
                    <button key={c} type="button" className={`swatch ${shirt === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => setShirt(c)} aria-label={`Shirt colour ${c}`} />
                  ))}
                </div>
              </div>
              <div className="field">
                <span>TRIM COLOUR</span>
                <div className="swatch-row">
                  {TRIM_COLOURS.map((c) => (
                    <button key={c} type="button" className={`swatch ${shirtTrim === c ? 'is-active' : ''}`} style={{ background: c }} onClick={() => setShirtTrim(c)} aria-label={`Trim colour ${c}`} />
                  ))}
                </div>
              </div>
            </div>

            {error && <div className="form-error">{error}</div>}
            <button type="button" className="btn btn-primary btn-xl btn-block" onClick={submit}>
              BEGIN THE ROAD <ArrowRight size={19} />
            </button>
            <p className="form-note">
              <Trophy size={14} /> Last 32 → Last 16 → Quarter-Final → Semi-Final → World Final. Progress saves after every match.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
