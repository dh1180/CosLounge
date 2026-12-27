"use client";

import React from "react";
import Link from "next/link";
import { mentionParts } from "@/lib/conversations";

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
  const parts = mentionParts(text);
  return (
    <span className={className}>
      {parts.map(({ text: part, handle }, idx) => {
        if (handle) {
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
