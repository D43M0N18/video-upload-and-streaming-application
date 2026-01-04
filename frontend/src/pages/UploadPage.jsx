import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navigation/Navbar';
import UploadForm from '../components/Upload/UploadForm';
import UploadProgress from '../components/Upload/UploadProgress';

const UploadPage = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [currentVideo, setCurrentVideo] = useState(null);
  const navigate = useNavigate();

  const handleUploadStart = () => {
    setUploading(true);
    setUploadProgress(0);
  };

  const handleUploadProgress = (progress) => {
    setUploadProgress(progress);
  };

  const handleUploadComplete = (video) => {
    setCurrentVideo(video);
    setUploading(false);
    
    // Redirect to dashboard after 4 seconds to allow processing visualization
    setTimeout(() => {
      navigate('/dashboard');
    }, 4000);
  };

  const handleUploadError = () => {
    setUploading(false);
    setUploadProgress(0);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Upload Video
          </h1>
          <p className="text-gray-600">
            Share your content with automatic sensitivity analysis
          </p>
        </div>

        {uploading ? (
          <UploadProgress 
            progress={uploadProgress}
            video={currentVideo}
          />
        ) : (
          <UploadForm
            onUploadStart={handleUploadStart}
            onProgress={handleUploadProgress}
            onComplete={handleUploadComplete}
            onError={handleUploadError}
          />
        )}
      </div>
    </div>
  );
};

export default UploadPage;
