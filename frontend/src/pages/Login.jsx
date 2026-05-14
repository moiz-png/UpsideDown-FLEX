import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, Loader2, AlertCircle, Shield, GraduationCap, Briefcase, Eye, EyeOff } from 'lucide-react';

const Login = () => {
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [loginRole, setLoginRole] = useState('student');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();
    const isStudentMode = loginRole === 'student';

    const handleRoleChange = (role) => {
        setLoginRole(role);
        setIdentifier('');
        setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);
        try {
            const data = await login(identifier, password);
            if (data.user.role !== loginRole) {
                setError(`This account is not a ${loginRole} account.`);
                return;
            }
            if (data.user.role === 'admin') navigate('/admin');
            else if (data.user.role === 'teacher') navigate('/teacher');
            else navigate('/student');
        } catch (err) {
            if (!err.response) {
                setError(`Cannot reach server. Ensure your phone and PC are on the same Wi-Fi.`);
            } else {
                setError(err.response?.data?.error || 'Invalid email/roll number or password.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen w-screen flex items-center justify-center bg-quyl-bg p-4 overflow-hidden">
            <div className="max-w-md w-full">
                {/* Logo Area */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center space-x-3 mb-2">
                        <div className="w-10 h-10 bg-quyl-purple rounded-xl flex items-center justify-center shadow-lg shadow-quyl-purple/20">
                            <span className="text-white font-bold text-2xl italic">U</span>
                        </div>
                        <span className="text-3xl font-extrabold tracking-tight text-quyl-text">UpsideDown FLEX</span>
                    </div>
                    <p className="text-quyl-text-light font-medium">Automatic Attendance System</p>
                </div>

                {/* Login Card */}
                <div className="bg-white p-10 rounded-quyl shadow-xl shadow-slate-200/60 border border-quyl-border relative overflow-hidden">
                    <div className="absolute top-0 left-0 w-2 h-full bg-quyl-purple"></div>

                    <h2 className="text-2xl font-bold text-quyl-text mb-2">Login</h2>
                    <p className="text-quyl-text-light text-sm mb-8">Welcome back! Please enter your details.</p>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        {error && (
                            <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-center space-x-3 animate-in fade-in duration-300">
                                <AlertCircle className="text-red-500 h-5 w-5 shrink-0" />
                                <p className="text-sm text-red-600 font-medium">{error}</p>
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <label className="text-sm font-bold text-quyl-text ml-1">Portal</label>
                            <div className="grid grid-cols-3 gap-3">
                                <button
                                    type="button"
                                    onClick={() => handleRoleChange('admin')}
                                    className={`flex items-center justify-center space-x-2 p-3 rounded-xl border-2 transition-all font-bold text-sm ${
                                        loginRole === 'admin'
                                            ? 'bg-quyl-purple-light border-quyl-purple text-quyl-purple'
                                            : 'bg-white border-quyl-border text-quyl-text-light hover:border-quyl-purple/30'
                                    }`}
                                >
                                    <Shield className="h-4 w-4" />
                                    <span>Admin</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleRoleChange('student')}
                                    className={`flex items-center justify-center space-x-2 p-3 rounded-xl border-2 transition-all font-bold text-sm ${
                                        loginRole === 'student'
                                            ? 'bg-quyl-purple-light border-quyl-purple text-quyl-purple'
                                            : 'bg-white border-quyl-border text-quyl-text-light hover:border-quyl-purple/30'
                                    }`}
                                >
                                    <GraduationCap className="h-4 w-4" />
                                    <span>Student</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleRoleChange('teacher')}
                                    className={`flex items-center justify-center space-x-2 p-3 rounded-xl border-2 transition-all font-bold text-sm ${
                                        loginRole === 'teacher'
                                            ? 'bg-quyl-purple-light border-quyl-purple text-quyl-purple'
                                            : 'bg-white border-quyl-border text-quyl-text-light hover:border-quyl-purple/30'
                                    }`}
                                >
                                    <Briefcase className="h-4 w-4" />
                                    <span>Teacher</span>
                                </button>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-bold text-quyl-text ml-1">
                                {isStudentMode ? 'Roll Number' : 'Email Address'}
                            </label>
                            <div className="relative group">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-quyl-text-light group-focus-within:text-quyl-purple transition-colors" />
                                <input
                                    type={isStudentMode ? 'text' : 'email'}
                                    value={identifier}
                                    onChange={(e) => setIdentifier(isStudentMode ? e.target.value.toUpperCase() : e.target.value)}
                                    required
                                    placeholder={isStudentMode ? 'Enter roll number' : 'name@example.com'}
                                    className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3.5 pl-12 pr-4 focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all text-sm font-medium"
                                />
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-sm font-bold text-quyl-text ml-1">Password</label>
                            <div className="relative group">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-quyl-text-light group-focus-within:text-quyl-purple transition-colors" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    required
                                    placeholder="••••••••"
                                    className="w-full bg-quyl-bg border border-quyl-border rounded-xl py-3.5 pl-12 pr-12 focus:outline-none focus:ring-2 focus:ring-quyl-purple/10 focus:border-quyl-purple transition-all text-sm font-medium"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((value) => !value)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-quyl-text-light hover:text-quyl-purple transition-colors"
                                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                                >
                                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading}
                            className="w-full bg-quyl-purple hover:bg-[#7C3AED] text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-quyl-purple/20 flex justify-center items-center space-x-2 transform active:scale-[0.98]"
                        >
                            {isLoading ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                'Sign In'
                            )}
                        </button>
                    </form>

                    <div className="mt-8 text-center border-t border-quyl-border pt-6">
                        <p className="text-xs text-quyl-text-light font-medium">
                            Only authorized accounts can access the portals.
                        </p>
                    </div>
                </div>

                <div className="mt-12 text-center">
                    <p className="text-sm font-bold text-quyl-text-light uppercase tracking-widest">
                        UpsideDownFlex © 2026
                    </p>
                </div>
            </div>
        </div>
    );
};

export default Login;
