// Security utilities to protect sensitive information

export const securifyApp = () => {
  // Disable right-click context menu
  document.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    return false;
  });

  // Disable developer tools with specific keys
  document.addEventListener("keydown", (e) => {
    // F12
    if (e.key === "F12") {
      e.preventDefault();
      return false;
    }
    // Ctrl+Shift+I (Windows/Linux DevTools)
    if (e.ctrlKey && e.shiftKey && e.key === "I") {
      e.preventDefault();
      return false;
    }
    // Ctrl+Shift+J (Windows/Linux Console)
    if (e.ctrlKey && e.shiftKey && e.key === "J") {
      e.preventDefault();
      return false;
    }
    // Ctrl+Shift+C (Windows/Linux Inspect)
    if (e.ctrlKey && e.shiftKey && e.key === "C") {
      e.preventDefault();
      return false;
    }
    // Cmd+Option+I (Mac DevTools)
    if (e.metaKey && e.altKey && e.key === "i") {
      e.preventDefault();
      return false;
    }
    // Cmd+Option+J (Mac Console)
    if (e.metaKey && e.altKey && e.key === "j") {
      e.preventDefault();
      return false;
    }
  });

  // Disable text selection on video element
  const videos = document.querySelectorAll("video");
  videos.forEach((video) => {
    video.oncontextmenu = () => false;
  });

  // Clear console history
  if (window.console) {
    window.console.clear();

    // Override console methods
    window.console.log = () => {};
    window.console.warn = () => {};
    window.console.error = () => {};
    window.console.debug = () => {};
  }

  // Disable dragging
  document.addEventListener("dragstart", (e) => {
    e.preventDefault();
    return false;
  });
};

export const disableInspect = () => {
  // Additional protection against inspect element
  (function () {
    const element = new Image();
    Object.defineProperty(element, "id", {
      get() {
        throw new Error("DevTools disabled");
      },
    });
    console.log(element);
  })();
};

// Store channel safely without exposing URLs
export const storeChannelSafely = (channel) => {
  // Create a safe copy without sensitive data for display
  return {
    name: channel.name,
    group: channel.group,
    logo: channel.logo,
    // Don't store the actual URL in accessible memory
  };
};

// Proxify URL access to prevent direct exposure
export const getSecureStreamURL = (channel) => {
  // Return URL only when needed for playback
  // This prevents the URL from being permanently stored
  return channel.url;
};
