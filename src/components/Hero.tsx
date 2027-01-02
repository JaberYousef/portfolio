import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import Image from "next/image";
import { heroLine, portrait, site, stack, orbitStack } from "@/lib/data";

export default function Hero() {
  const [first, second] = site.headline;

  return (
    <section id="top" className="container-page pt-24 md:pt-28">
      <div className="mt-8 grid gap-10 md:mt-14 md:grid-cols-12 md:items-end md:gap-12">
        <div className="md:col-span-8">
          <p className="rise text-[16px] text-fg-muted" style={{ ["--i" as string]: 0 }}>
            {heroLine}
          </p>
          <h1
            className="rise mt-6 font-display text-[clamp(41px,6.5vw,112px)] leading-[0.98] text-balance"
            style={{ ["--i" as string]: 1 }}
          >
            {first} {second}
          </h1>

          <p
            className="rise mt-8 max-w-[44ch] text-[18px] leading-relaxed text-fg-muted md:mt-10"
            style={{ ["--i" as string]: 2 }}
          >
            <span className="text-fg">{site.name}.</span> {site.intro}
          </p>

          <div className="rise mt-8 flex flex-wrap gap-3" style={{ ["--i" as string]: 3 }}>
            <a
              href={`mailto:${site.email}`}
              className="btn btn-solid"
            >
              Email me
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
            <a
              href={site.resume}
              download="YousefJaber_Resume.pdf"
              type="application/pdf"
              aria-label="Download résumé (PDF)"
              rel="noopener noreferrer"
              className="btn"
            >
              Resume
            </a>
          </div>
        </div>

        <div className="rise md:col-span-4" style={{ ["--i" as string]: 2 }}>
          <div className="relative isolate mx-auto max-w-[360px] md:max-w-none">
            <div className="overflow-hidden">
              <Image
                src={portrait.src}
                alt={portrait.alt}
                width={portrait.width}
                height={portrait.height}
                priority
                sizes="(min-width: 1024px) 33vw, (min-width: 768px) 40vw, 360px"
                className="aspect-[4/5] h-auto w-full object-cover object-[50%_35%]"
              />
            </div>
          </div>
        </div>
      </div>

      <dl
        className="rise mt-20 grid gap-x-8 gap-y-6 border-t border-line pt-8 sm:grid-cols-2 md:mt-24 lg:grid-cols-4"
        style={{ ["--i" as string]: 4 }}
      >
        {stack.map((group) => (
          <div key={group.label} className="flex flex-col gap-2">
            <dt className="label">{group.label}</dt>
            <dd className="text-[14px] leading-relaxed text-fg-muted">{group.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
      <details className="group mt-7 border-y border-line">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-5 font-mono text-[13px] [&::-webkit-details-marker]:hidden">
          ORBIT engineering stack
          <span aria-hidden="true" className="text-xl text-accent group-open:rotate-45">+</span>
        </summary>
        <dl className="grid gap-x-8 gap-y-6 pb-7 sm:grid-cols-2 lg:grid-cols-4">
          {orbitStack.map((group) => (
            <div key={group.label} className="flex flex-col gap-2">
              <dt className="label">{group.label}</dt>
              <dd className="text-[14px] leading-relaxed text-fg-muted">{group.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </details>
    </section>
  );
}
