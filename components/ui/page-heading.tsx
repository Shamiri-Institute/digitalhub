export default function PageHeading({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <h1 className="text-2xl leading-tight font-semibold text-shamiri-black md:text-[2rem]">
        {title}
      </h1>
      {children}
    </div>
  );
}
