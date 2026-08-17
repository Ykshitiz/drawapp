import { ReactNode } from "react";

export function IconButton({
  icon,
  onClick,
  activated,
  title,
}: {
  icon: ReactNode;
  onClick: () => void;
  activated: boolean;
  title?: string;
}) {
  return (
    <button
      title={title}
      className={`p-2.5 rounded-xl border transition-all duration-200 cursor-pointer flex items-center justify-center ${
        activated
          ? "bg-indigo-600 border-indigo-500 text-white shadow-lg shadow-indigo-600/20 scale-[1.05]"
          : "bg-zinc-900 border-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-800 hover:border-zinc-700"
      }`}
      onClick={onClick}
    >
      {icon}
    </button>
  );
}
