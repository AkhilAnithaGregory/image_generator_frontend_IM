import React, { useState, useEffect } from "react";
import {
  LuShieldCheck,
  LuCookie,
  LuLock,
  LuCpu,
  LuFileText,
  LuX,
  LuCheck,
  LuInfo,
} from "react-icons/lu";

export const AustriaComplianceBanner: React.FC = () => {
  const [hasConsented, setHasConsented] = useState<boolean>(true);
  const [showDetails, setShowDetails] = useState<boolean>(false);

  useEffect(() => {
    const saved = localStorage.getItem("austria-tkg-compliance-consent");
    if (!saved) {
      setHasConsented(false);
    }
  }, []);

  const handleAcceptAll = () => {
    localStorage.setItem("austria-tkg-compliance-consent", "all");
    setHasConsented(true);
    setShowDetails(false);
  };

  const handleAcceptEssential = () => {
    localStorage.setItem("austria-tkg-compliance-consent", "essential");
    setHasConsented(true);
    setShowDetails(false);
  };

  const handleReopen = () => {
    setShowDetails(true);
  };

  return (
    <>
      {/* Floating Re-open pill in bottom corner when banner is closed */}
      {hasConsented && (
        <button
          type="button"
          onClick={handleReopen}
          className="fixed bottom-3 right-3 z-40 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#0d111a]/90 hover:bg-[#151c2c] border border-white/10 text-[10px] text-gray-400 hover:text-white shadow-xl backdrop-blur-md transition-all cursor-pointer group"
          title="🇦🇹 Österreich Datenschutz & Sicherheitsmaßnahmen (TKG 2021 / DSGVO / EU AI Act)"
        >
          <span className="text-xs">🇦🇹</span>
          <LuShieldCheck className="w-3 h-3 text-emerald-400 group-hover:scale-110 transition-transform" />
          <span className="font-mono text-[9px] uppercase tracking-wider text-gray-400 group-hover:text-gray-200">
            TKG &amp; AI Act
          </span>
        </button>
      )}

      {/* Main Cookie & Security Banner for Austrian / EU Visitors */}
      {!hasConsented && (
        <div className="fixed bottom-0 inset-x-0 z-50 p-3 sm:p-4 bg-[#0a0d14]/98 border-t border-emerald-500/30 backdrop-blur-2xl shadow-2xl animate-in slide-in-from-bottom duration-300">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Left Info */}
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0 mt-0.5">
                <LuShieldCheck size={20} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white tracking-wide">
                    Sicherheitsmaßnahmen &amp; Datenschutz (Österreich &amp; EU)
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-medium border border-emerald-500/30">
                    🇦🇹 TKG 2021 § 165 · DSGVO · EU AI Act
                  </span>
                </div>
                <p className="text-xs text-gray-300 max-w-3xl leading-relaxed">
                  Gemäß dem österreichischen Telekommunikationsgesetz (<strong>TKG 2021 § 165</strong>), der <strong>EU-DSGVO</strong> und dem <strong>EU AI Act (Art. 50)</strong> informieren wir Sie über unsere Sicherheitsvorkehrungen: Wir verwenden ausschließlich technisch notwendige Session-Speicher (Zustand, Authentifizierung, Versionsbäume) und <strong>keine Drittanbieter-Werbe-Cookies</strong>. Alle AI-Generierungen und Fehleranalysen erfolgen über TLS 1.3-verschlüsselte Schnittstellen.
                </p>
              </div>
            </div>

            {/* Right Action Buttons */}
            <div className="flex items-center gap-2 self-end md:self-center shrink-0">
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className="px-3 py-2 rounded-xl text-xs font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
              >
                Details anzeigen
              </button>
              <button
                type="button"
                onClick={handleAcceptEssential}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-gray-200 bg-white/10 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
              >
                Nur notwendige
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-black bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <LuCheck size={14} />
                <span>Akzeptieren &amp; Fortfahren</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Comprehensive Austrian Security & Legal Modal */}
      {showDetails && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="relative w-full max-w-2xl bg-[#0c101a] border border-white/10 rounded-3xl shadow-2xl overflow-hidden my-6">
            {/* Header */}
            <div className="p-5 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-emerald-950/40 to-transparent">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <LuShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Sicherheitsarchitektur &amp; Rechtskonformität (Österreich)
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Österreichisches TKG 2021, EU-DSGVO und Verordnung (EU) 2024/1689 (EU AI Act)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
              >
                <LuX size={18} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar text-xs text-gray-300 leading-relaxed">
              {/* 1. TKG 2021 & Cookies */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
                  <LuCookie size={16} />
                  <span>1. Speicherung &amp; Cookies nach § 165 Abs. 3 TKG 2021</span>
                </div>
                <p>
                  Auf dieser Plattform werden <strong>keine Werbe- oder Tracking-Cookies Dritter</strong> eingesetzt. Wir verwenden ausschließlich technisch unbedingt erforderliche Speicherungen (HTML5 LocalStorage / Session Storage) zur Gewährleistung der Funktionalität:
                </p>
                <ul className="list-disc list-inside space-y-1 text-gray-400 pl-1">
                  <li><strong>Authentifizierungs-Token:</strong> Zur Absicherung Ihrer Benutzer-Session.</li>
                  <li><strong>Projekt- &amp; Version-Storage:</strong> Speicherung Ihrer lokalen Arbeitsstände, Verzweigungen (Branches) und Prompt-Historie.</li>
                  <li><strong>Modellkonfigurationen:</strong> Lokale Auswahl Ihrer bevorzugten AI-Modelle (Gemini, Lyria, Omni).</li>
                </ul>
              </div>

              {/* 2. End-to-End Transportverschlüsselung & Datensicherheit */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-blue-400 font-semibold text-xs">
                  <LuLock size={16} />
                  <span>2. Technische &amp; organisatorische Sicherheitsmaßnahmen (Art. 32 DSGVO)</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-gray-400 pl-1">
                  <li><strong>TLS 1.3 Transportverschlüsselung:</strong> Sämtliche Datenübertragungen zwischen Ihrem Browser und unserem Backend sind nach aktuellen Standards kryptografisch geschützt.</li>
                  <li><strong>Isolierte Projekt-Speicherung:</strong> Generierte Artefakte (Bilder, Videos, Audiospuren) werden mandantensicher in geschützten Cloud-Instanzen mit restriktiven Zugriffsbeschränkungen gespeichert.</li>
                  <li><strong>Kein Profiling:</strong> Ihre Prompts und Eingaben werden nicht für automatisierte Verhaltensprofile oder Weiterverkäufe an Dritte verwendet.</li>
                </ul>
              </div>

              {/* 3. EU AI Act Transparenzhinweis */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-purple-400 font-semibold text-xs">
                  <LuCpu size={16} />
                  <span>3. Transparenz nach Art. 50 EU AI Act (Verordnung (EU) 2024/1689)</span>
                </div>
                <p>
                  Sämtliche auf dieser Plattform erzeugten Bilder, Videos und Audioaufnahmen sind <strong>synthetische, durch Künstliche Intelligenz generierte Medien</strong> (Foundation Models von Google DeepMind, Lyria und Omni). Die Funktion &quot;Detect Error&quot; bietet eine computergestützte visuelle Voranalyse zur Qualitätskontrolle; kritische Sicherheitsentscheidungen müssen durch qualifiziertes Fachpersonal verifiziert werden.
                </p>
              </div>

              {/* 4. Ihre Rechte als betroffene Person */}
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs">
                  <LuFileText size={16} />
                  <span>4. Ihre Rechte nach DSGVO &amp; Österreichischem DSG</span>
                </div>
                <p>
                  Sie haben das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17 - Recht auf Vergessenwerden), Einschränkung der Verarbeitung (Art. 18) sowie Datenübertragbarkeit (Art. 20). Sie können jedes Projekt, Bild oder Video jederzeit eigenständig über die Benutzeroberfläche unwiderruflich löschen.
                </p>
                <p className="text-[11px] text-gray-500 pt-1">
                  Zuständige Aufsichtsbehörde in Österreich: <strong>Österreichische Datenschutzbehörde (DSB)</strong>, Barichgasse 40-42, 1030 Wien, E-Mail: dsb@dsb.gv.at.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between">
              <span className="text-[11px] text-gray-500 flex items-center gap-1">
                <LuInfo size={12} />
                Status: DSGVO- &amp; TKG-konform für Österreich
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAcceptEssential}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                >
                  Nur notwendige
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="px-4 py-1.5 rounded-xl text-xs font-semibold text-black bg-emerald-400 hover:bg-emerald-300 shadow-md transition-colors cursor-pointer"
                >
                  Einverstanden
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

