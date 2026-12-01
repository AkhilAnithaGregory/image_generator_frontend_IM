import React from "react";
import { useQuery } from "@tanstack/react-query";
import * as api from "@/lib/api";
import { FALLBACK_MODELS, type ModelMetadata } from "@/lib/models/registry";
import { LuSparkles, LuZap, LuShieldCheck } from "react-icons/lu";

interface ModelSelectorProps {
  category: "image" | "video" | "music" | "text-to-audio" | "reasoning";
  value: string;
  onChange: (modelId: string, model: ModelMetadata) => void;
  className?: string;
}

export const ModelSelector: React.FC<ModelSelectorProps> = ({
  category,
  value,
  onChange,
  className = "",
}) => {
  const { data: serverModels = [] } = useQuery({
    queryKey: ["models", category],
    queryFn: async () => {
      try {
        const res = await api.getModels(category);
        return res.models || [];
      } catch {
        return [];
      }
    },
    staleTime: 60000,
  });

  const availableModels: ModelMetadata[] =
    serverModels.length > 0 ? serverModels : FALLBACK_MODELS[category] || [];

  const selectedModel =
    availableModels.find((m) => m.id === value) || availableModels[0];

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex items-center justify-between">
        <label
          htmlFor={`model-select-${category}`}
          className="text-[11px] font-semibold tracking-wider text-gray-400 uppercase flex items-center gap-1.5"
        >
          <LuSparkles className="w-3 h-3 text-blue-400" />
          AI Model
        </label>
        {selectedModel?.badge && (
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${
              selectedModel.badge === "Recommended" || selectedModel.badge === "Pro"
                ? "bg-blue-500/10 border-blue-500/30 text-blue-400"
                : selectedModel.badge === "Preview" || selectedModel.badge === "Experimental"
                ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                : "bg-gray-500/10 border-gray-500/30 text-gray-300"
            }`}
          >
            {selectedModel.badge}
          </span>
        )}
      </div>

      <div className="relative">
        <select
          id={`model-select-${category}`}
          value={value || selectedModel?.id || ""}
          onChange={(e) => {
            const found = availableModels.find((m) => m.id === e.target.value);
            if (found) onChange(found.id, found);
          }}
          className="w-full p-2.5 bg-[#0a0d14] border border-white/10 hover:border-white/20 rounded-xl text-white text-sm outline-none focus:border-blue-500/50 transition-all cursor-pointer shadow-inner"
        >
          {availableModels.map((m) => (
            <option key={m.id} value={m.id} className="bg-[#0f1219] py-1 text-white">
              {m.displayName} {m.badge ? `(${m.badge})` : ""}
            </option>
          ))}
        </select>
      </div>

      {selectedModel && (
        <div className="p-2.5 bg-white/2 border border-white/5 rounded-lg text-xs space-y-1.5">
          <p className="text-gray-400 line-clamp-2 leading-relaxed">
            {selectedModel.description}
          </p>
          <div className="flex items-center gap-3 pt-1 text-[11px] text-gray-400 border-t border-white/5">
            <span className="flex items-center gap-1">
              <LuZap className="w-3 h-3 text-amber-400" />
              {selectedModel.speed}
            </span>
            <span className="flex items-center gap-1">
              <LuShieldCheck className="w-3 h-3 text-emerald-400" />
              {selectedModel.quality}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

