import { useAuth } from '../context/AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    BookOpen,
    LogOut,
    Bell,
    User,
    ChevronDown,
    Menu,
    X,
    CalendarCheck,
    FileSpreadsheet
} from 'lucide-react';
import { useState } from 'react';

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
    <button
        onClick={onClick}
        className={`w-full flex items-center space-x-3 px-6 py-4 transition-all duration-200 group ${
            active
            ? 'bg-quyl-purple text-white shadow-lg shadow-quyl-purple/30'
            : 'text-quyl-text-light hover:text-quyl-purple hover:bg-quyl-purple-light'
        } ${active ? 'rounded-quyl mx-2 w-[calc(100%-1rem)]' : ''}`}
    >
        <Icon className={`h-5 w-5 ${active ? 'text-white' : 'group-hover:text-quyl-purple'}`} />
        <span className="font-semibold text-sm">{label}</span>
    </button>
);

const Layout = ({ children, title }) => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const menuItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: `/${user?.role}` },
        { icon: BookOpen, label: 'Classes', path: '/classes' },
        ...(user?.role === 'teacher' ? [{ icon: FileSpreadsheet, label: 'Spreadsheet', path: '/spreadsheet' }] : []),
        { icon: CalendarCheck, label: 'Attendance', path: '/attendance' },
    ];

    return (
        <div className="flex h-screen bg-quyl-bg overflow-hidden">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-quyl-border shrink-0">
                <div className="p-8 flex items-center space-x-3">
                    <div className="w-8 h-8 bg-quyl-purple rounded-lg flex items-center justify-center">
                        <span className="text-white font-bold text-xl italic">U</span>
                    </div>
                    <span className="text-2xl font-bold tracking-tight text-quyl-text">UpsideDown</span>
                </div>

                <nav className="flex-1 mt-4 space-y-1 px-2">
                    {menuItems.map((item) => (
                        <SidebarItem
                            key={item.label}
                            icon={item.icon}
                            label={item.label}
                            active={location.pathname === item.path}
                            onClick={() => navigate(item.path)}
                        />
                    ))}
                </nav>

                <div className="p-4 mt-auto space-y-1">
                    <SidebarItem icon={LogOut} label="Logout" onClick={logout} />
                </div>
            </aside>

            {/* Mobile Sidebar */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}></div>
                    <aside className="fixed inset-y-0 left-0 w-64 bg-white flex flex-col animate-in slide-in-from-left duration-300">
                        <div className="p-8 flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <div className="w-8 h-8 bg-quyl-purple rounded-lg flex items-center justify-center">
                                    <span className="text-white font-bold text-xl italic">U</span>
                                </div>
                                <span className="text-2xl font-bold tracking-tight text-quyl-text">UpsideDown</span>
                            </div>
                            <button onClick={() => setIsMobileMenuOpen(false)} className="text-quyl-text-light hover:text-quyl-text">
                                <X className="h-6 w-6" />
                            </button>
                        </div>
                        <nav className="flex-1 px-2 space-y-1">
                            {menuItems.map((item) => (
                                <SidebarItem
                                    key={item.label}
                                    icon={item.icon}
                                    label={item.label}
                                    active={location.pathname === item.path}
                                    onClick={() => { navigate(item.path); setIsMobileMenuOpen(false); }}
                                />
                            ))}
                        </nav>
                        <div className="p-4 mt-auto">
                            <SidebarItem icon={LogOut} label="Logout" onClick={logout} />
                        </div>
                    </aside>
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                {/* Topbar */}
                <header className="h-20 bg-white border-b border-quyl-border flex items-center justify-between px-4 lg:px-8 shrink-0">
                    <div className="flex items-center space-x-4">
                        <button
                            onClick={() => setIsMobileMenuOpen(true)}
                            className="lg:hidden p-2 text-quyl-text-light hover:bg-quyl-purple-light rounded-lg"
                        >
                            <Menu className="h-6 w-6" />
                        </button>
                        <h2 className="text-xl font-bold text-quyl-text hidden sm:block">{title}</h2>
                    </div>

                    <div className="flex items-center space-x-2 sm:space-x-4">
                        <button className="p-2.5 text-quyl-text-light hover:bg-quyl-purple-light rounded-full transition-colors relative">
                            <Bell className="h-5 w-5" />
                            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                        </button>

                        <div className="h-8 w-[1px] bg-quyl-border mx-2 hidden sm:block"></div>

                        <div className="flex items-center space-x-3 pl-2 cursor-pointer group">
                            <div className="text-right hidden sm:block">
                                <p className="text-sm font-bold text-quyl-text">{user?.name}</p>
                                <p className="text-[10px] font-bold text-quyl-text-light uppercase tracking-widest">{user?.role}</p>
                            </div>
                            <div className="w-10 h-10 rounded-full bg-quyl-purple-light flex items-center justify-center border-2 border-transparent group-hover:border-quyl-purple transition-all">
                                <User className="h-5 w-5 text-quyl-purple" />
                            </div>
                            <ChevronDown className="h-4 w-4 text-quyl-text-light group-hover:text-quyl-text" />
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-y-auto p-4 lg:p-8">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;
