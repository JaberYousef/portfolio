import { projects } from "@/lib/data";

/** Full-width feature. The link opens ORBIT with its film, which ends on the real page. */
export default function Orbit() {
  const orbit = projects.find((p) => p.slug === "orbit")!;
  return (
    <section id="orbit" aria-labelledby="orbit-feature" className="mt-24 bg-[#0a0b0b] text-[#ecebe4] md:mt-32">
      <a href="/orbit/?intro=play" tabIndex={-1} aria-hidden="true" className="group block overflow-hidden">
        <picture>
          <source media="(max-width: 767px) and (orientation: portrait)" srcSet="/chapters/orbit-tall.webp" width={1080} height={1350} />
          <img src="/chapters/orbit.webp" alt="" width={2000} height={1000} loading="lazy" decoding="async" className="h-auto w-full object-cover transition-transform duration-[1.4s] ease-out-expo group-hover:scale-[1.02] md:max-h-[82svh]" />
        </picture>
      </a>
      <div className="container-page grid gap-6 py-10 md:grid-cols-12 md:gap-5 md:py-14">
        <div className="md:col-span-7">
          <p className="mb-5 flex items-center gap-3 font-mono text-xs tracking-[0.12em] uppercase text-[#ff824c]">
            <span aria-hidden="true" className="h-px w-8 bg-current" />Most recent project
          </p>
          <h2 id="orbit-feature" className="text-[clamp(56px,8.6vw,150px)] leading-[0.8] tracking-[-0.03em] [font-stretch:125%] font-[650]">
          ORBIT
          </h2>
        </div>
        <div className="md:col-span-5">
          <p className="max-w-[52ch] text-[17px] leading-relaxed text-[#a7a9a2]">{orbit.description}</p>
          <div className="mt-7 flex flex-wrap gap-2 [--accent:#ff722f] [--bg:#0a0b0b] [--fg:#ecebe4] [--line-strong:rgb(236_235_228/0.32)]">
            <a href="/orbit/?intro=play" className="btn btn-solid">Explore ORBIT<span className="hidden motion-reduce:inline"> · Play intro</span></a>
            <span className="hidden motion-reduce:inline"><a href="/orbit/" className="btn">Skip intro</a></span>
            <a href="/orbit/tutorial/" className="btn">Walk through a failure</a>
          </div>
        </div>
      </div>
    </section>
  );
}
