import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navigation/Navbar';
import VideoCard from '../components/Video/VideoCard';
import Loading from '../components/Common/Loading';
import { useVideo } from '../context/VideoContext';
import { useAuth } from '../context/AuthContext';

const DashboardPage = () => {
  const { videos, loading, fetchVideos, fetchStats, stats, deleteVideo } = useVideo();
  const { user, isAuthenticated } = useAuth();
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    // Only fetch data if user is authenticated
    if (isAuthenticated) {
      loadData();
    }
  }, [isAuthenticated]);

  const loadData = async () => {
    await Promise.all([
      fetchVideos(),
      fetchStats()
    ]);
  };

  const handleDelete = useCallback(async (id) => {
    if (!window.confirm('Are you sure you want to delete this video?')) {
      return;
    }

    const result = await deleteVideo(id);
    
    if (result.success) {
      // Refresh both videos and stats after deletion
      await loadData();
    } else {
      alert(result.error || 'Failed to delete video');
    }
  }, [deleteVideo]);

  const filteredVideos = videos.filter(video => {
    const matchesFilter = filter === 'all' || video.status === filter;
    const matchesSearch = !searchTerm || 
      video.title.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            {user ? `Welcome, ${user.firstName}!` : 'Video Library'}
          </h1>
          <p className="text-gray-600">
            {user ? 'Manage your video library' : 'Browse available videos'}
          </p>
        </div>

        {/* Stats */}
        {stats && user && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="card">
              <h3 className="text-sm font-medium text-gray-600 mb-1">Total Videos</h3>
              <p className="text-3xl font-bold text-primary-600">{stats.totalVideos}</p>
            </div>
            <div className="card">
              <h3 className="text-sm font-medium text-gray-600 mb-1">Total Views</h3>
              <p className="text-3xl font-bold text-primary-600">{stats.totalViews}</p>
            </div>
            <div className="card">
              <h3 className="text-sm font-medium text-gray-600 mb-1">Storage Used</h3>
              <p className="text-3xl font-bold text-primary-600">{stats.totalSizeMB} MB</p>
            </div>
            <div className="card">
              <h3 className="text-sm font-medium text-gray-600 mb-1">Avg Duration</h3>
              <p className="text-3xl font-bold text-primary-600">
                {Math.round(stats.avgDuration || 0)}s
              </p>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'all'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setFilter('completed')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'completed'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              Completed
            </button>
            <button
              onClick={() => setFilter('processing')}
              className={`px-4 py-2 rounded-lg font-medium ${
                filter === 'processing'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-100'
              }`}
            >
              Processing
            </button>
          </div>

          <div className="flex gap-2 w-full sm:w-auto">
            <input
              type="text"
              placeholder="Search videos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="input-field flex-1 sm:w-64"
            />
            {(user?.role === 'editor' || user?.role === 'admin') && (
              <Link to="/upload" className="btn-primary whitespace-nowrap">
                + Upload
              </Link>
            )}
          </div>
        </div>

        {/* Videos Grid */}
        {!isAuthenticated ? (
          <div className="card text-center py-12">
            <div className="text-6xl mb-4">🎬</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Welcome to Video Streaming Platform
            </h2>
            <p className="text-gray-600 mb-6">
              Please log in to view and manage videos
            </p>
            <div className="flex gap-4 justify-center">
              <Link to="/login" className="btn-primary">
                Login
              </Link>
              <Link to="/register" className="btn-secondary">
                Register
              </Link>
            </div>
          </div>
        ) : loading ? (
          <Loading message="Loading videos..." />
        ) : filteredVideos.length === 0 ? (
          <div className="card text-center py-12">
            <p className="text-gray-500 text-lg mb-4">
              {searchTerm ? 'No videos found matching your search' : 'No videos yet'}
            </p>
            {(user?.role === 'editor' || user?.role === 'admin') && !searchTerm && (
              <Link to="/upload" className="btn-primary inline-block">
                Upload Your First Video
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredVideos.map(video => (
              <VideoCard
                key={video._id || video.id}
                video={video}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DashboardPage;
