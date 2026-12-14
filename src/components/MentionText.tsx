"use client";

import React from "react";
import Link from "next/link";

const MENTION_REGEX = /(@[a-zA-Z0-9_]{3,20})/g;

/**
 * Renders text while turning valid `@handle` mentions into clickable profile links.
 */
export function MentionText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  const parts = text.split(MENTION_REGEX);
  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (/^@[a-zA-Z0-9_]{3,20}$/.test(part)) {
          const handle = part.slice(1);
          return (
            <Link
              key={`${handle}-${idx}`}
              href={`/@${handle}`}
              onClick={(e) => e.stopPropagation()}
              className="text-[var(--accent)] font-semibold hover:underline"
            >
              {part}
            </Link>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </span>
  );
}
