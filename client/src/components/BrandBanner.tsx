
interface BrandBannerProps {
  /** The app's name, set in huge type. */
  appName: string;
  /** One short line, readable at a glance. */
  tagline: string;
  /** Picture behind the words. It must have no lettering in it. */
  picture?: string;
}

/** Soft dark glow that keeps the letters readable without a heavy box. */
const softShadow = '0 0 3px rgba(18,36,26,0.9), 0 2px 6px rgba(18,36,26,0.8), 0 0 22px rgba(18,36,26,0.65)';

/**
 * Full-width meadow banner shared by the Remnant Seed Labs apps.
 * The picture carries no lettering: the words are real page text, so the same
 * banner works on every app: fill in appName, tagline and, if wanted, picture.
 * Computer: words over the open sky on the right. Phone: picture on top,
 * words underneath, so the two avatars stay in view.
 */
export const BrandBanner = ({ appName, tagline, picture = '/images/meadow-banner.jpg' }: BrandBannerProps) => (
  <section
    className="relative w-full bg-[#eef3ea]"
    aria-label="Prophet Gad with a harp and Prophetess Huldah with a basket of fruit walk beside a quiet stream in a flowering meadow"
  >
    {/* Computer */}
    <div
      className="hidden md:flex w-full items-center justify-end bg-cover bg-no-repeat"
      style={{
        backgroundImage: `url(${picture})`,
        backgroundPosition: 'center 20%',
        height: 'clamp(300px, 37vw, 700px)',
      }}
    >
      <div
        className="text-center rounded-3xl"
        style={{
          marginRight: '4%',
          marginBottom: '5%',
          padding: '0.8vw 1.6vw 1.2vw',
          // Kept very faint on purpose: the meadow must show through.
          background: 'rgba(47, 74, 58, 0.12)',
        }}
      >
        <div className="flex items-center justify-center gap-[1.2vw]">
          <p
            className="m-0 font-bold whitespace-nowrap"
            style={{ color: '#ffe06b', fontSize: '3.5vw', lineHeight: 1.1, textShadow: softShadow }}
          >
            Remnant Seed Labs
          </p>
          <span
            className="rounded-full font-bold text-white"
            style={{ background: '#4f7a5e', border: '1px solid #cfdcc9', fontSize: 'max(14px, 1.15vw)', padding: '0.25em 0.8em', letterSpacing: '0.12em' }}
          >
            BETA
          </span>
        </div>
        <h1
          className="m-0 font-black whitespace-nowrap text-white"
          style={{ fontSize: '6.5vw', lineHeight: 1.12, letterSpacing: '-0.01em', textShadow: softShadow }}
        >
          {appName}
        </h1>
        <p
          className="m-0 font-bold whitespace-nowrap text-white"
          style={{ fontSize: '2.6vw', lineHeight: 1.25, marginTop: '0.25em', textShadow: softShadow }}
        >
          {tagline}
        </p>
      </div>
    </div>

    {/* Phone */}
    <div className="md:hidden">
      <div
        className="w-full bg-cover bg-no-repeat"
        style={{ backgroundImage: `url(${picture})`, backgroundPosition: '20% center', height: '68vw' }}
      />
      <div className="px-4 pt-5 pb-6 text-center">
        <div className="flex items-center justify-center gap-3">
          <p className="m-0 font-bold text-[#4f7a5e] whitespace-nowrap" style={{ fontSize: '6.4vw', lineHeight: 1.15 }}>
            Remnant Seed Labs
          </p>
          <span
            className="rounded-full font-bold text-white bg-[#4f7a5e]"
            style={{ fontSize: '14px', padding: '0.2em 0.7em', letterSpacing: '0.1em' }}
          >
            BETA
          </span>
        </div>
        <h1 className="m-0 mt-1 font-black text-[#2f4a3a]" style={{ fontSize: '15.5vw', lineHeight: 1.02, letterSpacing: '-0.01em' }}>
          {appName}
        </h1>
        <p className="m-0 mt-3 font-bold text-[#2f4a3a]" style={{ fontSize: '5.6vw', lineHeight: 1.25, textWrap: 'balance' } as React.CSSProperties}>
          {tagline}
        </p>
      </div>
    </div>
  </section>
);

export default BrandBanner;
