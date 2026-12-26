import { Gamepad2 } from 'lucide-react';
import { useXbox } from '../game/xbox';

/** Bottom controller legend shown only in Xbox / TV mode. */
export function ControllerBar() {
  const x = useXbox();
  if (!x.mode) return null;
  const playing = x.navSuppressed;
  return (
    <div
      className={`controller-bar ${playing ? 'is-play' : 'is-nav'}`}
      role="status"
      aria-label="Xbox controller hints"
    >
      <div className="cb-side cb-brand">
        <Gamepad2 size={16} /> <b>XBOX MODE</b>
      </div>
      <div className="cb-keys">
        {playing ? (
          <>
            <span><i className="gp-stick" aria-hidden="true" /> STICK <em>AIM</em></span>
            <span><kbd className="gp-key is-a">A</kbd> HOLD <em>FOCUS</em></span>
            <span><kbd className="gp-key is-a">A</kbd> RELEASE <em>THROW</em></span>
            <span><kbd className="gp-key is-b">B</kbd> / <kbd className="gp-key is-start">START</kbd> <em>PAUSE</em></span>
          </>
        ) : (
          <>
            <span><i className="gp-stick" aria-hidden="true" /> STICK / D-PAD <em>MOVE</em></span>
            <span><kbd className="gp-key is-a">A</kbd> <em>SELECT</em></span>
            <span><kbd className="gp-key is-b">B</kbd> <em>BACK</em></span>
            <span><kbd className="gp-key is-lb">LB</kbd><kbd className="gp-key is-rb">RB</kbd> <em>TABS</em></span>
            <span><kbd className="gp-key is-start">START</kbd> <em>PAUSE</em></span>
          </>
        )}
      </div>
      <div className={`cb-pad ${x.padConnected ? 'is-on' : ''}`}>
        <i aria-hidden="true" /> {x.padConnected ? 'CONTROLLER READY' : 'PRESS A BUTTON ON YOUR PAD'}
      </div>
    </div>
  );
}
