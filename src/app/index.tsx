import { Moon, SidebarIcon, Sun } from 'lucide-react';
import { Navigate, Routes, Route } from 'react-router-dom';
import { type ReactNode, useState } from 'react';

import { Button } from '../components/ui/button';
import { useTheme } from '../components/theme-provider';
import Sidebar from '../components/sidebar/sideber';

import ConnectChecker from './connect-checker';
import User from './user';

import NotFound from '@/page/notfound';
import Dashboard from '@/page/dashboard/index';
import Terminal from '@/page/terminal';
import About from '@/page/about';
import CreateTeam from '@/page/createTeam';
import Monitor from '@/page/monitor';
import Session from '@/page/session';
import Team from '@/page/team';
import Logs from '@/page/logs';
import Profile from '@/page/profile';
import APIKeysPage from '@/page/api-keys';
import Keychain from '@/page/keychain';
import Settings from '@/page/settings';
import PublicPage from '@/page/publicPage';
import TOTPAlert from '@/components/alert-dialog/totp.tsx';
import { useUser } from '@/context/useUser';
import LanguageSwitcher from '@/components/language-switcher';

const RequireTeam = ({ children }: { children: ReactNode }) => {
    const { team } = useUser();

    if (team === undefined) return null;
    if (team === null) return <Navigate to="/create-team" replace />;

    return children;
};

function App() {
    // Theme
    const { theme, setTheme } = useTheme();

    // Sidebar
    const [openSidebar, setOpenSidebar] = useState(window.innerWidth >= 1024);

    return (
        <div className="flex flex-row h-screen overflow-hidden">
            <Sidebar open={openSidebar} setOpen={setOpenSidebar} />
            {/* Content Area */}
            <div className="flex-1 transition-all duration-300 ease-in-out w-full min-w-0">
                <div className="border-b h-18 flex items-center justify-between px-6">
                    <Button
                        variant="outline"
                        onClick={() => {
                            setOpenSidebar(!openSidebar);
                        }}
                    >
                        <SidebarIcon />
                    </Button>
                    <div className="flex flex-row gap-2">
                        <LanguageSwitcher />
                        <Button
                            variant="outline"
                            onClick={() => {
                                setTheme(theme === 'light' ? 'dark' : 'light');
                            }}
                        >
                            {theme === 'light' ? <Moon /> : <Sun />}
                        </Button>
                        <ConnectChecker />
                        <User />
                    </div>
                </div>
                <Routes>
                    <Route
                        path="/"
                        element={
                            <RequireTeam>
                                <Dashboard />
                            </RequireTeam>
                        }
                    />
                    <Route
                        path="/:id/monitor"
                        element={
                            <RequireTeam>
                                <Monitor />
                            </RequireTeam>
                        }
                    />
                    <Route
                        path="/terminal"
                        element={
                            <RequireTeam>
                                <Terminal />
                            </RequireTeam>
                        }
                    />
                    <Route
                        path="/keychain"
                        element={
                            <RequireTeam>
                                <Keychain />
                            </RequireTeam>
                        }
                    />
                    <Route
                        path="/logs"
                        element={
                            <RequireTeam>
                                <Logs />
                            </RequireTeam>
                        }
                    />
                    <Route
                        path="/team"
                        element={
                            <RequireTeam>
                                <Team />
                            </RequireTeam>
                        }
                    />
                    <Route
                        path="/public-page"
                        element={
                            <RequireTeam>
                                <PublicPage />
                            </RequireTeam>
                        }
                    />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/keys" element={<APIKeysPage />} />
                    <Route
                        path="/settings"
                        element={
                            <RequireTeam>
                                <Settings />
                            </RequireTeam>
                        }
                    />
                    <Route path="/about" element={<About />} />
                    {/* Create Team */}
                    <Route path="/create-team" element={<CreateTeam />} />
                    {/* Session */}
                    <Route
                        path="/session/:id"
                        element={
                            <RequireTeam>
                                <Session />
                            </RequireTeam>
                        }
                    />
                    {/* Not Found */}
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </div>
            {/*Dialog*/}
            <TOTPAlert />
        </div>
    );
}

export default App;
