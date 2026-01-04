import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { adminAPI } from '../services/api';
import { Navigate } from 'react-router-dom';
import Navbar from '../components/Navigation/Navbar';

const AdminPanel = () => {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Redirect if not admin
  if (user?.role !== 'admin') {
    return <Navigate to="/dashboard" />;
  }

  useEffect(() => {
    fetchUsers();
    fetchStats();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await adminAPI.getAllUsers();
      setUsers(response.data.data.users || []);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch users');
      console.error('Error fetching users:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await adminAPI.getSystemStats();
      setStats(response.data.data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  const handleRoleChange = async (userId, newRole) => {
    try {
      await adminAPI.updateUserRole(userId, newRole);
      
      // Update local state
      setUsers(users.map(u => 
        u.id === userId ? { ...u, role: newRole } : u
      ));
      
      alert('User role updated successfully!');
      setShowModal(false);
      setSelectedUser(null);
      
      // Refresh the user list
      await fetchUsers();
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to update user role';
      alert(`Error: ${errorMessage}`);
      console.error('Error updating role:', err);
    }
  };

  const handleStatusToggle = async (userId, currentStatus) => {
    const newStatus = !currentStatus;
    const action = newStatus ? 'activate' : 'deactivate';
    
    if (!confirm(`Are you sure you want to ${action} this user?`)) {
      return;
    }

    try {
      await adminAPI.updateUserStatus(userId, newStatus);
      
      // Update local state
      setUsers(users.map(u => 
        u.id === userId ? { ...u, isActive: newStatus } : u
      ));
      
      alert(`User ${action}d successfully!`);
      
      // Refresh the user list
      await fetchUsers();
    } catch (err) {
      const errorMessage = err.response?.data?.message || `Failed to ${action} user`;
      alert(`Error: ${errorMessage}`);
      console.error(`Error ${action}ing user:`, err);
    }
  };

  const handleDeleteUser = async (userId, userEmail) => {
    if (!confirm(`Are you sure you want to delete user ${userEmail}? This action cannot be undone.`)) {
      return;
    }

    try {
      await adminAPI.deleteUser(userId);
      
      // Remove from local state
      setUsers(users.filter(u => u.id !== userId));
      
      alert('User deleted successfully!');
    } catch (err) {
      const errorMessage = err.response?.data?.message || 'Failed to delete user';
      alert(`Error: ${errorMessage}`);
      console.error('Error deleting user:', err);
    }
  };

  const openRoleChangeModal = (user) => {
    setSelectedUser(user);
    setShowModal(true);
  };

  const getRoleBadgeClass = (role) => {
    switch (role) {
      case 'admin':
        return 'badge badge-error';
      case 'editor':
        return 'badge badge-warning';
      case 'viewer':
        return 'badge badge-info';
      default:
        return 'badge badge-ghost';
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen flex items-center justify-center">
          <div className="loading loading-spinner loading-lg"></div>
        </div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Admin Panel</h1>
          <p className="text-gray-600">Manage users and system settings</p>
        </div>

        {error && (
          <div className="alert alert-error mb-6">
            <span>{error}</span>
          </div>
        )}

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="stat bg-base-200 rounded-lg shadow">
              <div className="stat-title">Total Users</div>
              <div className="stat-value text-primary">{stats.userStats?.total || 0}</div>
            </div>
            <div className="stat bg-base-200 rounded-lg shadow">
              <div className="stat-title">Active Users</div>
              <div className="stat-value text-success">{stats.userStats?.active || 0}</div>
            </div>
            <div className="stat bg-base-200 rounded-lg shadow">
              <div className="stat-title">Total Videos</div>
              <div className="stat-value text-accent">{stats.videoStats?.total || 0}</div>
            </div>
            <div className="stat bg-base-200 rounded-lg shadow">
              <div className="stat-title">Storage Used</div>
              <div className="stat-value text-warning">{stats.storageStats?.usedGB || 0} GB</div>
            </div>
          </div>
        )}

        {/* Users Table */}
        <div className="card bg-base-100 shadow-xl">
          <div className="card-body">
            <h2 className="card-title mb-4">User Management</h2>
            
            <div className="overflow-x-auto">
              <table className="table table-zebra w-full">
                <thead>
                  <tr>
                    <th>Email</th>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((userItem) => (
                    <tr key={userItem.id}>
                      <td>{userItem.email}</td>
                      <td>{userItem.fullName || `${userItem.firstName} ${userItem.lastName}`}</td>
                      <td>
                        <span className={getRoleBadgeClass(userItem.role)}>
                          {userItem.role}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${userItem.isActive ? 'badge-success' : 'badge-ghost'}`}>
                          {userItem.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>{new Date(userItem.createdAt).toLocaleDateString()}</td>
                      <td>
                        <div className="flex gap-2">
                          <button
                            onClick={() => openRoleChangeModal(userItem)}
                            className="btn btn-sm btn-primary"
                            disabled={userItem.id === user.id}
                          >
                            Change Role
                          </button>
                          <button
                            onClick={() => handleStatusToggle(userItem.id, userItem.isActive)}
                            className={`btn btn-sm ${userItem.isActive ? 'btn-warning' : 'btn-success'}`}
                            disabled={userItem.id === user.id}
                          >
                            {userItem.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            onClick={() => handleDeleteUser(userItem.id, userItem.email)}
                            className="btn btn-sm btn-error"
                            disabled={userItem.id === user.id}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {users.length === 0 && (
              <div className="text-center py-8 text-gray-500">
                No users found
              </div>
            )}
          </div>
        </div>

        {/* Role Change Modal */}
        {showModal && selectedUser && (
          <div className="modal modal-open">
            <div className="modal-box">
              <h3 className="font-bold text-lg mb-4">
                Change Role for {selectedUser.email}
              </h3>
              <p className="mb-4">
                Current role: <span className={`${getRoleBadgeClass(selectedUser.role)} badge-lg`}>{selectedUser.role}</span>
              </p>
              <div className="form-control">
                <label className="label">
                  <span className="label-text">Select New Role</span>
                </label>
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => handleRoleChange(selectedUser.id, 'viewer')}
                    className={`btn ${selectedUser.role === 'viewer' ? 'btn-disabled' : 'btn-info'}`}
                    disabled={selectedUser.role === 'viewer'}
                  >
                    Viewer (Can only view videos)
                  </button>
                  <button
                    onClick={() => handleRoleChange(selectedUser.id, 'editor')}
                    className={`btn ${selectedUser.role === 'editor' ? 'btn-disabled' : 'btn-warning'}`}
                    disabled={selectedUser.role === 'editor'}
                  >
                    Editor (Can view and upload videos)
                  </button>
                  <button
                    onClick={() => handleRoleChange(selectedUser.id, 'admin')}
                    className={`btn ${selectedUser.role === 'admin' ? 'btn-disabled' : 'btn-error'}`}
                    disabled={selectedUser.role === 'admin'}
                  >
                    Admin (Full access)
                  </button>
                </div>
              </div>
              <div className="modal-action">
                <button
                  onClick={() => {
                    setShowModal(false);
                    setSelectedUser(null);
                  }}
                  className="btn"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default AdminPanel;
