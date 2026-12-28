import { GraphicShape } from "@/components/ui/graphic-shape";
import { BackgroundIcons } from "@/components/ui/background-icons";

interface AuthShellProps {
  title: string;
  intro: string;
  children: React.ReactNode;
}

export function AuthShell({ title, intro, children }: AuthShellProps) {
  return (
    <section className="relative overflow-clip bg-ink text-paper">
      <BackgroundIcons surface="ink" />
      <GraphicShape shape="hook" tone="lilac" className="-right-4 top-6 w-24 md:w-32 lg:hidden" />
      <GraphicShape shape="d" tone="lilac" className="-left-7 bottom-10 hidden w-56 lg:block xl:w-64" />
      <GraphicShape shape="hook" tone="cobalt" className="bottom-0 left-[26%] hidden w-44 rotate-90 lg:block xl:w-56" />
      <div className="page-shell relative grid gap-8 pb-16 pt-10 lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[1fr_28rem] lg:gap-16 lg:py-20">
        <div className="max-w-[65%] lg:max-w-none">
          <h1 className="display-page">{title}</h1>
          <p className="mt-4 max-w-sm text-lg">{intro}</p>
        </div>
        <div className="w-full max-w-lg self-start rounded-block bg-paper p-6 text-ink sm:p-8">
          {children}
        </div>
      </div>
    </section>
  );
}
