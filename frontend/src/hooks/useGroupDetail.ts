import { useCallback, useEffect, useState } from 'react';
import { groupsService } from '../services/groupsService';
import { ApiError } from '../services/apiClient';
import type { GroupDetail, GroupJoinRequest } from '../types/groups';

interface UseGroupDetailReturn {
  group: GroupDetail | null;
  joinRequests: GroupJoinRequest[];
  actionRequestId: number | null;
  isLoading: boolean;
  error: string | null;
  // Derived state — computed from group data, never stored separately
  isAdmin: boolean;
  isEditable: boolean;
  canStart: boolean;
  // Actions
  fetchGroup: (silent?: boolean) => Promise<void>;
  fetchJoinRequests: () => Promise<void>;
  approveJoinRequest: (requestId: number) => Promise<void>;
  rejectJoinRequest: (requestId: number) => Promise<void>;
  leaveGroup: () => Promise<void>;
  removeMember: (userId: number) => Promise<void>;
  regenerateCode: () => Promise<void>;
  startGroup: () => Promise<void>;
  clearError: () => void;
}

export function useGroupDetail(groupId: number): UseGroupDetailReturn {
  const [group, setGroup] = useState<GroupDetail | null>(null);
  const [joinRequests, setJoinRequests] = useState<GroupJoinRequest[]>([]);
  const [actionRequestId, setActionRequestId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Derived state: computed from source, never duplicated
  const isAdmin = group?.is_admin ?? false;
  const isEditable = group?.status === 'BORRADOR';
  const canStart = group?.can_start ?? false;

  const fetchJoinRequests = useCallback(async () => {
    try {
      const reqs = await groupsService.listJoinRequests(groupId);
      setJoinRequests(reqs);
    } catch {
      // Silenciar cuando el usuario no es admin
    }
  }, [groupId]);

  const fetchGroup = useCallback(
    async (silent = false) => {
      if (!silent) setIsLoading(true);
      setError(null);
      try {
        const data = await groupsService.getGroup(groupId);
        setGroup(data);
        if (data.is_admin && data.status === 'BORRADOR') {
          const reqs = await groupsService.listJoinRequests(groupId);
          setJoinRequests(reqs);
        }
      } catch (err) {
        if (err instanceof ApiError) {
          setError(
            err.status === 403
              ? 'No tienes permiso para ver este grupo.'
              : err.status === 404
                ? 'El grupo no existe o fue eliminado.'
                : err.message
          );
        } else {
          setError('Error al cargar el grupo. Intenta nuevamente.');
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [groupId]
  );

  const approveJoinRequest = useCallback(
    async (requestId: number) => {
      setActionRequestId(requestId);
      setError(null);
      try {
        await groupsService.approveJoinRequest(requestId);
        await fetchGroup();
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Error al aprobar la solicitud.');
        }
        throw err;
      } finally {
        setActionRequestId(null);
      }
    },
    [fetchGroup]
  );

  const rejectJoinRequest = useCallback(
    async (requestId: number) => {
      setActionRequestId(requestId);
      setError(null);
      try {
        await groupsService.rejectJoinRequest(requestId);
        await fetchJoinRequests();
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Error al rechazar la solicitud.');
        }
        throw err;
      } finally {
        setActionRequestId(null);
      }
    },
    [fetchJoinRequests]
  );

  const leaveGroup = useCallback(async () => {
    setError(null);
    try {
      await groupsService.leaveGroup(groupId);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Error al abandonar el grupo.');
      }
      throw err;
    }
  }, [groupId]);

  const removeMember = useCallback(
    async (userId: number) => {
      setError(null);
      try {
        await groupsService.removeMember(groupId, { user_id: userId });
        await fetchGroup();
      } catch (err) {
        if (err instanceof ApiError) {
          setError(err.message);
        } else {
          setError('Error al expulsar al participante.');
        }
        throw err;
      }
    },
    [groupId, fetchGroup]
  );

  const regenerateCode = useCallback(async () => {
    setError(null);
    try {
      const result = await groupsService.regenerateCode(groupId);
      setGroup((prev) => (prev ? { ...prev, invite_code: result.invite_code } : prev));
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Error al regenerar el código.');
      }
      throw err;
    }
  }, [groupId]);

  const startGroup = useCallback(async () => {
    setError(null);
    try {
      await groupsService.startGroup(groupId);
      await fetchGroup();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Error al iniciar el pasanaku.');
      }
      throw err;
    }
  }, [groupId, fetchGroup]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchGroup();
  }, [fetchGroup]);

  return {
    group,
    joinRequests,
    actionRequestId,
    isLoading,
    error,
    isAdmin,
    isEditable,
    canStart,
    fetchGroup,
    fetchJoinRequests,
    approveJoinRequest,
    rejectJoinRequest,
    leaveGroup,
    removeMember,
    regenerateCode,
    startGroup,
    clearError,
  };
}
