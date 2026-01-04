import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navigation/Navbar';
import VideoPlayer from '../components/Player/VideoPlayer';
import Loading from '../components/Common/Loading';
import { useVideo } from '../context/VideoContext';

const PlayerPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { fetchVideoById, selectedVideo, loading } = useVideo();
  const [error, setError] = useState(null);

  useEffect(() => {
    loadVideo();
  }, [id]);

  const loadVideo = async () => {
    const video = await fetchVideoById(id);
    
    if (!video) {
      setError('Video not found');
    } else if (video.status !== 'completed') {
      setError(`Video is not ready for playback. Status: ${video.status}`);
    }
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-12">
          <Loading message="Loading video..." />
        </div>
      </div>
    );
  }

  if (error || !selectedVideo) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="max-w-6xl mx-auto px-4 py-12">
          <div className="card text-center">
            <div className="text-6xl mb-4">⚠️</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {error || 'Video not found'}
            </h2>
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-primary mt-4"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Video Player */}
        <div className="mb-6">
          <VideoPlayer video={selectedVideo} />
        </div>

        {/* Video Info */}
        <div className="card mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            {selectedVideo.title}
          </h1>

          <div className="flex flex-wrap gap-2 mb-4">
            <span className="badge badge-success">✓ {selectedVideo.status}</span>
            {selectedVideo.sensitivityStatus === 'safe' && (
              <span className="badge badge-success">✓ Safe Content</span>
            )}
            {selectedVideo.sensitivityStatus === 'flagged' && (
              <span className="badge badge-danger">⚠ Flagged Content</span>
            )}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 text-sm text-gray-600">
            <div>
              <span className="font-medium">Views:</span> {selectedVideo.views || 0}
            </div>
            <div>
              <span className="font-medium">Duration:</span>{' '}
              {Math.floor(selectedVideo.duration / 60)}:{Math.floor(selectedVideo.duration % 60).toString().padStart(2, '0')}
            </div>
            <div>
              <span className="font-medium">Size:</span>{' '}
              {(selectedVideo.fileSize / 1024 / 1024).toFixed(2)} MB
            </div>
            <div>
              <span className="font-medium">Uploaded:</span>{' '}
              {formatDate(selectedVideo.uploadedAt)}
            </div>
          </div>

          {selectedVideo.description && (
            <div>
              <h3 className="font-semibold text-gray-900 mb-2">Description</h3>
              <p className="text-gray-700 whitespace-pre-wrap">
                {selectedVideo.description}
              </p>
            </div>
          )}

          {selectedVideo.tags && selectedVideo.tags.length > 0 && (
            <div className="mt-4">
              <h3 className="font-semibold text-gray-900 mb-2">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {selectedVideo.tags.map((tag, index) => (
                  <span key={index} className="badge bg-gray-200 text-gray-700">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Metadata */}
        {selectedVideo.metadata && (
          <div className="card">
            <h3 className="font-semibold text-gray-900 mb-4">Technical Details</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
              {selectedVideo.metadata.codec && (
                <div>
                  <span className="font-medium text-gray-600">Codec:</span>{' '}
                  <span className="text-gray-900">{selectedVideo.metadata.codec}</span>
                </div>
              )}
              {selectedVideo.metadata.resolution && (
                <div>
                  <span className="font-medium text-gray-600">Resolution:</span>{' '}
                  <span className="text-gray-900">{selectedVideo.metadata.resolution}</span>
                </div>
              )}
              {selectedVideo.metadata.frameRate && (
                <div>
                  <span className="font-medium text-gray-600">Frame Rate:</span>{' '}
                  <span className="text-gray-900">{selectedVideo.metadata.frameRate}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayerPage;
