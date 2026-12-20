export default function PageHeading({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
      <h1 className="text-2xl leading-tight font-semibold text-shamiri-black md:text-[1.75rem]">
        {title}
      </h1>
      {children}
    </div>
  );
}
