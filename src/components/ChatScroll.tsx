"use client";

import { useEffect, useRef } from "react";

export function ChatScroll({ count }: { count: number }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "end" });
  }, [count]);

  return <div ref={ref} />;
}
