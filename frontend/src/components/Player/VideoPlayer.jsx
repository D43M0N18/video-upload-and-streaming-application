import { useRef, useEffect } from 'react';
import { streamingAPI } from '../../services/api';

const VideoPlayer = ({ video }) => {
  const videoRef = useRef(null);
  const streamUrl = streamingAPI.getStreamUrl(video._id || video.id);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load();
    }
  }, [video]);

  return (
    <div className="bg-black rounded-lg overflow-hidden shadow-xl">
      <video
        ref={videoRef}
        controls
        className="w-full aspect-video"
        preload="metadata"
      >
        <source src={streamUrl} type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </div>
  );
};

export default VideoPlayer;
