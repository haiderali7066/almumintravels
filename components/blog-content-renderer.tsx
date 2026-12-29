import React from "react";

function renderInlineBold(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#0f2f24]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

export function BlogContentRenderer({ content }: { content: string }) {
  const blocks = content
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <div className="space-y-5 text-[#1f332c] text-base sm:text-[17px] leading-relaxed">
      {blocks.map((block, idx) => {
        if (block.startsWith("### ")) {
          return (
            <h3
              key={idx}
              className="text-xl font-semibold text-[#0f2f24] pt-2 leading-snug"
            >
              {renderInlineBold(block.slice(4))}
            </h3>
          );
        }

        if (block.startsWith("## ")) {
          return (
            <h2
              key={idx}
              className="text-2xl font-bold text-[#0f2f24] pt-4 leading-snug"
            >
              {renderInlineBold(block.slice(3))}
            </h2>
          );
        }

        const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
        const isBulletList = lines.length > 0 && lines.every((l) => l.startsWith("- "));

        if (isBulletList) {
          return (
            <ul key={idx} className="space-y-2.5 pl-5 list-disc marker:text-[#c9a24d]">
              {lines.map((line, li) => (
                <li key={li} className="pl-1">
                  {renderInlineBold(line.slice(2))}
                </li>
              ))}
            </ul>
          );
        }

        return (
          <p key={idx} className="whitespace-pre-line">
            {renderInlineBold(block)}
          </p>
        );
      })}
    </div>
  );
}
