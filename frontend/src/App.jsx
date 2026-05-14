import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import AdminDashboard from './pages/AdminDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import StudentDashboard from './pages/StudentDashboard';
import Classes from './pages/Classes';
import AttendanceRecords from './pages/AttendanceRecords';
import Spreadsheet from './pages/Spreadsheet';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();

    if (loading) return <div>Loading...</div>;
    if (!user) return <Navigate to="/login" />;
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to="/" />;
    }

    return children;
};

const HomeRedirect = () => {
    const { user, loading } = useAuth();
    if (loading) return <div>Loading...</div>;
    if (!user) return <Navigate to="/login" />;
    if (user.role === 'admin') return <Navigate to="/admin" />;
    if (user.role === 'teacher') return <Navigate to="/teacher" />;
    return <Navigate to="/student" />;
};

function App() {
    return (
        <AuthProvider>
            <Router>
                <div className="App">
                    <Routes>
                        <Route path="/login" element={<Login />} />

                        <Route path="/admin" element={
                            <ProtectedRoute allowedRoles={['admin']}>
                                <AdminDashboard />
                            </ProtectedRoute>
                        } />

                        <Route path="/teacher" element={
                            <ProtectedRoute allowedRoles={['teacher']}>
                                <TeacherDashboard />
                            </ProtectedRoute>
                        } />

                        <Route path="/student" element={
                            <ProtectedRoute allowedRoles={['student']}>
                                <StudentDashboard />
                            </ProtectedRoute>
                        } />

                        <Route path="/classes" element={
                              <ProtectedRoute>
                                  <Classes />
                              </ProtectedRoute>
                          } />

                          <Route path="/spreadsheet" element={
                              <ProtectedRoute allowedRoles={['teacher']}>
                                  <Spreadsheet />
                              </ProtectedRoute>
                          } />

                          <Route path="/attendance" element={
                              <ProtectedRoute>
                                  <AttendanceRecords />
                              </ProtectedRoute>
                          } />

                         <Route path="/" element={<HomeRedirect />} />
                    </Routes>
                </div>
            </Router>
        </AuthProvider>
    );
}

export default App;
