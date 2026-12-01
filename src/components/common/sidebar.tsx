import { useState, useRef, useEffect } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  RiGitRepositoryLine,
  RiSparklingFill,
} from "react-icons/ri";
import { VscGithubProject } from "react-icons/vsc";
import { IoIosNotificationsOutline } from "react-icons/io";
import { MdAccountCircle } from "react-icons/md";
import {
  LuImage,
  LuVideo,
  LuMusic,
  LuShieldAlert,
  LuMic,
} from "react-icons/lu";
import { useAuthStore } from "@/lib/store/authStore";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { PiTreeStructure } from "react-icons/pi";
import { IoLogOutOutline } from "react-icons/io5";
import useInitAuth from "@/lib/context/useInitAuth";

const GENERATION_FEATURES = [
  {
    name: "Image Generation",
    route: "/generate/image",
    icon: LuImage,
    description: "Generate & edit AI images",
    badge: "Image",
  },
  {
    name: "Video Generation",
    route: "/generate/video",
    icon: LuVideo,
    description: "Text-to-video with Omni",
    badge: "Video",
  },
  {
    name: "Music Generation",
    route: "/generate/music",
    icon: LuMusic,
    description: "Compose music with Lyria",
    badge: "Lyria",
  },
  {
    name: "Detect Error",
    route: "/generate/detect-error",
    icon: LuShieldAlert,
    description: "AI visual inspection",
    badge: "Inspect",
  },
  {
    name: "Text to Audio",
    route: "/generate/text-to-audio",
    icon: LuMic,
    description: "Neural speech synthesis",
    badge: "TTS",
  },
];

function Sidebar() {
  useInitAuth();
  const { user, token } = useAuthStore();
  const isLoggedIn = !!token && !!user;
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const hoverTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const isGenerateActive =
    currentPath.startsWith("/generate") || currentPath === "/";

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsGenerateOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMouseEnter = () => {
    if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current);
    setIsGenerateOpen(true);
  };

  const handleMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setIsGenerateOpen(false);
    }, 200);
  };

  const handleLogout = () => {
    useAuthStore.getState().logout();
    localStorage.removeItem("image-storage");
    localStorage.removeItem("project-storage");
    window.location.href = "/";
  };

  const navItem = (to: string, icon: React.ReactNode, label: string) => (
    <li>
      <Tooltip>
        <TooltipTrigger asChild>
          <Link
            to={to}
            aria-label={label}
            className="flex items-center justify-center w-10 h-10 md:w-9 md:h-9 rounded-xl text-gray-400 hover:text-white hover:bg-white/[0.08] transition-all duration-150 active:scale-95"
            activeProps={{
              className:
                "flex items-center justify-center w-10 h-10 md:w-9 md:h-9 rounded-xl text-blue-400 bg-blue-500/10 border border-blue-500/20 shadow-sm",
            }}
          >
            {icon}
          </Link>
        </TooltipTrigger>
        <TooltipContent side="right" className="hidden md:block">
          <p>{label}</p>
        </TooltipContent>
      </Tooltip>
    </li>
  );

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-14 w-full md:fixed md:top-0 md:bottom-0 md:left-0 md:w-14 md:h-screen flex flex-row md:flex-col items-center py-1.5 px-3 md:py-4 md:px-1.5 z-50 border-t md:border-t-0 md:border-r border-white/[0.08] backdrop-blur-xl bg-[#060810]/95">
      {/* Top / Brand (Desktop only) */}
      <div className="hidden md:flex mb-3">
        <Link to="/generate/image" className="hover:scale-105 transition-transform" aria-label="Nexora Home">
          <img src="/logo.png" className="w-8 h-8 opacity-90" alt="Nexora" />
        </Link>
      </div>

      {/* Nav items list */}
      <ul className="flex flex-row md:flex-col items-center justify-around md:justify-start w-full md:w-auto md:space-y-1.5">
        {/* Multi-Modal Generation Menu with Submenu */}
        <li
          className="relative"
          ref={dropdownRef}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => setIsGenerateOpen((prev) => !prev)}
                aria-label="Generate AI"
                aria-expanded={isGenerateOpen}
                className={`flex items-center justify-center w-10 h-10 md:w-9 md:h-9 rounded-xl transition-all duration-150 active:scale-95 cursor-pointer ${
                  isGenerateActive
                    ? "text-blue-400 bg-blue-500/10 border border-blue-500/20 shadow-sm"
                    : "text-gray-400 hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                <RiSparklingFill size={19} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" className="hidden md:block">
              <p>AI Generation Features</p>
            </TooltipContent>
          </Tooltip>

          {/* Submenu Dropdown */}
          {isGenerateOpen && (
            <div
              className="absolute left-0 bottom-14 md:bottom-auto md:top-0 md:left-12 w-64 p-2 rounded-2xl bg-[#0b0e17]/98 border border-white/10 shadow-2xl backdrop-blur-2xl z-50 animate-in fade-in zoom-in-95 duration-150"
              onMouseEnter={handleMouseEnter}
              onMouseLeave={handleMouseLeave}
            >
              <div className="px-3 py-1.5 text-[10px] font-semibold tracking-wider text-gray-400 uppercase border-b border-white/5 mb-1.5">
                AI Generation Modalities
              </div>
              <div className="space-y-1">
                {GENERATION_FEATURES.map((feature) => {
                  const Icon = feature.icon;
                  const isActive = currentPath === feature.route;

                  return (
                    <Link
                      key={feature.route}
                      to={feature.route}
                      onClick={() => setIsGenerateOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all ${
                        isActive
                          ? "bg-blue-500/15 text-blue-300 border border-blue-500/30"
                          : "text-gray-300 hover:text-white hover:bg-white/[0.06]"
                      }`}
                    >
                      <div
                        className={`p-2 rounded-lg ${
                          isActive
                            ? "bg-blue-500/20 text-blue-400"
                            : "bg-white/5 text-gray-400"
                        }`}
                      >
                        <Icon size={16} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-semibold truncate flex items-center justify-between">
                          <span>{feature.name}</span>
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/5 text-gray-400 font-mono">
                            {feature.badge}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-400 truncate">
                          {feature.description}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </li>

        {navItem("/public_repositories", <RiGitRepositoryLine size={19} />, "Public Repositories")}
        {!!isLoggedIn && navItem("/project", <VscGithubProject size={18} />, "Projects")}
        {!!isLoggedIn && navItem("/notification", <IoIosNotificationsOutline size={20} />, "Notifications")}
        {!!isLoggedIn && navItem("/version_tree", <PiTreeStructure size={18} />, "Version Tree")}

        {/* Mobile auth button integrated in bottom row */}
        <li className="md:hidden mt-auto">
          {!isLoggedIn ? (
            <Link
              to="/auth/login"
              aria-label="Login"
              className="flex items-center justify-center w-10 h-10 rounded-xl text-gray-400 hover:text-white"
            >
              <MdAccountCircle size={20} />
            </Link>
          ) : (
            <button
              onClick={handleLogout}
              aria-label="Logout"
              className="flex items-center justify-center w-10 h-10 rounded-xl text-gray-400 hover:text-red-400 active:scale-95 cursor-pointer"
            >
              <IoLogOutOutline size={20} />
            </button>
          )}
        </li>
      </ul>

      {/* Desktop bottom auth section */}
      <div className="hidden md:flex flex-col items-center mt-auto">
        {!isLoggedIn ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/auth/login"
                aria-label="Login"
                className="flex items-center justify-center w-9 h-9 rounded-xl text-gray-500 hover:text-white hover:bg-white/[0.06] transition-all duration-150"
              >
                <MdAccountCircle size={19} />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Login</p>
            </TooltipContent>
          </Tooltip>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={handleLogout}
                aria-label="Logout"
                className="flex items-center justify-center w-9 h-9 rounded-xl text-gray-500 hover:text-red-400 hover:bg-red-500/10 transition-all duration-150 cursor-pointer"
              >
                <IoLogOutOutline size={19} />
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <p>Logout</p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </nav>
  );
}

export default Sidebar;
