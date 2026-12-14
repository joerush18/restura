import React from "react";
import Image from "next/image";
import Reveal from "./Reveal";
import SectionHeading from "./SectionHeading";

/** Asymmetric photo mosaic: a repeating 6-tile rhythm of tall and wide frames. */
const SHAPES = [
  "sm:col-span-2 sm:row-span-2",
  "",
  "sm:row-span-2",
  "",
  "sm:col-span-2",
  "",
];

export default function GalleryMosaic({ images }: { images: { src: string; alt: string }[] }) {
  if (images.length < 3) return null;
  const tiles = images.slice(0, 9);
  return (
    <section className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading
          index="03"
          eyebrow="On the pass"
          title="A feast for"
          accent="the eyes."
          align="center"
        />
        <div className="mt-16 grid auto-rows-[180px] grid-cols-2 gap-4 sm:auto-rows-[220px] sm:grid-cols-4">
          {tiles.map((img, i) => (
            <Reveal
              key={`${img.src}|${img.alt}`}
              delay={(i % 4) * 70}
              className={`group relative overflow-hidden rounded-[1.5rem] bg-muted ${SHAPES[i % SHAPES.length]}`}
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                sizes="(min-width: 640px) 25vw, 50vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-night/80 to-transparent p-4 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                <p className="font-display text-lg italic text-night-foreground">{img.alt}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
