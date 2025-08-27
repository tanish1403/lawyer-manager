import { cn } from "@/lib/utils";

export function ScrollArea({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "h-[800px] overflow-y-auto pl-0.5 pr-4 scrollbar-styled",
        className
      )}
    >
      {children}
    </div>
  );
}
