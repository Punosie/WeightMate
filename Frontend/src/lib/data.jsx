import { createContext, use, useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "./toast.js";

/** { api, base, uid, demo }: which API to use and where the app is mounted, /app or /demo. */
export const AppContext = createContext(null);
export const useApp = () => use(AppContext);

const cacheKey = (uid, name) => `wm.cache.${uid}.${name}`;
const readCache = (uid, name) => { try { return JSON.parse(localStorage.getItem(cacheKey(uid, name))) ?? undefined; } catch { return undefined; } };

/** Shows the last known answer straight away, then the fresh one. The copy is deleted on sign-out. */
const useCached = (name, run, options) => {
  const { uid, demo } = useApp();
  const query = useQuery({ queryKey: [uid, name], queryFn: run, placeholderData: () => (demo ? undefined : readCache(uid, name)), ...options });
  const { data, isPlaceholderData } = query;
  useEffect(() => {
    if (demo || !data || isPlaceholderData) return;
    try { localStorage.setItem(cacheKey(uid, name), JSON.stringify(data)); } catch { /* storage is full or blocked */ }
  }, [uid, demo, name, data, isPlaceholderData]);
  return query;
};

export const useMe = () => useCached("me", useApp().api.me);
export const useWeights = () => useCached("weights", useApp().api.weights);
export const useGroups = () => useCached("groups", useApp().api.groups);
export const useGroup = (id) => { const { api, uid } = useApp(); return useQuery({ queryKey: [uid, "group", id], queryFn: () => api.group(id), refetchInterval: 60_000 }); };
export const useInvites = (id) => { const { api, uid } = useApp(); return useQuery({ queryKey: [uid, "invites", id], queryFn: () => api.invites(id) }); };

/** Runs a change, refreshes what it touched, and shows the error when it fails. */
export const useChange = (name, { refresh = [], done } = {}) => {
  const { api, uid } = useApp();
  const client = useQueryClient();
  return useMutation({
    mutationFn: api[name],
    onSuccess: async (data, input) => {
      if (data?.user) client.setQueryData([uid, "me"], (old) => ({ invites: [], ...old, user: data.user }));
      if (data?.members) client.setQueryData([uid, "group", data.id], data);
      await Promise.all(refresh.map((key) => client.invalidateQueries({ queryKey: [uid, key] })));
      done?.(data, input);
    },
    onError: (error) => { if (!error.fields) toast(error.message, { tone: "bad" }); },
  });
};
