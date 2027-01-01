// Warm Minimal Software Engineer — shared Admin form & button class tokens
// Matches public palette: canvas #f6f2ea, surface #fbf9f5, recessed #efe9dd, border #e2dacb / #dfd6c5

export const inputCls =
  "w-full rounded-xl border border-[#dfd6c5] bg-[#f6f2ea] px-4 py-2.5 text-sm text-stone-900 placeholder-stone-400 outline-none transition-all focus:border-stone-500 focus:bg-[#fbf9f5] focus:ring-2 focus:ring-amber-900/10";

export const selectCls =
  "w-full rounded-xl border border-[#dfd6c5] bg-[#f6f2ea] px-4 py-2.5 text-sm text-stone-800 outline-none transition-all focus:border-stone-500 focus:bg-[#fbf9f5] focus:ring-2 focus:ring-amber-900/10";

export const textareaCls = `${inputCls} resize-none`;

export const labelCls = "mb-1.5 block text-xs font-medium text-stone-600";

export const primaryBtnCls =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-stone-900 px-5 py-2.5 text-sm font-medium text-[#f6f2ea] shadow-sm transition-all duration-200 hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-50";

export const secondaryBtnCls =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-[#dfd6c5] bg-[#fbf9f5] px-4 py-2.5 text-sm font-medium text-stone-700 transition-all duration-200 hover:border-stone-400 hover:text-stone-900 disabled:cursor-not-allowed disabled:opacity-50";

export const dangerBtnCls =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50";

export const cardCls =
  "rounded-2xl border border-[#e2dacb] bg-[#fbf9f5] shadow-[0_1px_2px_rgba(28,25,23,0.03)]";
