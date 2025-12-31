import { useState, useEffect } from "react";
import ChannelSearch from "./components/ChannelSearch";
import VideoPlayer from "./components/VideoPlayer";
import LanguageSwitcher from "./components/LanguageSwitcher";
import { fetchAndParseM3U } from "./utils/m3uParser";
import { securifyApp } from "./utils/security";
import { getTranslation } from "./utils/translations";
import "./App.css";

function App() {
  const [channels, setChannels] = useState([]);
  const [selectedChannel, setSelectedChannel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [language, setLanguage] = useState(() => {
    return localStorage.getItem("preferredLanguage") || "en";
  });

  // Initialize security on component mount
  useEffect(() => {
    securifyApp();
  }, []);

  useEffect(() => {
    const loadChannels = async () => {
      try {
        setLoading(true);
        setError(null);
        const M3U_URL = "https://iptv-org.github.io/iptv/index.m3u";
        const parsedChannels = await fetchAndParseM3U(M3U_URL);
        setChannels(parsedChannels);
      } catch (err) {
        setError(getTranslation(language, "failedLoad"));
      } finally {
        setLoading(false);
      }
    };

    loadChannels();
  }, [language]);

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="header-title">
            <h1>{getTranslation(language, "appTitle")}</h1>
            <p>{getTranslation(language, "appSubtitle")}</p>
          </div>
          <LanguageSwitcher
            currentLanguage={language}
            onLanguageChange={setLanguage}
          />
        </div>
      </header>

      <div className="app-container">
        {error && (
          <div className="error-message">
            <p>⚠️ {error}</p>
          </div>
        )}

        {loading ? (
          <div className="loading">
            <p>{getTranslation(language, "loadingChannels")}</p>
            <div className="spinner"></div>
          </div>
        ) : (
          <div className="main-content">
            <div className="sidebar">
              <ChannelSearch
                channels={channels}
                onSelectChannel={setSelectedChannel}
                language={language}
              />
            </div>
            <div className="player-section">
              <VideoPlayer channel={selectedChannel} language={language} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
