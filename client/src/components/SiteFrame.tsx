import React from 'react';

/*
 * The frame every Remnant Seed Labs site shares: the meadow banner, the Back
 * buttons and the links between the sites. The same file sits in all five
 * sites. Change it in one, copy it to the others, and they stay alike.
 */

const CSS = `
.rsl{font-family:Arial,"Helvetica Neue",Helvetica,sans-serif;box-sizing:border-box}
.rsl *{box-sizing:border-box}

/* Banner. --u is one hundredth of the screen's width, up to a 1900 screen, so
   the picture, the box and the letters keep the same size on every site. */
.rsl-banner{--u:min(1vw,19px);position:relative;width:100%;background:#eef3ea}
.rsl-banner p,.rsl-banner h1{margin:0;padding:0;font-family:inherit;text-transform:none}
.rsl-pic{display:flex;justify-content:flex-end;align-items:flex-start;width:100%;height:calc(37*var(--u));background-size:cover;background-repeat:no-repeat;background-position:center 20%}
.rsl-box{display:flex;flex-direction:column;justify-content:center;align-items:center;width:calc(51*var(--u));height:calc(20*var(--u));margin:calc(6.5*var(--u)) calc(7*var(--u)) 0 0;border-radius:24px;background:rgba(47,74,58,.12);text-align:center;color:#fff;text-shadow:0 0 3px rgba(18,36,26,.9),0 2px 6px rgba(18,36,26,.8),0 0 22px rgba(18,36,26,.65)}
.rsl-row{display:flex;align-items:center;justify-content:center;gap:calc(1.2*var(--u))}
.rsl-beta{display:inline-block;flex:none;padding:.25em .8em;border:1px solid #cfdcc9;border-radius:999px;background:#4f7a5e;color:#fff;font-size:max(14px,calc(1.15*var(--u)));font-weight:700;letter-spacing:.12em;line-height:1.5;text-shadow:none}
.rsl-box p,.rsl-box h1{white-space:nowrap}
.rsl-gold{color:#ffe06b;font-weight:700;font-size:calc(3.5*var(--u));line-height:1.1}
.rsl-name{color:#fff;font-weight:900;font-size:calc(6.2*var(--u));line-height:1.12;letter-spacing:-.01em}
.rsl-line{font-weight:700;font-size:calc(2.6*var(--u));line-height:1.25}
.rsl-banner .rsl-box p.rsl-line{margin-top:calc(.7*var(--u))}
.rsl-brand .rsl-name{color:#ffe06b;font-size:calc(5.1*var(--u));line-height:1.1}
.rsl-brand .rsl-gold{color:#fff;font-size:calc(3.6*var(--u));line-height:1.2}
.rsl-brand .rsl-line{font-size:calc(2.9*var(--u))}
.rsl-brand.rsl-long .rsl-line{font-size:calc(2*var(--u))}
@media(min-width:768px){.rsl-narrow{display:none}}
@media(max-width:767px){
.rsl-wide{display:none}
.rsl-pic{display:block;height:68vw;background-position:20% center}
.rsl-box{width:100%;height:auto;min-height:62vw;margin:0;padding:20px 12px 24px;border-radius:0;background:#eef3ea;color:#2f4a3a;text-shadow:none}
.rsl-row{gap:12px}
.rsl-box p,.rsl-box h1{white-space:normal}
.rsl-box .rsl-row p{white-space:nowrap}
.rsl-beta{font-size:14px;padding:.2em .7em}
.rsl-gold{color:#4f7a5e;font-size:6.4vw;line-height:1.15}
.rsl-name{color:#2f4a3a;font-size:15.5vw;line-height:1.02;margin-top:4px}
.rsl-line{color:#2f4a3a;font-size:5.6vw;text-wrap:balance}
.rsl-banner .rsl-box p.rsl-line{margin-top:12px}
.rsl-brand .rsl-name{color:#2f4a3a;font-size:14.5vw;line-height:1.02}
.rsl-brand .rsl-gold{color:#4f7a5e;font-size:8vw}
.rsl-brand .rsl-row{margin-top:10px}
.rsl-brand .rsl-line,.rsl-brand.rsl-long .rsl-line{font-size:5.6vw}
}

/* Back. Wide screens: one big green button at each side, halfway down.
   Smaller screens: the same two buttons in a strip of their own at the top,
   so they never sit on the words. */
.rsl-nav{position:sticky;top:0;z-index:45;display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;height:76px;padding:0 10px;background:#f4f7f1;border-bottom:1px solid #cfdcc9}
.rsl-nav button{display:inline-flex;align-items:center;justify-content:center;margin:0;font-family:inherit;font-weight:700;white-space:nowrap;cursor:pointer}
.rsl-nav button:focus-visible{outline:4px solid #9bb8a3;outline-offset:2px}
.rsl-nav .rsl-back{gap:8px;height:56px;padding:0 20px 0 14px;border:0;border-radius:999px;background:#4f7a5e;color:#fff;font-size:22px;box-shadow:0 4px 14px rgba(47,74,58,.3)}
.rsl-nav .rsl-back:hover{background:#426a50}
.rsl-back svg{width:30px;height:30px;flex:none}
.rsl-nav .rsl-home{height:48px;padding:0 18px;border:2px solid #4f7a5e;border-radius:999px;background:#fff;color:#2f4a3a;font-size:20px}
@media(min-width:1240px){
.rsl-nav{justify-content:center}
.rsl-nav.rsl-only{height:0;padding:0;border:0;overflow:visible}
.rsl-nav .rsl-back{position:fixed;top:50%;z-index:46;flex-direction:column;gap:2px;width:92px;height:124px;padding:0;transform:translateY(-50%);font-size:26px;box-shadow:0 4px 18px rgba(18,36,26,.4)}
.rsl-nav .rsl-left{left:0;border-radius:0 26px 26px 0}
.rsl-nav .rsl-right{right:0;border-radius:26px 0 0 26px}
.rsl-back svg{width:54px;height:54px}
}

/* Links between the sites. */
.rsl-links{width:100%;padding:0 16px;text-align:center}
.rsl-links ul{display:flex;flex-wrap:wrap;justify-content:center;gap:14px;max-width:900px;margin:0 auto;padding:0;list-style:none}
.rsl-links a{display:inline-block;padding:13px 26px;border:2px solid #4f7a5e;border-radius:999px;background:#fff;color:#2f4a3a;font-size:20px;font-weight:700;line-height:1.3;text-decoration:none}
.rsl-links a:hover{background:#eef3ea}

/* The preview tool's black dot would sit on the right Back button. */
vercel-live-feedback{display:none!important}
`;

const Style = () => <style dangerouslySetInnerHTML={{ __html: CSS }} />;

interface BrandBannerProps {
  /** An app: its name is the huge line, under Remnant Seed Labs. */
  appName?: string;
  /** No app name: Remnant Seed Labs is the huge line, and this comes under it. */
  under?: string;
  /** One short line, readable at a glance. */
  tagline: string;
  /** The line is long, so it is set a little smaller. */
  long?: boolean;
  /** Picture behind the words. It must have no lettering in it. */
  picture: string;
}

/** The meadow banner. The words are real page text, never part of the picture. */
export const BrandBanner = ({ appName, under, tagline, long, picture }: BrandBannerProps) => {
  const beta = <span className="rsl-beta">BETA</span>;
  return (
    <section
      className={`rsl rsl-banner${appName ? '' : ' rsl-brand'}${long ? ' rsl-long' : ''}`}
      aria-label="Prophet Gad with a harp and Prophetess Huldah with a basket of fruit walk beside a quiet stream in a flowering meadow"
    >
      <Style />
      <BannerPicture picture={picture}>
        {appName ? (
          <>
            <div className="rsl-row">
              <p className="rsl-gold">Remnant Seed Labs</p>
              {beta}
            </div>
            <h1 className="rsl-name">{appName}</h1>
          </>
        ) : (
          <>
            <h1 className="rsl-name">Remnant Seed Labs</h1>
            <div className="rsl-row">
              <p className="rsl-gold">{under}</p>
              {beta}
            </div>
          </>
        )}
        <p className="rsl-line">{tagline}</p>
      </BannerPicture>
    </section>
  );
};

// Computer: words in the box over the open sky. Phone: the picture on top and
// the words under it, so Gad and Huldah stay in view.
const BannerPicture = ({ picture, children }: { picture: string; children: React.ReactNode }) => (
  <>
    <div className="rsl-pic" style={{ backgroundImage: `url(${picture})` }}>
      <div className="rsl-box rsl-wide">{children}</div>
    </div>
    <div className="rsl-box rsl-narrow">{children}</div>
  </>
);

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 19l-7-7 7-7M5 12h14" />
  </svg>
);

interface BackButtonsProps {
  onBack: () => void;
  /** Left out on a front page, which is home already. */
  onHome?: () => void;
}

/** The same two Back buttons on every page of every site. */
export const BackButtons = ({ onBack, onHome }: BackButtonsProps) => (
  <nav className={`rsl rsl-nav${onHome ? '' : ' rsl-only'}`} aria-label="Page">
    <Style />
    <button type="button" className="rsl-back rsl-left" onClick={onBack} data-testid="nav-back">
      <Arrow />
      Back
    </button>
    {onHome && (
      <button type="button" className="rsl-home" onClick={onHome} data-testid="nav-home">
        Home
      </button>
    )}
    <button type="button" className="rsl-back rsl-right" onClick={onBack}>
      <Arrow />
      Back
    </button>
  </nav>
);

const MAIN_SITE = 'https://prophetgad.com';
const OURS = /(^|\.)(prophetgad\.com|pgfc\.ai|pgcs\.ai|pgmc\.ai|pgdd\.ai)$|-pgai\.vercel\.app$/;

/** The sister site this visitor just came from, or nothing. */
export const cameFrom = (): string | null => {
  try {
    const from = new URL(document.referrer);
    return from.host !== window.location.host && OURS.test(from.hostname) ? from.href : null;
  } catch {
    return null;
  }
};

/** Back on a front page: the sister site they came from, or prophetgad.com. */
export const leaveFrontPage = () => window.location.assign(cameFrom() ?? MAIN_SITE);

const SITES = [
  { name: 'Fervent Counsel', url: 'https://pgfc.ai' },
  { name: 'Clear Signal', url: 'https://pgcs.ai' },
  { name: 'The Threshing Floor', url: 'https://pgdd.ai' },
  { name: 'Music Catalog', url: 'https://pgmc.ai' },
  { name: 'prophetgad.com', url: MAIN_SITE },
];

/** Links to the other sites. They open in the same window, so Back works. */
export const SiteLinks = ({ here }: { here: string }) => (
  <nav className="rsl rsl-links" aria-label="Our other sites">
    <Style />
    <ul>
      {SITES.filter((site) => site.name !== here).map((site) => (
        <li key={site.url}>
          <a href={site.url}>{site.name}</a>
        </li>
      ))}
    </ul>
  </nav>
);
