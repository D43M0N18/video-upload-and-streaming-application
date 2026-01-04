const ProcessingStatus = ({ video }) => {
  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      processing: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  const getStatusIcon = (status) => {
    const icons = {
      pending: '⏳',
      processing: '⚙️',
      completed: '✅',
      failed: '❌'
    };
    return icons[status] || '📄';
  };

  const getSensitivityColor = (status) => {
    const colors = {
      safe: 'bg-green-100 text-green-800',
      flagged: 'bg-red-100 text-red-800',
      pending: 'bg-yellow-100 text-yellow-800',
      failed: 'bg-gray-100 text-gray-800'
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Processing Status
      </h3>

      <div className="space-y-4">
        {/* Overall Status */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              Video Status
            </span>
            <span className={`badge ${getStatusColor(video.status)}`}>
              {getStatusIcon(video.status)} {video.status}
            </span>
          </div>

          {/* Progress Bar for Processing */}
          {video.status === 'processing' && video.progress !== undefined && (
            <div>
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span>{video.currentStage || 'Processing...'}</span>
                <span>{video.progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
                  style={{ width: `${video.progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Message */}
          {video.status === 'failed' && video.error && (
            <div className="mt-2 p-3 bg-red-50 rounded-lg">
              <p className="text-sm text-red-700">
                <strong>Error:</strong> {video.error}
              </p>
            </div>
          )}
        </div>

        {/* Sensitivity Analysis */}
        {video.sensitivityStatus && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">
                Content Analysis
              </span>
              <span className={`badge ${getSensitivityColor(video.sensitivityStatus)}`}>
                {video.sensitivityStatus}
              </span>
            </div>

            {video.sensitivityScore !== undefined && (
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Sensitivity Score</span>
                  <span>{video.sensitivityScore}/100</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      video.sensitivityScore > 70
                        ? 'bg-red-600'
                        : video.sensitivityScore > 40
                        ? 'bg-yellow-600'
                        : 'bg-green-600'
                    }`}
                    style={{ width: `${video.sensitivityScore}%` }}
                  />
                </div>
              </div>
            )}

            {video.flagReason && (
              <div className="mt-2 p-3 bg-yellow-50 rounded-lg">
                <p className="text-sm text-yellow-700">
                  <strong>Note:</strong> {video.flagReason}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Processing Timestamps */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          {video.uploadedAt && (
            <div>
              <span className="text-gray-500">Uploaded:</span>
              <p className="font-medium text-gray-900">
                {new Date(video.uploadedAt).toLocaleString()}
              </p>
            </div>
          )}
          {video.processedAt && (
            <div>
              <span className="text-gray-500">Processed:</span>
              <p className="font-medium text-gray-900">
                {new Date(video.processedAt).toLocaleString()}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProcessingStatus;
