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
  LuLanguages,
} from "react-icons/lu";

export const AustriaComplianceBanner: React.FC = () => {
  const [hasConsented, setHasConsented] = useState<boolean>(true);
  const [showDetails, setShowDetails] = useState<boolean>(false);
  const [lang, setLang] = useState<"en" | "de">("en");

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

  const isDe = lang === "de";

  return (
    <>
      {/* Floating Re-open pill in bottom corner when banner is closed */}
      {hasConsented && (
        <button
          type="button"
          onClick={handleReopen}
          className="fixed bottom-3 right-3 z-40 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#0d111a]/90 hover:bg-[#151c2c] border border-white/10 text-[10px] text-gray-400 hover:text-white shadow-xl backdrop-blur-md transition-all cursor-pointer group print-hide"
          title={
            isDe
              ? "Österreich Datenschutz & Sicherheitsmaßnahmen (TKG 2021 / DSGVO / EU AI Act)"
              : "Austria & EU Privacy & Security Compliance (TKG 2021 / GDPR / EU AI Act)"
          }
        >
          <span className="text-xs">🇦🇹</span>
          <LuShieldCheck className="w-3 h-3 text-emerald-400 group-hover:scale-110 transition-transform" />
          <span className="font-mono text-[9px] uppercase tracking-wider text-gray-400 group-hover:text-gray-200">
            TKG &amp; AI Act
          </span>
        </button>
      )}

      {/* Main Cookie & Security Banner */}
      {!hasConsented && (
        <div className="fixed bottom-0 inset-x-0 z-50 p-3 sm:p-4 bg-[#0a0d14]/98 border-t border-emerald-500/30 backdrop-blur-2xl shadow-2xl animate-in slide-in-from-bottom duration-300 print-hide">
          <div className="max-w-6xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-2xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shrink-0 mt-0.5">
                <LuShieldCheck size={20} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white tracking-wide">
                    {isDe
                      ? "Sicherheitsmaßnahmen & Datenschutz (Österreich & EU)"
                      : "Security & Privacy Compliance (Austria & EU)"}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono font-medium border border-emerald-500/30">
                    {isDe
                      ? "🇦🇹 TKG 2021 § 165 · DSGVO · EU AI Act"
                      : "🇦🇹 TKG 2021 § 165 · GDPR · EU AI Act"}
                  </span>
                </div>
                <p className="text-xs text-gray-300 max-w-3xl leading-relaxed">
                  {isDe ? (
                    <>
                      Gemäß dem österreichischen Telekommunikationsgesetz (<strong>TKG 2021 § 165</strong>), der <strong>EU-DSGVO</strong> und dem <strong>EU AI Act (Art. 50)</strong> informieren wir Sie: Wir verwenden ausschließlich technisch notwendige Session-Speicher und <strong>keine Drittanbieter-Werbe-Cookies</strong>. Alle AI-Generierungen und Fehleranalysen erfolgen über TLS 1.3-verschlüsselte Schnittstellen.
                    </>
                  ) : (
                    <>
                      In accordance with the Austrian Telecommunications Act (<strong>TKG 2021 § 165</strong>), <strong>EU GDPR</strong>, and the <strong>EU AI Act (Art. 50)</strong>: We only use strictly necessary local/session storage for authentication and project state, with <strong>zero third-party advertising cookies</strong>. All AI generations and defect inspections run over TLS 1.3 encrypted endpoints.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-end md:self-center shrink-0 flex-wrap">
              <button
                type="button"
                onClick={() => setLang(isDe ? "en" : "de")}
                className="px-2.5 py-2 rounded-xl text-xs font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer flex items-center gap-1"
              >
                <LuLanguages size={14} />
                <span>{isDe ? "EN" : "DE"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDetails(true)}
                className="px-3 py-2 rounded-xl text-xs font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
              >
                {isDe ? "Details anzeigen" : "View Details"}
              </button>
              <button
                type="button"
                onClick={handleAcceptEssential}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-gray-200 bg-white/10 hover:bg-white/15 border border-white/15 transition-colors cursor-pointer"
              >
                {isDe ? "Nur notwendige" : "Essential Only"}
              </button>
              <button
                type="button"
                onClick={handleAcceptAll}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-black bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 shadow-lg shadow-emerald-500/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <LuCheck size={14} />
                <span>{isDe ? "Akzeptieren & Fortfahren" : "Accept & Continue"}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Security & Legal Modal */}
      {showDetails && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto print-hide">
          <div className="relative w-full max-w-2xl bg-[#0c101a] border border-white/10 rounded-3xl shadow-2xl overflow-hidden my-6">
            <div className="p-5 border-b border-white/10 flex items-center justify-between bg-gradient-to-r from-emerald-950/40 to-transparent">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <LuShieldCheck size={20} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {isDe
                      ? "Sicherheitsarchitektur & Rechtskonformität (Österreich)"
                      : "Security Architecture & Legal Compliance (Austria)"}
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    {isDe
                      ? "Österreichisches TKG 2021, EU-DSGVO und Verordnung (EU) 2024/1689 (EU AI Act)"
                      : "Austrian TKG 2021, EU GDPR, and Regulation (EU) 2024/1689 (EU AI Act)"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setLang(isDe ? "en" : "de")}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium text-emerald-300 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 transition-colors cursor-pointer flex items-center gap-1"
                >
                  <LuLanguages size={13} />
                  <span>{isDe ? "Switch to English" : "Auf Deutsch wechseln"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowDetails(false)}
                  className="text-gray-400 hover:text-white p-1 rounded-lg transition-colors cursor-pointer"
                >
                  <LuX size={18} />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto custom-scrollbar text-xs text-gray-300 leading-relaxed">
              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-emerald-400 font-semibold text-xs">
                  <LuCookie size={16} />
                  <span>
                    {isDe
                      ? "1. Speicherung & Cookies nach § 165 Abs. 3 TKG 2021"
                      : "1. Storage & Cookies under § 165 (3) TKG 2021"}
                  </span>
                </div>
                <p>
                  {isDe ? (
                    <>
                      Auf dieser Plattform werden <strong>keine Werbe- oder Tracking-Cookies Dritter</strong> eingesetzt. Wir verwenden ausschließlich technisch unbedingt erforderliche Speicherungen (LocalStorage / Session Storage):
                    </>
                  ) : (
                    <>
                      This platform uses <strong>no third-party advertising or tracking cookies</strong>. We only use strictly necessary browser storage (LocalStorage / Session Storage) required for core functionality:
                    </>
                  )}
                </p>
                <ul className="list-disc list-inside space-y-1 text-gray-400 pl-1">
                  <li>
                    <strong>{isDe ? "Authentifizierungs-Token:" : "Authentication Token:"}</strong>{" "}
                    {isDe ? "Zur Absicherung Ihrer Benutzer-Session." : "Secures your authenticated user session."}
                  </li>
                  <li>
                    <strong>{isDe ? "Projekt- & Version-Storage:" : "Project & Version Storage:"}</strong>{" "}
                    {isDe
                      ? "Speicherung Ihrer lokalen Arbeitsstände, Verzweigungen (Branches) und Prompt-Historie."
                      : "Stores local workspace drafts, branches, and prompt history."}
                  </li>
                  <li>
                    <strong>{isDe ? "Modellkonfigurationen:" : "Model Configurations:"}</strong>{" "}
                    {isDe
                      ? "Lokale Auswahl Ihrer bevorzugten AI-Modelle (Gemini, Lyria, Omni)."
                      : "Remembers your selected AI models (Gemini, Lyria, Omni)."}
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-blue-400 font-semibold text-xs">
                  <LuLock size={16} />
                  <span>
                    {isDe
                      ? "2. Technische & organisatorische Sicherheitsmaßnahmen (Art. 32 DSGVO)"
                      : "2. Technical & Organizational Security Measures (Art. 32 GDPR)"}
                  </span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-gray-400 pl-1">
                  <li>
                    <strong>{isDe ? "TLS 1.3 Transportverschlüsselung:" : "TLS 1.3 Transport Encryption:"}</strong>{" "}
                    {isDe
                      ? "Sämtliche Datenübertragungen zwischen Browser und Backend sind kryptografisch geschützt."
                      : "All data transfers between your browser and backend are cryptographically encrypted."}
                  </li>
                  <li>
                    <strong>{isDe ? "Isolierte Projekt-Speicherung:" : "Isolated Project Storage:"}</strong>{" "}
                    {isDe
                      ? "Generierte Artefakte werden mandantensicher mit restriktiven Zugriffsbeschränkungen gespeichert."
                      : "Generated media artifacts are stored with tenant-isolated access controls."}
                  </li>
                  <li>
                    <strong>{isDe ? "Kein Profiling:" : "No Profiling:"}</strong>{" "}
                    {isDe
                      ? "Ihre Prompts und Eingaben werden nicht für automatisierte Verhaltensprofile oder Verkäufe an Dritte verwendet."
                      : "Your prompts and inputs are never used for behavioral profiling or sold to third parties."}
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-purple-400 font-semibold text-xs">
                  <LuCpu size={16} />
                  <span>
                    {isDe
                      ? "3. Transparenz nach Art. 50 EU AI Act (Verordnung (EU) 2024/1689)"
                      : "3. Transparency under Art. 50 EU AI Act (Regulation (EU) 2024/1689)"}
                  </span>
                </div>
                <p>
                  {isDe ? (
                    <>
                      Sämtliche auf dieser Plattform erzeugten Bilder, Videos und Audioaufnahmen sind <strong>synthetische, durch Künstliche Intelligenz generierte Medien</strong>. Die Funktion &quot;Detect Error&quot; bietet eine computergestützte visuelle Voranalyse zur Qualitätskontrolle; kritische Sicherheitsentscheidungen müssen durch qualifiziertes Fachpersonal verifiziert werden.
                    </>
                  ) : (
                    <>
                      All images, videos, and audio generated on this platform are <strong>synthetic AI-generated media</strong>. The &quot;Detect Error&quot; feature provides AI-assisted visual pre-analysis for quality control; critical safety decisions must be verified by qualified personnel.
                    </>
                  )}
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-2">
                <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs">
                  <LuFileText size={16} />
                  <span>
                    {isDe
                      ? "4. Ihre Rechte nach DSGVO & Österreichischem DSG"
                      : "4. Your Rights under GDPR & Austrian Data Protection Act (DSG)"}
                  </span>
                </div>
                <p>
                  {isDe
                    ? "Sie haben das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung (Art. 18) sowie Datenübertragbarkeit (Art. 20). Sie können jedes Projekt, Bild oder Video jederzeit unwiderruflich löschen."
                    : "You have the right to access (Art. 15), rectification (Art. 16), erasure (Art. 17), restriction (Art. 18), and data portability (Art. 20). You can permanently delete any project, image, or video at any time."}
                </p>
                <p className="text-[11px] text-gray-500 pt-1">
                  {isDe
                    ? "Zuständige Aufsichtsbehörde in Österreich: Österreichische Datenschutzbehörde (DSB), Barichgasse 40-42, 1030 Wien, E-Mail: dsb@dsb.gv.at."
                    : "Supervisory Authority in Austria: Austrian Data Protection Authority (DSB), Barichgasse 40-42, 1030 Vienna, Email: dsb@dsb.gv.at."}
                </p>
              </div>
            </div>

            <div className="p-4 border-t border-white/10 bg-white/[0.02] flex items-center justify-between">
              <span className="text-[11px] text-gray-500 flex items-center gap-1">
                <LuInfo size={12} />
                {isDe
                  ? "Status: DSGVO- & TKG-konform für Österreich"
                  : "Status: GDPR & TKG compliant for Austria"}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAcceptEssential}
                  className="px-3 py-1.5 rounded-xl text-xs font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
                >
                  {isDe ? "Nur notwendige" : "Essential Only"}
                </button>
                <button
                  type="button"
                  onClick={handleAcceptAll}
                  className="px-4 py-1.5 rounded-xl text-xs font-semibold text-black bg-emerald-400 hover:bg-emerald-300 shadow-md transition-colors cursor-pointer"
                >
                  {isDe ? "Einverstanden" : "Agree & Close"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
