import { Link } from 'react-router-dom';
import { streamingAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const VideoCard = ({ video, onDelete }) => {
  const { user } = useAuth();
  const getStatusBadge = (status) => {
    const badges = {
      pending: <span className="badge badge-warning">Pending</span>,
      processing: <span className="badge badge-info">Processing</span>,
      completed: <span className="badge badge-success">Completed</span>,
      failed: <span className="badge badge-danger">Failed</span>
    };
    return badges[status] || null;
  };

  const getSensitivityBadge = (status) => {
    const badges = {
      safe: <span className="badge badge-success">✓ Safe</span>,
      flagged: <span className="badge badge-danger">⚠ Flagged</span>,
      pending: <span className="badge badge-warning">Analyzing</span>
    };
    return badges[status] || null;
  };

  const formatDuration = (seconds) => {
    if (!seconds) return 'N/A';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return 'N/A';
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="card hover:shadow-lg transition-shadow">
      {/* Thumbnail placeholder */}
      <div className="aspect-video bg-gradient-to-br from-primary-100 to-primary-200 rounded-lg mb-4 flex items-center justify-center">
        <span className="text-6xl">🎬</span>
      </div>

      {/* Video Info */}
      <h3 className="text-lg font-semibold text-gray-900 mb-2 truncate">
        {video.title}
      </h3>

      {video.description && (
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {video.description}
        </p>
      )}

      {/* Status Badges */}
      <div className="flex flex-wrap gap-2 mb-3">
        {getStatusBadge(video.status)}
        {video.sensitivityStatus && getSensitivityBadge(video.sensitivityStatus)}
      </div>

      {/* Progress Bar for Processing Videos */}
      {video.status === 'processing' && video.progress !== undefined && (
        <div className="mb-3">
          <div className="flex justify-between text-xs text-gray-600 mb-1">
            <span>{video.currentStage || 'Processing'}</span>
            <span>{video.progress}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-primary-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${video.progress}%` }}
            ></div>
          </div>
        </div>
      )}

      {/* Metadata */}
      <div className="grid grid-cols-2 gap-2 text-xs text-gray-600 mb-4">
        <div>
          <span className="font-medium">Duration:</span> {formatDuration(video.duration)}
        </div>
        <div>
          <span className="font-medium">Size:</span> {formatFileSize(video.fileSize)}
        </div>
        <div>
          <span className="font-medium">Views:</span> {video.views || 0}
        </div>
        <div>
          <span className="font-medium">Uploaded:</span> {formatDate(video.uploadedAt)}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        {video.status === 'completed' && (
          <Link
            to={`/player/${video._id || video.id}`}
            className="btn-primary flex-1 text-center text-sm"
          >
            Watch
          </Link>
        )}
        {user && (
          <button
            onClick={() => onDelete(video._id || video.id)}
            className="btn-danger text-sm px-3"
            title="Delete video"
          >
            🗑️
          </button>
        )}
      </div>
    </div>
  );
};

export default VideoCard;
