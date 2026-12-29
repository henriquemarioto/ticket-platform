import Link from "next/link";
import { BackgroundIcons } from "@/components/ui/background-icons";
import { EventPhoto } from "@/components/ui/event-photo";
import { cn } from "@/lib/utils";

const ROTATIONS = ["-rotate-3", "rotate-2", "-rotate-2", "rotate-3"];

interface CategoryPhoto {
  value: string;
  label: string;
  count: number;
  photoUrl: string;
}

export function CategoryPhotos({ categories }: { categories: CategoryPhoto[] }) {
  return (
    <section
      data-surface="forest"
      aria-labelledby="categorias"
      className="relative overflow-clip rounded-t-3xl bg-forest py-16 text-paper lg:py-28"
    >
      <BackgroundIcons surface="forest" />
      <h2 id="categorias" className="label-caps relative text-center font-sans">
        Escolha por categoria
      </h2>
      <p
        aria-hidden="true"
        className="display relative -mb-[calc(0.22em+1.25rem)] mt-8 flex justify-center whitespace-nowrap text-[max(3.5rem,13.5vw)] text-paper/20"
      >
        Sinta o clima
      </p>
      <ul className="relative flex snap-x snap-mandatory justify-center-safe gap-6 overflow-x-auto px-4 py-5 [scrollbar-width:none] md:px-7 lg:justify-center lg:gap-[2.75vw] lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        {categories.map(({ value, label, count, photoUrl }, index) => (
          <li key={value} className="w-[68vw] shrink-0 snap-center md:w-[40vw] lg:w-[24vw]">
            <Link href={`/events?category=${value}`} className="group block rounded-block text-center">
              <div
                className={cn(
                  "relative aspect-4/5 overflow-hidden rounded-block transition-transform duration-200 ease-out group-hover:rotate-0 group-focus-visible:rotate-0",
                  ROTATIONS[index % ROTATIONS.length]
                )}
              >
                <EventPhoto
                  src={photoUrl}
                  title={label}
                  sizes="(min-width: 1024px) 24vw, (min-width: 768px) 40vw, 68vw"
                />
              </div>
              <h3 className="display display-item mt-8">{label}</h3>
              <p className="mt-2">{count === 1 ? "1 evento" : `${count} eventos`}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
