import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  labelledBy: string;
  className?: string;
  containerClassName?: string;
  children: ReactNode;
}

export function Section({
  id,
  labelledBy,
  className = "",
  containerClassName = "",
  children,
}: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={`py-24 md:py-32 ${className}`.trim()}
    >
      <div
        className={`mx-auto w-full max-w-[1200px] px-6 md:px-10 ${containerClassName}`.trim()}
      >
        {children}
      </div>
    </section>
  );
}
