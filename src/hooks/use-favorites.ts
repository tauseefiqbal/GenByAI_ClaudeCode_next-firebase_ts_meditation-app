"use client";

import { create } from "zustand";

interface FavoritesState {
  uid: string | null;
  ids: Set<string>;
  /** True once the saved list has loaded. */
  ready: boolean;
  load: (uid: string | null) => Promise<void>;
  toggle: (meditationId: string) => Promise<boolean>;
}

/** The service is imported on demand, so signed-out visitors never download Firestore. */
const service = () => import("@/services/favorites.service");

/** The load in progress, so a tap during it waits instead of acting on an empty list. */
let loading: Promise<void> | undefined;

export const useFavorites = create<FavoritesState>((set, get) => {
  const apply = (id: string, favorite: boolean) => {
    const ids = new Set(get().ids);
    if (favorite) ids.add(id);
    else ids.delete(id);
    set({ ids });
  };
  const fetchIds = async (uid: string) => {
    const ids = await (await service()).fetchFavoriteIds(uid);
    if (get().uid === uid) set({ ids: new Set(ids), ready: true });
  };
  return {
    uid: null,
    ids: new Set(),
    ready: false,
    async load(uid) {
      if (get().uid === uid) return;
      set({ uid, ids: new Set(), ready: false });
      loading = uid ? fetchIds(uid) : undefined;
      // Hearts stay empty if this fails; the next tap tries again.
      await loading?.catch(() => undefined);
    },
    /** Optimistic: shows the change at once and puts it back if the write fails. */
    async toggle(id) {
      const { uid } = get();
      if (!uid) throw new Error("Sign in to save favorites.");
      if (!get().ready) await loading?.catch(() => (loading = fetchIds(uid)));
      const favorite = !get().ids.has(id);
      apply(id, favorite);
      try {
        await (await service()).setFavorite(uid, id, favorite);
      } catch (error) {
        apply(id, !favorite);
        throw error;
      }
      return favorite;
    },
  };
});
