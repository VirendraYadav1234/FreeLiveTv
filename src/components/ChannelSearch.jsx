import { useState, useEffect } from "react";
import { filterChannels, groupChannelsByCategory } from "../utils/m3uParser";
import { getTranslation } from "../utils/translations";
import "../styles/ChannelSearch.css";

export default function ChannelSearch({ channels, onSelectChannel, language }) {
  const [searchTerm, setSearchTerm] = useState("");
  const [filteredChannels, setFilteredChannels] = useState(channels);
  const [groupedChannels, setGroupedChannels] = useState({});
  const [expandedGroups, setExpandedGroups] = useState({});
  const [expandAll, setExpandAll] = useState(false);
  const [filterLanguage, setFilterLanguage] = useState("all");

  useEffect(() => {
    let filtered = filterChannels(channels, searchTerm);

    // Filter by language if selected
    if (filterLanguage !== "all") {
      filtered = filtered.filter((ch) => {
        const langCode = filterLanguage.toLowerCase();
        return (
          ch.group.toLowerCase().includes(langCode) ||
          ch.name.toLowerCase().includes(langCode)
        );
      });
    }

    setFilteredChannels(filtered);
    const grouped = groupChannelsByCategory(filtered);
    setGroupedChannels(grouped);

    // Auto-expand groups when searching
    if (searchTerm.trim()) {
      const newExpandedGroups = {};
      Object.keys(grouped).forEach((group) => {
        newExpandedGroups[group] = true;
      });
      setExpandedGroups(newExpandedGroups);
    }
  }, [searchTerm, channels, filterLanguage]);

  useEffect(() => {
    // Handle expand/collapse all
    if (expandAll) {
      const allGroups = {};
      Object.keys(groupedChannels).forEach((group) => {
        allGroups[group] = true;
      });
      setExpandedGroups(allGroups);
    } else {
      setExpandedGroups({});
    }
  }, [expandAll, groupedChannels]);

  const toggleGroup = (group) => {
    setExpandedGroups((prev) => ({
      ...prev,
      [group]: !prev[group],
    }));
    setExpandAll(false);
  };

  const clearSearch = () => {
    setSearchTerm("");
    setFilterLanguage("all");
    setExpandAll(false);
  };

  // Get unique language/group prefixes from channels
  const getLanguageFilters = () => {
    const langSet = new Set();
    channels.forEach((ch) => {
      const firstPart = ch.group.split("|")[0].trim().toLowerCase();
      langSet.add(firstPart);
    });
    return Array.from(langSet).sort();
  };

  return (
    <div className="channel-search">
      <div className="search-container">
        <div className="search-input-wrapper">
          <input
            type="text"
            placeholder={getTranslation(language, "searchChannels")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="search-input"
            autoComplete="off"
          />
          {searchTerm && (
            <button
              className="clear-search"
              onClick={clearSearch}
              title="Clear search"
            >
              ✕
            </button>
          )}
        </div>
        <div className="filter-language">
          <select
            value={filterLanguage}
            onChange={(e) => setFilterLanguage(e.target.value)}
            className="language-filter-select"
            title={getTranslation(language, "filterByLanguage")}
          >
            <option value="all">
              {getTranslation(language, "allLanguages")}
            </option>
            {getLanguageFilters().map((lang) => (
              <option key={lang} value={lang}>
                {lang.toUpperCase()}
              </option>
            ))}
          </select>
        </div>
        <div className="search-stats">
          <span className="channel-count">
            {filteredChannels.length} / {channels.length} channels
          </span>
          <button
            className={`expand-all-btn ${expandAll ? "active" : ""}`}
            onClick={() => setExpandAll(!expandAll)}
            title={
              expandAll
                ? getTranslation(language, "collapseAll")
                : getTranslation(language, "expandAll")
            }
          >
            {expandAll ? "−" : "+"}
          </button>
        </div>
      </div>

      <div className="channels-list">
        {Object.entries(groupedChannels).map(([group, channelsInGroup]) => (
          <div key={group} className="group-container">
            <div className="group-header" onClick={() => toggleGroup(group)}>
              <span className="group-toggle">
                {expandedGroups[group] ? "▼" : "▶"}
              </span>
              <span className="group-title">{group}</span>
              <span className="group-count">({channelsInGroup.length})</span>
            </div>

            {expandedGroups[group] && (
              <div className="group-channels">
                {channelsInGroup.map((channel, index) => (
                  <div
                    key={index}
                    className="channel-item"
                    onClick={() => onSelectChannel(channel)}
                    title={channel.name}
                  >
                    {channel.logo && (
                      <img
                        src={channel.logo}
                        alt={channel.name}
                        className="channel-logo"
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                    )}
                    <div className="channel-info">
                      <div className="channel-name">{channel.name}</div>
                      <div className="channel-group">{channel.group}</div>
                    </div>
                    <div className="play-button">▶</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}

        {filteredChannels.length === 0 && (
          <div className="no-results">
            <p>No channels found</p>
            <p className="no-results-hint">Try a different search term</p>
          </div>
        )}
      </div>
    </div>
  );
}
