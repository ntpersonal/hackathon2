import type { ReactNode } from 'react';

import { useMemo, useState, useEffect, useContext, useCallback, createContext } from 'react';

import { useAuth } from './AuthContext';

// ----------------------------------------------------------------------

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

export interface TeamMember {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  username?: string;
  profilePicture?: string;
  role?: string;
}

export interface Team {
  id: number;
  name: string;
  description?: string;
  status: string;
  logo?: string;
  plan?: string;
  manager?: {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
  };
  teamMembers?: Array<{
    id: number;
    role: string;
    user: TeamMember;
  }>;
  project?: {
    id: number;
    name: string;
  };
}

interface TeamContextType {
  teams: Team[];
  selectedTeam: Team | null;
  loading: boolean;
  hasTeams: boolean;
  hasProject: boolean;
  setSelectedTeam: (team: Team | null) => void;
  fetchTeams: () => Promise<void>;
  getTeamMembers: () => TeamMember[];
}

const TeamContext = createContext<TeamContextType | null>(null);

// ----------------------------------------------------------------------

export function TeamProvider({ children }: { children: ReactNode }) {
  const { token, user, isLoading: authLoading } = useAuth();

  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchTeams = useCallback(async () => {
    if (!token) {
      setTeams([]);
      setSelectedTeam(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      // For project managers, fetch their team
      if (user?.role === 'project_manager' || user?.role === 'admin') {
        const response = await fetch(`${API_URL}/teams/my-teams`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data?.teams) {
            const fetchedTeams = data.data.teams;
            const formattedTeams = fetchedTeams.map((team: any, index: number) => ({
              ...team,
              logo: `/assets/icons/workspaces/logo-${(index % 3) + 1}.webp`,
              plan: 'Pro',
            }));

            setTeams(formattedTeams);

            // If no team selected yet, select the first one
            // Or if existing selection is not in the new list (handled by UI usually, but good to be safe)
            if (formattedTeams.length > 0 && !selectedTeam) {
              setSelectedTeam(formattedTeams[0]);
            } else if (formattedTeams.length > 0 && selectedTeam) {
              // Determine if we should keep the current selection
              const stillExists = formattedTeams.find((t: Team) => t.id === selectedTeam.id);
              if (!stillExists) {
                setSelectedTeam(formattedTeams[0]);
              }
            } else if (formattedTeams.length === 0) {
              setSelectedTeam(null);
            }
          } else {
            setTeams([]);
            setSelectedTeam(null);
          }
        } else {
          setTeams([]);
          setSelectedTeam(null);
        }
      } else {
        // For members/consultants, fetch teams they belong to
        const response = await fetch(`${API_URL}/teams/member-teams`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data?.teams) {
            const formattedTeams = data.data.teams.map((team: Team, index: number) => ({
              ...team,
              logo: `/assets/icons/workspaces/logo-${(index % 3) + 1}.webp`,
              plan: 'Pro',
            }));
            setTeams(formattedTeams);
            if (formattedTeams.length > 0) {
              setSelectedTeam(formattedTeams[0]);
            }
          } else {
            setTeams([]);
            setSelectedTeam(null);
          }
        } else {
          setTeams([]);
          setSelectedTeam(null);
        }
      }
    } catch (error) {
      console.error('Error fetching teams:', error);
      setTeams([]);
      setSelectedTeam(null);
    } finally {
      setLoading(false);
    }
  }, [token, user?.role]);

  // Wait for auth to finish loading before fetching teams
  useEffect(() => {
    if (!authLoading) {
      fetchTeams();
    }
  }, [authLoading, fetchTeams]);

  const getTeamMembers = useCallback((): TeamMember[] => {
    if (!selectedTeam?.teamMembers) return [];

    return selectedTeam.teamMembers.map((tm) => ({
      id: tm.user.id,
      firstName: tm.user.firstName,
      lastName: tm.user.lastName,
      email: tm.user.email,
      username: tm.user.username,
      profilePicture: tm.user.profilePicture,
      role: tm.role,
    }));
  }, [selectedTeam]);

  const value = useMemo(
    () => ({
      teams,
      selectedTeam,
      loading,
      hasTeams: teams.length > 0,
      hasProject: !!selectedTeam?.project,
      setSelectedTeam,
      fetchTeams,
      getTeamMembers,
    }),
    [teams, selectedTeam, loading, fetchTeams, getTeamMembers]
  );

  return <TeamContext.Provider value={value}>{children}</TeamContext.Provider>;
}

// ----------------------------------------------------------------------

export function useTeam() {
  const context = useContext(TeamContext);

  if (!context) {
    throw new Error('useTeam must be used within a TeamProvider');
  }

  return context;
}
