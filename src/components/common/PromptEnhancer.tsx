import React, { useState } from "react";
import * as api from "@/lib/api";
import { LuSparkles, LuUndo2, LuLoader } from "react-icons/lu";
import { toast } from "sonner";

interface PromptEnhancerProps {
  prompt: string;
  onEnhanced: (newPrompt: string) => void;
  modality: "image" | "video" | "music" | "text-to-audio";
  style?: string;
  className?: string;
}

export const PromptEnhancer: React.FC<PromptEnhancerProps> = ({
  prompt,
  onEnhanced,
  modality,
  style = "",
  className = "",
}) => {
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [previousPrompt, setPreviousPrompt] = useState<string | null>(null);

  const handleEnhance = async () => {
    if (!prompt || !prompt.trim()) {
      toast.error("Please enter a prompt first before enhancing");
      return;
    }

    try {
      setIsEnhancing(true);
      setPreviousPrompt(prompt);
      const res = await api.enhancePrompt({
        prompt,
        modality,
        style,
      });

      if (res.enhancedPrompt) {
        onEnhanced(res.enhancedPrompt);
        toast.success("Prompt enhanced with Gemini reasoning!");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to enhance prompt";
      toast.error(message);
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleRevert = () => {
    if (previousPrompt) {
      onEnhanced(previousPrompt);
      setPreviousPrompt(null);
      toast.info("Prompt reverted to original");
    }
  };

  return (
    <div className={`flex items-center gap-1.5 ${className}`}>
      <button
        type="button"
        onClick={handleEnhance}
        disabled={isEnhancing || !prompt?.trim()}
        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg bg-gradient-to-r from-blue-600/20 to-purple-600/20 hover:from-blue-600/30 hover:to-purple-600/30 text-blue-300 border border-blue-500/30 transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        title="Automatically improve prompt structure and details"
      >
        {isEnhancing ? (
          <>
            <LuLoader className="w-3.5 h-3.5 animate-spin text-blue-400" />
            <span>Refining...</span>
          </>
        ) : (
          <>
            <LuSparkles className="w-3.5 h-3.5 text-blue-400" />
            <span>AI Enhance</span>
          </>
        )}
      </button>

      {previousPrompt && (
        <button
          type="button"
          onClick={handleRevert}
          className="inline-flex items-center gap-1 px-2 py-1 text-xs text-gray-400 hover:text-white bg-white/5 hover:bg-white/10 rounded-lg border border-white/10 transition-colors"
          title="Revert back to your previous prompt"
        >
          <LuUndo2 className="w-3 h-3" />
          <span>Undo</span>
        </button>
      )}
    </div>
  );
};
