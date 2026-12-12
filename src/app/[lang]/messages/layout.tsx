import { Suspense, type ReactNode } from "react";
import { ChatChrome } from "@/components/ChatChrome";

export default function MessagesLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <Suspense fallback={null}>
        <ChatChrome />
      </Suspense>
      {children}
    </div>
  );
}
