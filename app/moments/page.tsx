import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { MOMENTS } from "../data/moments";

export const metadata: Metadata = { title: "Moments | Julian Sanchez" };

const TILTS = ["-rotate-1", "rotate-1", "rotate-0", "-rotate-2", "rotate-2"];

export default function Moments() {
  const years = [...new Set(MOMENTS.map((m) => m.date.match(/\d{4}/)?.[0] ?? ""))];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8">
      <Link href="/#moments" className="inline-block py-2 text-xl hover:text-[#ffd08f]">
        <span aria-hidden="true">←</span> Back to the wall
      </Link>
      <h1 className="mt-6 text-center font-marker text-7xl">Moments</h1>
      <p className="mt-2 text-center text-xl">Life&apos;s just about the friends we made along the way.</p>

      {years.map((year) => (
        <section key={year} className="mt-12">
          <h2 className="mb-5 font-marker text-5xl">{year}</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
            {MOMENTS.filter((m) => m.date.includes(year)).map((moment, i) => (
              <figure
                key={moment.path}
                className={`${TILTS[(i * 7) % 5]} bg-[#f8f3e6] p-2 pb-3 text-[#26242e] shadow-xl transition-transform hover:rotate-0 hover:scale-105 motion-reduce:transition-none sm:p-3`}
              >
                <div className="relative aspect-square overflow-hidden">
                  <Image
                    src={moment.path}
                    fill
                    loading={year === years[0] && i < 4 ? "eager" : "lazy"}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                    alt=""
                    className="object-cover"
                  />
                </div>
                <figcaption className="mt-2 leading-tight">
                  <span className="block font-marker text-xl leading-none sm:text-2xl">{moment.caption}</span>
                  <span className="text-sm text-[#6a5a55] sm:text-base">{moment.date}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
