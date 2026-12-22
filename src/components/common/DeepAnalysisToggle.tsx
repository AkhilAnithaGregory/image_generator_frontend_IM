import React from "react";
import { LuShieldCheck } from "react-icons/lu";

interface DeepAnalysisToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  accentColor?: "blue" | "purple" | "pink" | "amber";
  disabled?: boolean;
}

const ACCENT_CLASSES: Record<string, string> = {
  blue: "bg-blue-600",
  purple: "bg-purple-600",
  pink: "bg-pink-600",
  amber: "bg-amber-500",
};

export const DeepAnalysisToggle: React.FC<DeepAnalysisToggleProps> = ({
  checked,
  onChange,
  accentColor = "blue",
  disabled = false,
}) => {
  return (
    <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LuShieldCheck
            size={15}
            className={checked ? "text-emerald-400" : "text-gray-400"}
          />
          <label
            htmlFor={`deep-analysis-switch-${accentColor}`}
            className="text-xs font-medium text-white cursor-pointer select-none"
          >
            Deep Analysis
          </label>
        </div>

        <button
          id={`deep-analysis-switch-${accentColor}`}
          type="button"
          role="switch"
          aria-checked={checked}
          disabled={disabled}
          onClick={() => onChange(!checked)}
          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border border-white/10 transition-colors duration-200 focus:outline-none disabled:opacity-50 ${
            checked ? ACCENT_CLASSES[accentColor] || "bg-blue-600" : "bg-white/10"
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition duration-200 ${
              checked ? "translate-x-4" : "translate-x-1"
            }`}
          />
        </button>
      </div>
      <p className="text-[10px] text-gray-400 leading-relaxed">
        {checked
          ? "AI-assisted QA, defect/compliance checks & up to 2 repair attempts enabled. Generation will take longer."
          : "Off by default for faster generation. Enable for AI-assisted QA, repair & persistent report."}
      </p>
    </div>
  );
};
