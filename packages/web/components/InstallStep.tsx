import { CodeBlock } from "./CodeBlock";

interface Props {
  number: number;
  title: string;
  description?: string;
  code: string;
}

export function InstallStep({ number, title, description, code }: Props) {
  return (
    <div className="flex gap-5">
      <div className="flex-shrink-0">
        <div className="flex h-9 w-9 items-center justify-center rounded-full border border-ember/40 bg-ember/5 font-mono text-sm font-semibold text-ember-soft">
          {number}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="mb-1 font-mono text-xs uppercase tracking-[0.2em] text-bone">
          {title}
        </h3>
        {description && (
          <p className="mb-3 font-serif text-sm italic text-bone-dim">
            {description}
          </p>
        )}
        {!description && <div className="mb-3" />}
        <CodeBlock code={code} />
      </div>
    </div>
  );
}
