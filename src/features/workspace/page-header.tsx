export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
      <div className="flex max-w-xl flex-col gap-1.5">
        <h1 className="text-[1.625rem] leading-[1.2] font-semibold tracking-[-0.03em] lg:text-[1.75rem]">
          {title}
        </h1>
        <p className="text-muted-foreground text-base text-pretty">{description}</p>
      </div>
      {children}
    </header>
  );
}
