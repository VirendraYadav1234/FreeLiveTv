import { useState, useEffect } from "react";
import { translations, getTranslation } from "../utils/translations";
import "../styles/LanguageSwitcher.css";

export default function LanguageSwitcher({
  currentLanguage,
  onLanguageChange,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const languages = [
    { code: "en", name: "English", flag: "🇬🇧" },
    { code: "es", name: "Español", flag: "🇪🇸" },
    { code: "fr", name: "Français", flag: "🇫🇷" },
    { code: "de", name: "Deutsch", flag: "🇩🇪" },
    { code: "pt", name: "Português", flag: "🇵🇹" },
    { code: "ar", name: "العربية", flag: "🇸🇦" },
  ];

  const currentLangName = languages.find((l) => l.code === currentLanguage);

  const handleLanguageSelect = (langCode) => {
    onLanguageChange(langCode);
    localStorage.setItem("preferredLanguage", langCode);
    setIsOpen(false);
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".language-switcher")) {
        setIsOpen(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  return (
    <div className="language-switcher">
      <button
        className="language-toggle"
        onClick={() => setIsOpen(!isOpen)}
        title={getTranslation(currentLanguage, "selectLanguage")}
      >
        <span className="flag">{currentLangName?.flag}</span>
        <span className="lang-code">{currentLanguage.toUpperCase()}</span>
        <span className="chevron">▼</span>
      </button>

      {isOpen && (
        <div className="language-dropdown">
          {languages.map((lang) => (
            <button
              key={lang.code}
              className={`language-option ${
                lang.code === currentLanguage ? "active" : ""
              }`}
              onClick={() => handleLanguageSelect(lang.code)}
            >
              <span className="flag">{lang.flag}</span>
              <span className="name">{lang.name}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
