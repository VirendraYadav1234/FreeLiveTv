import axios from "axios";

export const parseM3U = (content) => {
  const lines = content.split("\n");
  const channels = [];
  let currentChannel = null;

  for (const line of lines) {
    const trimmedLine = line.trim();

    if (trimmedLine.startsWith("#EXTINF:")) {
      // Parse channel info line
      const match = trimmedLine.match(/#EXTINF:.*,\s*(.+)/);
      const name = match ? match[1].trim() : "Unknown Channel";

      // Extract logo and group from extended info
      const logoMatch = trimmedLine.match(/tvg-logo="([^"]+)"/);
      const groupMatch = trimmedLine.match(/group-title="([^"]+)"/);

      currentChannel = {
        name,
        logo: logoMatch ? logoMatch[1] : "",
        group: groupMatch ? groupMatch[1] : "Uncategorized",
        url: "",
        searchKey: (name + (groupMatch ? groupMatch[1] : "")).toLowerCase(),
      };
    } else if (trimmedLine && !trimmedLine.startsWith("#") && currentChannel) {
      // This is the stream URL
      currentChannel.url = trimmedLine;
      if (currentChannel.url) {
        channels.push(currentChannel);
      }
      currentChannel = null;
    }
  }

  return channels;
};

export const fetchAndParseM3U = async (url) => {
  try {
    const response = await axios.get(url);
    return parseM3U(response.data);
  } catch (error) {
    console.error("Error fetching M3U file:", error);
    throw error;
  }
};

export const filterChannels = (channels, searchTerm) => {
  if (!searchTerm || searchTerm.trim() === "") return channels;

  const term = searchTerm.toLowerCase().trim();
  const words = term.split(/\s+/); // Split into words for better matching

  return channels.filter((channel) => {
    const channelName = channel.name.toLowerCase();
    const channelGroup = channel.group.toLowerCase();
    const searchKey = channel.searchKey;

    // Check if all words match
    return words.every(
      (word) =>
        channelName.includes(word) ||
        channelGroup.includes(word) ||
        searchKey.includes(word)
    );
  });
};

export const groupChannelsByCategory = (channels) => {
  // Sort channels by group name
  const grouped = channels.reduce((acc, channel) => {
    const group = channel.group || "Uncategorized";
    if (!acc[group]) {
      acc[group] = [];
    }
    acc[group].push(channel);
    return acc;
  }, {});

  // Sort groups alphabetically and channels within groups by name
  const sorted = {};
  Object.keys(grouped)
    .sort()
    .forEach((group) => {
      sorted[group] = grouped[group].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    });

  return sorted;
};
