import { beforeEach, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({ fetchFavoriteIds: vi.fn(), setFavorite: vi.fn() }));
vi.mock("@/services/favorites.service", () => service);
import { useFavorites } from "@/hooks/use-favorites";

beforeEach(async () => {
  vi.resetAllMocks();
  await useFavorites.getState().load(null);
});

it("waits for the saved list, so an early tap removes rather than adds", async () => {
  let finish!: (ids: string[]) => void;
  service.fetchFavoriteIds.mockReturnValue(new Promise((resolve) => (finish = resolve)));
  void useFavorites.getState().load("alice");
  const toggled = useFavorites.getState().toggle("calm");
  await vi.waitFor(() => expect(service.fetchFavoriteIds).toHaveBeenCalled());
  finish(["calm", "rain"]);
  expect(await toggled).toBe(false);
  expect(service.setFavorite).toHaveBeenCalledWith("alice", "calm", false);
  expect([...useFavorites.getState().ids]).toEqual(["rain"]);
});

it("loads again on the next tap after a failure", async () => {
  service.fetchFavoriteIds.mockRejectedValueOnce(new Error("offline")).mockResolvedValue(["calm"]);
  await useFavorites.getState().load("alice");
  expect(await useFavorites.getState().toggle("calm")).toBe(false);
});

it("puts the heart back when saving fails", async () => {
  service.fetchFavoriteIds.mockResolvedValue(["calm"]);
  service.setFavorite.mockRejectedValue(new Error("offline"));
  await useFavorites.getState().load("alice");
  await expect(useFavorites.getState().toggle("calm")).rejects.toThrow("offline");
  expect(useFavorites.getState().ids.has("calm")).toBe(true);
});
