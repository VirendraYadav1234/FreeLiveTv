import { useEffect, useRef, useState } from "react";
import HLS from "hls.js";
import { optimizeStreamURL, detectStreamType } from "../utils/streamProxy";
import { getTranslation } from "../utils/translations";
import "../styles/VideoPlayer.css";

export default function VideoPlayer({ channel, language = "en" }) {
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const [streamInfo, setStreamInfo] = useState("");
  const [audioTracks, setAudioTracks] = useState([]);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState(-1);

  useEffect(() => {
    if (!videoRef.current || !channel) return;

    setIsLoading(true);
    setError(null);
    setRetryCount(0);
    setStreamInfo("Detecting stream type...");

    const video = videoRef.current;
    const url = optimizeStreamURL(channel.url);
    const streamType = detectStreamType(url);

    // Clean up previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    // Detect stream type - be more flexible for direct streams
    const isHLS = url.includes(".m3u8") || url.includes(".m3u");
    const isMP4 =
      url.includes(".mp4") || url.includes(".webm") || url.includes(".ogv");
    const isDASH = url.includes(".mpd");
    const isRTMP = url.includes("rtmp");
    const isDirectStream = url.startsWith("http") && !isMP4 && !isDASH; // Direct HTTP stream

    try {
      // Try HLS.js first for .m3u8, .m3u, or any HTTP stream (works for most sports/serial channels)
      if ((isHLS || isDirectStream) && HLS.isSupported()) {
        setStreamInfo("Loading stream...");
        const hls = new HLS({
          debug: false,
          enableWorker: true,
          lowLatencyMode: true,
          maxBufferLength: 30,
          autoStartLevel: -1, // Let HLS.js auto-select quality
          startLevel: -1, // Let HLS.js auto-select quality
          fragLoadingErrorRetry: 3, // Retry loading fragments
          xhrSetup: function (xhr, url) {
            xhr.timeout = 20000;
            xhr.withCredentials = false;
          },
        });

        hlsRef.current = hls;

        hls.loadSource(url);
        hls.attachMedia(video);

        // Add timeout to force play even if manifest takes time
        const manifestTimeout = setTimeout(() => {
          console.log("Manifest timeout - forcing play");
          setIsLoading(false);
          setStreamInfo("");
          video.play().catch(() => {});
        }, 3000); // 3 second timeout

        hls.on(HLS.Events.MANIFEST_PARSED, () => {
          clearTimeout(manifestTimeout);
          setStreamInfo(getTranslation(language, "buffering"));

          // Detect available audio tracks
          const tracks = hls.audioTracks;
          if (tracks && tracks.length > 1) {
            const tracksList = tracks.map((track, index) => ({
              index,
              name:
                track.name ||
                `${getTranslation(language, "audioTracks")} ${index + 1}`,
              lang: track.lang || "unknown",
            }));
            setAudioTracks(tracksList);
            setSelectedAudioTrack(hls.audioTrack);
          }

          // Verify video element has content before playing
          if (videoRef.current) {
            const videoTracks = videoRef.current.videoTracks?.length || 0;
            const audioTracksCount = videoRef.current.audioTracks?.length || 0;
            console.log(
              `Stream loaded - Video tracks: ${videoTracks}, Audio tracks: ${audioTracksCount}`
            );

            // Start playing immediately
            video.play().catch((err) => {
              console.log("Autoplay blocked or stream issue:", err);
            });
          } else {
            video.play().catch((err) => {
              console.log("Autoplay blocked:", err);
            });
          }
        });

        hls.on(HLS.Events.ERROR, (event, data) => {
          console.error("HLS Error:", event, data);

          if (data.fatal) {
            // If HLS.js fails on a direct stream, try native video element
            if (isDirectStream) {
              console.log("HLS.js failed, trying native video element...");
              setStreamInfo("Trying alternative playback...");

              if (hlsRef.current) {
                hlsRef.current.destroy();
                hlsRef.current = null;
              }

              video.src = url;
              video.play().catch((playErr) => {
                setError(
                  "Stream unavailable - this stream may be offline or restricted"
                );
                setIsLoading(false);
              });
            } else {
              switch (data.type) {
                case HLS.ErrorTypes.NETWORK_ERROR:
                  setError(
                    "Network error - stream may be offline. Try another channel or check your connection."
                  );
                  break;
                case HLS.ErrorTypes.MEDIA_ERROR:
                  setError("Media format not supported by browser");
                  break;
                default:
                  setError("Unable to load stream - channel may be offline");
              }
              setIsLoading(false);
            }
          }
        });
      } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
        // Native HLS support (Safari/iOS)
        setStreamInfo("Loading stream...");
        video.src = url;
        video.play().catch((err) => {
          setError("Autoplay blocked or stream unavailable");
          setIsLoading(false);
        });
      } else {
        // Try native video element for direct streams or MP4
        setStreamInfo("Loading stream...");
        video.src = url;

        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              setIsLoading(false);
              setStreamInfo("");
            })
            .catch((err) => {
              // Try without strict error - sometimes streams need time to load
              setIsLoading(false);
            });
        }
      }
    } catch (err) {
      setError("Failed to initialize stream");
      setIsLoading(false);
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [channel]);

  const handleCanPlay = () => {
    console.log("canPlay event fired - video is ready");
    setIsLoading(false);
    setError(null);
    setStreamInfo("");
  };

  const handlePlay = () => {
    console.log("play event fired");
    setError(null);
    setStreamInfo("");
  };

  const handleLoadStart = () => {
    console.log("loadStart event fired");
    setIsLoading(true);
    setStreamInfo("Connecting to stream...");
  };

  const handleError = (e) => {
    const video = e.target;
    if (!error) {
      // Ignore if HLS.js has already handled it
      if (!hlsRef.current) {
        setError("Unable to play stream");
      }
    }
    setIsLoading(false);
  };

  const handleRetry = () => {
    if (videoRef.current && channel && retryCount < 3) {
      const nextRetryCount = retryCount + 1;
      setRetryCount(nextRetryCount);
      setError(null);
      setIsLoading(true);

      // Exponential backoff: 1s, 2s, 4s
      const delayMs = Math.pow(2, nextRetryCount - 1) * 1000;
      setStreamInfo(`Retrying in ${delayMs / 1000}s... (${nextRetryCount}/3)`);

      // Reset video
      if (videoRef.current) {
        videoRef.current.src = "";
        videoRef.current.load();
      }

      // Clean up HLS if exists
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      // Trigger reload with exponential backoff
      setTimeout(() => {
        if (videoRef.current && channel) {
          const url = optimizeStreamURL(channel.url);

          // Re-initialize with better fallback strategy
          const isHLS = url.includes(".m3u8") || url.includes(".m3u");
          const isDirectStream = url.startsWith("http");

          if ((isHLS || isDirectStream) && HLS.isSupported()) {
            const hls = new HLS({
              debug: false,
              enableWorker: true,
              lowLatencyMode: true,
              maxBufferLength: 30,
            });

            hlsRef.current = hls;
            setStreamInfo("Retry: Loading stream...");

            hls.loadSource(url);
            hls.attachMedia(videoRef.current);

            hls.on(HLS.Events.MANIFEST_PARSED, () => {
              setIsLoading(false);
              setStreamInfo("");
              videoRef.current?.play().catch(() => {});
            });

            hls.on(HLS.Events.ERROR, (event, data) => {
              if (data.fatal && isDirectStream) {
                // Fallback to native video for direct streams
                console.log("HLS retry failed, trying native video...");
                if (hlsRef.current) {
                  hlsRef.current.destroy();
                  hlsRef.current = null;
                }
                videoRef.current.src = url;
                videoRef.current.play().catch(() => {
                  setError("Retry failed - stream unavailable");
                  setIsLoading(false);
                });
              } else if (data.fatal) {
                setError("Retry failed - stream unavailable");
                setIsLoading(false);
              }
            });
          } else {
            videoRef.current.src = url;
            videoRef.current.play().catch(() => {
              setError("Retry failed - stream may be unavailable");
              setIsLoading(false);
            });
          }
        }
      }, delayMs);
    }
  };

  if (!channel) {
    return (
      <div className="video-player empty">
        <div className="empty-message">
          <p>📺 Select a channel to play</p>
        </div>
      </div>
    );
  }

  return (
    <div className="video-player">
      <div className="player-header">
        <div className="current-channel">
          {channel.logo && (
            <img
              src={channel.logo}
              alt={channel.name}
              className="header-logo"
              onError={(e) => {
                e.target.style.display = "none";
              }}
            />
          )}
          <div className="channel-details">
            <h2>{channel.name}</h2>
            <p>{channel.group}</p>
          </div>
        </div>

        {audioTracks.length > 1 && (
          <div className="audio-selector">
            <label>{getTranslation(language, "audioTracks")}:</label>
            <select
              value={selectedAudioTrack}
              onChange={(e) => {
                const trackIndex = parseInt(e.target.value);
                if (hlsRef.current) {
                  hlsRef.current.audioTrack = trackIndex;
                  setSelectedAudioTrack(trackIndex);
                }
              }}
              className="audio-select"
            >
              {audioTracks.map((track) => (
                <option key={track.index} value={track.index}>
                  {track.name} ({track.lang})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="video-container">
        <video
          ref={videoRef}
          controls
          autoPlay
          crossOrigin="anonymous"
          className="video-element"
          controlsList="nodownload"
          onContextMenu={(e) => e.preventDefault()}
          onLoadStart={handleLoadStart}
          onCanPlay={handleCanPlay}
          onError={handleError}
          onPlay={handlePlay}
          onPlaying={() => {
            console.log("playing event fired");
            setIsLoading(false);
            setStreamInfo("");
          }}
          onLoadedData={() => {
            console.log("loadeddata event fired");
            setIsLoading(false);
          }}
        >
          Your browser does not support the video tag.
        </video>

        {isLoading && !error && (
          <div className="player-overlay">
            <div className="spinner"></div>
            <p>{streamInfo || "Loading stream..."}</p>
          </div>
        )}

        {error && (
          <div className="error-overlay">
            <div className="error-content">
              <p className="error-message">⚠️ {error}</p>
              {retryCount < 3 && (
                <button className="retry-button" onClick={handleRetry}>
                  Retry ({3 - retryCount} attempts left)
                </button>
              )}
              {retryCount >= 3 && (
                <p className="error-hint">
                  This stream may be unavailable, geoblocked, offline, or
                  region-locked. Try another channel.
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
