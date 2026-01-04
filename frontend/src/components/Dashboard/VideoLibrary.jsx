import { useState } from 'react';
import VideoCard from './VideoCard';
import Loading from '../Common/Loading';

const VideoLibrary = ({ videos, loading, onDelete, onRefresh }) => {
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [sortBy, setSortBy] = useState('uploadedAt');
  const [sortOrder, setSortOrder] = useState('desc');

  const sortedVideos = [...videos].sort((a, b) => {
    let aVal = a[sortBy];
    let bVal = b[sortBy];

    if (sortBy === 'uploadedAt' || sortBy === 'processedAt') {
      aVal = new Date(aVal).getTime();
      bVal = new Date(bVal).getTime();
    }

    if (sortOrder === 'asc') {
      return aVal > bVal ? 1 : -1;
    } else {
      return aVal < bVal ? 1 : -1;
    }
  });

  if (loading) {
    return <Loading message="Loading videos..." />;
  }

  if (videos.length === 0) {
    return (
      <div className="card text-center py-12">
        <div className="text-6xl mb-4">📹</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          No videos yet
        </h3>
        <p className="text-gray-600 mb-6">
          Upload your first video to get started
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Controls */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <span className="text-sm text-gray-600">
            {videos.length} {videos.length === 1 ? 'video' : 'videos'}
          </span>

          {/* Sort Controls */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="uploadedAt">Upload Date</option>
            <option value="title">Title</option>
            <option value="views">Views</option>
            <option value="duration">Duration</option>
            <option value="fileSize">File Size</option>
          </select>

          <button
            onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
            className="text-sm px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50"
            title={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
          >
            {sortOrder === 'asc' ? '↑' : '↓'}
          </button>
        </div>

        {/* View Mode Toggle */}
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            className="text-sm px-3 py-1.5 border border-gray-300 rounded-lg hover:bg-gray-50"
            title="Refresh"
          >
            🔄 Refresh
          </button>
          <button
            onClick={() => setViewMode('grid')}
            className={`px-3 py-1.5 rounded-lg ${
              viewMode === 'grid'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300'
            }`}
            title="Grid View"
          >
            ⊞
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg ${
              viewMode === 'list'
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-700 border border-gray-300'
            }`}
            title="List View"
          >
            ☰
          </button>
        </div>
      </div>

      {/* Video Grid/List */}
      <div
        className={
          viewMode === 'grid'
            ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
            : 'space-y-4'
        }
      >
        {sortedVideos.map((video) => (
          <VideoCard
            key={video._id || video.id}
            video={video}
            onDelete={onDelete}
            viewMode={viewMode}
          />
        ))}
      </div>
    </div>
  );
};

export default VideoLibrary;
