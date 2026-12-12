import { chatInitials } from "@/lib/chat";

export function ChatAvatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-emerald-700 font-semibold text-white ${
        size === "sm" ? "h-10 w-10 text-sm" : "h-12 w-12 text-base"
      }`}
    >
      {chatInitials(name)}
    </span>
  );
}
